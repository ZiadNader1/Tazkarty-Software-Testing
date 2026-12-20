"""Draws the throughput / p95 comparison chart from the six Locust runs."""
import csv, glob, os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

levels, rps, p95 = [], [], []
for path in sorted(glob.glob(os.path.join(os.path.dirname(__file__), "results", "level*_run*_stats.csv"))):
    name = os.path.basename(path)
    users = int(name.split("_")[0].replace("level", ""))
    with open(path, newline="") as fh:
        for row in csv.DictReader(fh):
            if row["Name"] == "Aggregated":
                levels.append(users)
                rps.append(float(row["Requests/s"]))
                p95.append(float(row["95%"]))
fig, ax1 = plt.subplots(figsize=(8, 5))
# categorical x axis: 1 and 10 users are far apart in load but must be readable
order = sorted(set(levels))
pos = {u: i for i, u in enumerate(order)}
xs = [pos[u] for u in levels]
# one point per run, plus a line through the mean of the two runs at each level
mean_rps = {uu: sum(r for lvl, r in zip(levels, rps) if lvl == uu) / levels.count(uu) for uu in order}
mean_p95 = {uu: sum(r for lvl, r in zip(levels, p95) if lvl == uu) / levels.count(uu) for uu in order}
ax1.plot([pos[u] for u in order], [mean_rps[u] for u in order], "-", color="#1f77b4", linewidth=1.4, alpha=0.7)
ax1.plot(xs, rps, "o", color="#1f77b4", label="throughput (req/s), one point per run")
ax1.set_xlabel("concurrent users")
ax1.set_ylabel("requests/s", color="#1f77b4")
ax2 = ax1.twinx()
ax2.plot([pos[u] for u in order], [mean_p95[u] for u in order], "-", color="#d62728", linewidth=1.4, alpha=0.7)
ax2.plot(xs, p95, "s", color="#d62728", label="p95 (ms), one point per run")
ax2.set_ylabel("p95 response time (ms)", color="#d62728")
ax1.set_xticks(list(pos.values()))
ax1.set_xticklabels([str(u) for u in order])
for u in order:
    ax1.axvline(pos[u], color="#cccccc", linewidth=0.6, zorder=0)
ax1.set_title("Tazkarty API: throughput and p95 at 1, 10 and 30 users (two runs each)")
fig.tight_layout()
out = os.path.join(os.path.dirname(__file__), "results", "throughput.png")
fig.savefig(out, dpi=140)
print("wrote", out)
