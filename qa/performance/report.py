from pathlib import Path
import csv
root=Path(__file__).parent/'raw'
lines=['# Catalog workload on the CI runner','', 'Two 12-second runs at each level. Gates per run are p95 at most 300 ms, errors below 1% and throughput at least 3 requests per second per user.', '', '| Users | Run | Requests | p95 ms | Requests/s | Error % | Result |','|---|---|---|---|---|---|---|']
passed=True
for users in (1,10,30):
    for run in (1,2):
        with (root/f'u{users}_{run}_stats.csv').open() as f:
            d=next(r for r in csv.DictReader(f) if r['Name']=='Aggregated')
        n=int(d['Request Count'])
        error=100*int(d['Failure Count'])/n if n else 100
        p95=float(d['95%'])
        rate=float(d['Requests/s'])
        ok=n>0 and error<1 and p95<=300 and rate>=3*users
        passed &= ok
        lines.append(f'| {users} | {run} | {n} | {p95:g} | {rate:.2f} | {error:.2f} | {"Pass" if ok else "Fail"} |')
lines+=['','All six samples met the gates.' if passed else 'Investigate failed gates before accepting this run.', 'This local read-only workload on a shared runner does not assess checkout concurrency.']
(root/'comparison.md').write_text('\n'.join(lines)+'\n')
print('\n'.join(lines))
