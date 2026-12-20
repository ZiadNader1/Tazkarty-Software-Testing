from locust import HttpUser, task, constant
class Catalog(HttpUser):
    host = 'http://127.0.0.1:5000'
    wait_time = constant(0.2)
    @task
    def event(self):
        assert self.host == Catalog.host == 'http://127.0.0.1:5000'
        with self.client.get('/api/events/111111111111111111111111', catch_response=True) as r:
            if r.status_code != 200 or 'QA Concert' not in r.text:
                r.failure('Missing fixture')
