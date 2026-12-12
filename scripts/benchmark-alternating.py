"""Alternate independent Lighthouse runs against two equivalent production servers."""
import argparse
import json
import platform
import subprocess
from pathlib import Path
from statistics import median, quantiles

parser = argparse.ArgumentParser()
parser.add_argument("baseline")
parser.add_argument("candidate")
parser.add_argument("--lighthouse", required=True, help="Path to Lighthouse CLI index.js")
parser.add_argument("--output", default="output/alternating")
parser.add_argument("--runs", type=int, default=5)
parser.add_argument("--throttling", choices=["simulate", "devtools"], default="devtools")
parser.add_argument("--desktop", action="store_true")
args = parser.parse_args()
if args.runs < 2:
    parser.error("--runs must be at least 2 for distribution statistics")
output = Path(args.output)
output.mkdir(parents=True, exist_ok=True)
(output / "configuration.json").write_text(json.dumps(vars(args) | {"platform": platform.platform()}, indent=2))
results = []
for cycle in range(args.runs):
    for variant, origin in (("A", args.baseline), ("B", args.candidate)):
        for route in ("ide.html", "login.html"):
            report = output / f"{cycle}-{variant}-{route}.json"
            command = ["node", args.lighthouse, origin.rstrip("/") + "/" + route,
                       "--only-categories=performance", "--chrome-flags=--headless --no-sandbox",
                       "--throttling-method=" + args.throttling, "--output=json",
                       "--output-path=" + str(report), "--quiet"]
            if args.desktop:
                command.append("--preset=desktop")
            subprocess.run(command, check=True, timeout=240)
            data = json.loads(report.read_text(encoding="utf8"))
            if data.get("runtimeError"):
                raise RuntimeError(data["runtimeError"])
            row = {"cycle": cycle, "variant": variant, "route": route,
                   "browser": data["environment"]["hostUserAgent"],
                   "settings": data["configSettings"],
                   "performance": data["categories"]["performance"]["score"]}
            for metric in ("total-blocking-time", "largest-contentful-paint", "speed-index",
                           "first-contentful-paint", "cumulative-layout-shift"):
                value = data["audits"][metric].get("numericValue")
                if value is None:
                    raise RuntimeError(f"Missing metric {metric} in {report}")
                row[metric] = value
            print(cycle, variant, route, row["performance"], row["total-blocking-time"], flush=True)
            results.append(row)
            (output / "samples.json").write_text(json.dumps(results, indent=2))
summary = {}
for route in ("ide.html", "login.html"):
    for variant in ("A", "B"):
        batch = [r for r in results if r["route"] == route and r["variant"] == variant]
        metrics = {}
        for metric in ("performance", "total-blocking-time", "largest-contentful-paint",
                       "speed-index", "first-contentful-paint", "cumulative-layout-shift"):
            values = [r[metric] for r in batch]
            q = quantiles(values, n=4, method="inclusive")
            metrics[metric] = dict(median=median(values), minimum=min(values),
                                   maximum=max(values), p75=q[2], iqr=q[2] - q[0])
        summary[f"{route}-{variant}"] = metrics
(output / "summary.json").write_text(json.dumps(summary, indent=2))
print(json.dumps(summary, indent=2))
