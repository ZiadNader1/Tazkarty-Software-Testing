# Catalog workload on the CI runner

Two 12-second runs at each level. Gates per run are p95 at most 300 ms, errors below 1% and throughput at least 3 requests per second per user.

| Users | Run | Requests | p95 ms | Requests/s | Error % | Result |
|---|---|---|---|---|---|---|
| 1 | 1 | 58 | 5 | 4.98 | 0.00 | Pass |
| 1 | 2 | 59 | 4 | 4.99 | 0.00 | Pass |
| 10 | 1 | 585 | 8 | 49.25 | 0.00 | Pass |
| 10 | 2 | 580 | 8 | 49.61 | 0.00 | Pass |
| 30 | 1 | 1759 | 9 | 148.27 | 0.00 | Pass |
| 30 | 2 | 1757 | 7 | 147.88 | 0.00 | Pass |

All six samples met the gates.
This local read-only workload on a shared runner does not assess checkout concurrency.
