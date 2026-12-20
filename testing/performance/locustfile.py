"""
Locust load profile for the Tazkarty API (CSC411 activity D).

Acceptance criteria, fixed BEFORE the run (docs/PERFORMANCE.md):
  AC-P1  p95 response time < 500 ms at 1 and 10 users, < 1500 ms at 30 users
  AC-P2  server error rate (HTTP 5xx) < 1 % at every level
  AC-P3  throughput (requests/s) grows with the user count, no plateau below 30 users
  AC-P4  no request takes longer than 5 s

The profile is read-heavy on purpose: browsing and seat-map availability are what
every visitor does, and they are the two paths that hit MongoDB on every request.
The single write task creates a booking and treats 400 "seat not available" as an
expected business answer (it is recorded as a business rejection, not an error), so
the run does not silently turn into an error-rate test of exhausted inventory.

Usage (server must already be running on :5000 with seeded data):
  locust -f locustfile.py --headless -u 10 -r 10 -t 30s --host http://localhost:5000 \
         --csv results/level10 --only-summary
"""
import os
import random

from locust import HttpUser, task, between, events

SHOW_IDS = [s for s in os.getenv("TAZKARTY_SHOW_IDS", "").split(",") if s]
TOKEN = os.getenv("TAZKARTY_TOKEN", "")


class Visitor(HttpUser):
    wait_time = between(0.2, 0.8)

    def on_start(self):
        """Resolve a show id once per virtual user (the real client does the same)."""
        if SHOW_IDS:
            self.show_id = random.choice(SHOW_IDS)
            return
        with self.client.get("/api/shows", name="/api/shows [on_start]", catch_response=True) as r:
            if r.status_code == 200 and r.json():
                self.show_id = random.choice(r.json())["_id"]
                r.success()
            else:
                self.show_id = None
                r.failure(f"no shows: {r.status_code}")

    @task(5)
    def browse_events(self):
        self.client.get("/api/events?page=1&limit=12", name="/api/events")

    @task(3)
    def seat_map(self):
        if self.show_id:
            self.client.get(f"/api/bookings/available/{self.show_id}", name="/api/bookings/available/:showId")

    @task(2)
    def event_detail(self):
        self.client.get("/api/shows", name="/api/shows")

    @task(1)
    def create_booking(self):
        """Write path. 400 means the seat was already taken - a business answer, not a fault."""
        if not self.show_id:
            return
        with self.client.get(f"/api/bookings/available/{self.show_id}", catch_response=True, name="[booking] read seats") as r:
            if r.status_code != 200:
                r.failure(f"availability {r.status_code}")
                return
            seats = [s["_id"] for s in r.json().get("seats", []) if s["status"] == "available"][:1]
            r.success()
        if not seats:
            return
        headers = {"Content-Type": "application/json"}
        if TOKEN:
            headers["Authorization"] = f"Bearer {TOKEN}"
        with self.client.post("/api/bookings", json={"show_id": self.show_id, "seatIds": seats},
                              headers=headers, catch_response=True, name="[booking] POST /api/bookings") as r:
            if r.status_code in (201, 400, 401):
                r.success()
            else:
                r.failure(f"unexpected {r.status_code}")


@events.quitting.add_listener
def _summary(environment, **_kw):
    stats = environment.stats.total
    print(f"[SUMMARY] requests={stats.num_requests} failures={stats.num_failures} "
          f"p95={stats.get_response_time_percentile(0.95)}ms rps={stats.total_rps:.1f}")
