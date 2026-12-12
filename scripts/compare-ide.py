"""Compare two production builds served with identical HTTP settings."""
import json
import sys
from pathlib import Path
from statistics import median
from playwright.sync_api import sync_playwright

baseline, candidate, output = sys.argv[1:]
samples = []
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    for cycle in range(5):
        for variant, origin in (("A", baseline), ("B", candidate)):
            for path in ("ide.html", "login.html"):
                page = browser.new_page(viewport={"width": 390, "height": 844})
                writes = []
                def api(route):
                    if route.request.method == "PUT":
                        writes.append(route.request.post_data_json)
                    data = {"code": "print(123)"} if "/drafts/" in route.request.url else {"attempt_id": "sample"} if "/attempts" in route.request.url else []
                    route.fulfill(json=data)
                page.route("**/api/v1/**", api)
                page.goto(origin + "/" + path, wait_until="domcontentloaded")
                page.wait_for_timeout(2000)
                fcp = page.evaluate("performance.getEntriesByName('first-contentful-paint')[0]?.startTime")
                samples.append(dict(cycle=cycle, variant=variant, path=path, fcp=fcp, draftWrites=len(writes), browser=browser.version))
                page.close()
    browser.close()
Path(output).write_text(json.dumps(samples, indent=2))
for route in ("ide.html", "login.html"):
    for variant in ("A","B"):
        batch = [s for s in samples if s["path"] == route and s["variant"] == variant]
        times = [s["fcp"] for s in batch if s["fcp"] is not None]
        print(route, variant, min(times), median(times), max(times), [s["draftWrites"] for s in batch])
