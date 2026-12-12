"""
Hero bounding-box collision checker — corrected.
Hint/mascot overlap is INTENTIONAL (cards float over mascot).
Real checks:
  1. Title right edge doesn't overflow copy column
  2. Title right edge doesn't cross into stage
  3. Cards bottom stays within stage
  4. Editor right edge stays within stage
  5. Mascot right edge doesn't cross into copy column (page left side)
  6. Stage height matches --stage-height clamp expectation
"""
import sys
from playwright.sync_api import sync_playwright

VIEWPORTS = [
    (1920, 1080), (1920, 900),
    (1600, 900),  (1440, 900), (1440, 810),
    (1366, 768),  (1366, 650),
    (1280, 800),  (1280, 720),
    (1024, 768),  (1024, 600),
    (861,  768),
]

SELECTORS = {
    "title":   "h1.hero-title",
    "copy":    ".hero-copy",
    "stage":   ".hero-stage",
    "mascot":  ".hero-mascot",
    "cards":   ".hero-cards",
    "editor":  ".hero-editor",
    "hint":    ".hero-hint",
}

URL = "http://localhost:5174/public/design/landing/Landing.dc.html"

def get_rect(page, sel):
    el = page.query_selector(sel)
    if not el:
        return None
    return el.bounding_box()

def check_viewport(page, w, h):
    page.set_viewport_size({"width": w, "height": h})
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(400)

    rects = {k: get_rect(page, v) for k, v in SELECTORS.items()}
    issues = []

    title  = rects["title"]
    copy   = rects["copy"]
    stage  = rects["stage"]
    mascot = rects["mascot"]
    cards  = rects["cards"]
    editor = rects["editor"]
    hint   = rects["hint"]

    # 1. Title right edge must not exceed copy right edge (overflow into stage/gutter)
    if title and copy:
        copy_right  = copy["x"] + copy["width"]
        title_right = title["x"] + title["width"]
        overflow = title_right - copy_right
        if overflow > 2:
            issues.append(f"TITLE overflows copy by {overflow:.1f}px  (title_right={title_right:.1f}, copy_right={copy_right:.1f})")

    # 2. Title right edge must not enter stage column
    if title and stage:
        title_right = title["x"] + title["width"]
        if title_right > stage["x"] + 2:
            issues.append(f"TITLE enters stage: title_right={title_right:.1f}  stage_x={stage['x']:.1f}")

    # 3. Cards column bottom must stay within stage
    if cards and stage:
        cards_bottom = cards["y"] + cards["height"]
        stage_bottom = stage["y"] + stage["height"]
        if cards_bottom > stage_bottom + 4:
            issues.append(f"CARDS overflow stage bottom by {cards_bottom - stage_bottom:.1f}px")

    # 4. Editor right edge must stay within stage right
    if editor and stage:
        ed_right = editor["x"] + editor["width"]
        st_right = stage["x"] + stage["width"]
        if ed_right > st_right + 4:
            issues.append(f"EDITOR overflows stage right by {ed_right - st_right:.1f}px")

    # 5. Mascot right edge should not cross into copy column
    if mascot and copy:
        masc_right = mascot["x"] + mascot["width"]
        copy_right  = copy["x"] + copy["width"]
        # Stage is to the right of copy; if mascot's right exceeds stage right that's fine,
        # but if mascot's LEFT is less than copy's RIGHT it means mascot bleeds over copy
        masc_left = mascot["x"]
        if masc_left < copy_right - 20:  # allow 20px intentional bleed into gutter
            issues.append(f"MASCOT bleeds far into copy column: masc_left={masc_left:.1f}  copy_right={copy_right:.1f}")

    # 6. Stage height sanity: should be between 490px and 825px
    if stage:
        sh = stage["height"]
        if sh < 490 or sh > 825:
            issues.append(f"STAGE height {sh:.1f}px out of expected range 490–825px")

    # Key measurements for readability
    title_w = title["width"] if title else 0
    copy_w  = copy["width"]  if copy  else 0
    stage_h = stage["height"] if stage else 0

    summary = {
        "viewport": f"{w}x{h}",
        "issues":   issues,
        "key": {
            "title_w": round(title_w, 1),
            "copy_w":  round(copy_w, 1),
            "fit_%":   round(title_w / copy_w * 100, 1) if copy_w else 0,
            "stage_h": round(stage_h, 1),
        },
        "rects": {k: ({"x": round(v["x"],1), "y": round(v["y"],1),
                        "w": round(v["width"],1), "h": round(v["height"],1)}
                       if v else None)
                  for k, v in rects.items()}
    }
    return summary

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        results = []
        for w, h in VIEWPORTS:
            r = check_viewport(page, w, h)
            results.append(r)
            status = "OK  " if not r["issues"] else "FAIL"
            k = r["key"]
            print(f"[{status}] {r['viewport']:10s}  title={k['title_w']}px  copy={k['copy_w']}px  fit={k['fit_%']}%  stage_h={k['stage_h']}px")
            for issue in r["issues"]:
                print(f"             ⚠  {issue}")
        browser.close()

    print("\n\n=== FULL RECT DUMP ===")
    for r in results:
        print(f"\n--- {r['viewport']} ---")
        for k, v in r["rects"].items():
            print(f"  {k:8s}: {v}")

    any_issues = any(r["issues"] for r in results)
    print("\n\n" + ("ALL CHECKS PASSED" if not any_issues else "SOME CHECKS FAILED"))
    sys.exit(1 if any_issues else 0)

if __name__ == "__main__":
    main()
