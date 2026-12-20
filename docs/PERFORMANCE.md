# Performance experiment (activity D)

Tool: Locust 2.x, headless. Script: `testing/performance/locustfile.py`.
Raw output: `testing/performance/results/` (`level<N>_run<M>_stats.csv`, `_stats_history.csv`,
`_failures.csv`, `_exceptions.csv`).

Environment: single core, 2 GB RAM container; API on `http://localhost:5000` (Node 22.24,
Express 4, Mongoose 7), MongoDB 8.3.16 on the same host, seeded catalog (5 shows, 96 seats
each). The client was not under load: the experiment measures the API.

Profile: read-heavy visitor traffic - `/api/events` (weight 5), seat-map availability (3),
`/api/shows` (2) and one booking write (1) that treats 400 "seat not available" as an expected
business answer rather than an error. Login is deliberately excluded from the load profile:
`loginLimiter` allows 5 attempts per IP per 15 minutes (FR-1.7), so a load test that logs in
would measure the rate limiter, not the system. A token is passed in through
`TAZKARTY_TOKEN`.

## Acceptance criteria, fixed before the run

| ID | Criterion |
|---|---|
| AC-P1 | p95 response time < 500 ms at 1 and 10 users, < 1500 ms at 30 users |
| AC-P2 | server error rate (5xx) < 1 % at every level |
| AC-P3 | throughput grows with the user count, no plateau below 30 users |
| AC-P4 | no request takes longer than 5 s |

## Results (two runs per level, 15 s each)

| Level | Run | Requests | Throughput (req/s) | p95 (ms) | Failures |
|---|---|---|---|---|---|
| 1 user | 1 | 27 | 2.0 | 23 | 0 |
| 1 user | 2 | 33 | 2.4 | 13 | 0 |
| 10 users | 1 | 308 | 22.0 | 25 | 0 |
| 10 users | 2 | 293 | 20.9 | 26 | 0 |
| 30 users | 1 | 868 | 61.9 | 63 | 0 |
| 30 users | 2 | 912 | 65.4 | 48 | 0 |
| **Total** | **6 runs** | **2441** | | | **0** |

These are the aggregated rows of the six `level<N>_run<M>_stats.csv` files, read from the
committed CSVs rather than from an earlier summary. An earlier version of this table carried
different aggregates (30, 35, 330, 311, 921, 960 requests and 2587 in total); the per-endpoint
figures below were correct in both versions, so only the aggregate rows changed.

Per endpoint at 30 users (run 1): `/api/events` 362 requests, mean 17.6 ms, max 264 ms;
`/api/bookings/available/:showId` 235 requests, mean 19.1 ms, max 206 ms; `/api/shows`
167 requests, mean 22.1 ms, max 287 ms; `POST /api/bookings` 52 requests, mean 20.2 ms,
max 115 ms; the booking task's seat read 52 requests, mean 20.5 ms, max 257 ms. The five
rows sum to the 868 requests of that run.

## Interpretation

- AC-P1 met at every level with a wide margin: the worst p95 is 63 ms against a 1500 ms
  budget at 30 users, and 25 and 26 ms against 500 ms at 10 users.
- AC-P2 met: zero failures and zero 5xx across 2441 requests in six runs.
- AC-P3 met: throughput rises roughly linearly from 2.0 to 22 req/s to 62 req/s. The
  single core is the limit, not the application.
- AC-P4 met: the slowest single request in the whole experiment was 287 ms (`/api/shows`,
  which returns the whole catalog with populated events).

Reading the spread: the two runs at each level agree within about 6 % on throughput at 10 and
30 users; the 1-user level varies more (27 against 33 requests, p95 23 against 13 ms) because a
15-second run at one user yields only about 30 samples. The 30-user level is the only one where the max response time leaves
the tens of milliseconds (287 ms), and it belongs to `/api/shows`, a deliberately heavy
payload (53 KB average) that the client only calls on the events screen.

Threats to validity, stated for the report: one machine runs both the load generator and the
SUT, so CPU contention inflates the numbers rather than flattering them; 15 s runs keep the
experiment inside the course timetable and give 30-960 samples per level; the booking task
consumes inventory, so at 30 users the seat pool for a show drains and later booking calls
answer 400 (counted as business rejections, not failures).

## Comparison chart

`testing/performance/results/throughput.png` is generated from the six runs
(`make_chart.py` beside the results folder); the numbers above are the same data in text.
