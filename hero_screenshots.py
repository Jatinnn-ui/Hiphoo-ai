"""Capture screenshots for the 4 most critical viewports."""
from playwright.sync_api import sync_playwright
import pathlib

VIEWPORTS = [
    (1920, 1080), (1440, 900), (1366, 768), (1280, 720),
]
URL = "http://localhost:5174/public/design/landing/Landing.dc.html"
OUT = pathlib.Path(r"d:\hiphoo-app\.playwright-cli")

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    for w, h in VIEWPORTS:
        page.set_viewport_size({"width": w, "height": h})
        page.goto(URL, wait_until="networkidle")
        page.wait_for_timeout(600)
        path = OUT / f"final-{w}x{h}.png"
        page.screenshot(path=str(path), full_page=False)
        print(f"Saved {path}")
    browser.close()
print("Done.")
