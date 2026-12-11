from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / "public/brand/mascot"
for directory in (root, root / "256", root / "512"):
    for source in directory.glob("hippo-*.png"):
        target = source.with_suffix(".webp")
        if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
            with Image.open(source) as image:
                image.save(target, quality=84, method=4)

