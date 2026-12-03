from pathlib import Path
from PIL import Image, ImageOps, ImageDraw
import hashlib
import math

BASE = Path(r"dataset\mendeley_v2\Mushroom Disease Dataset (Healthy, Single Infected\Mushroom Disease Dataset (Healthy, Single infected & Mixed infected )")
OUTPUT = Path(r"dataset\mendeley_v2_contact_sheets")
OUTPUT.mkdir(parents=True, exist_ok=True)

CATEGORIES = ["Healthy", "Mixed_Infected", "Single_Infected"]
THUMB_W, THUMB_H = 180, 150
CELL_W, CELL_H = 200, 190
COLUMNS = 5
MAX_IMAGES = 100

for category in CATEGORIES:
    folder = BASE / category
    files = sorted(
        p for p in folder.rglob("*")
        if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
    )

    # Select one representative per exact SHA256, preserving deterministic order.
    seen = set()
    unique_files = []
    for path in files:
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest not in seen:
            seen.add(digest)
            unique_files.append(path)

    selected = unique_files[:MAX_IMAGES]
    rows = math.ceil(len(selected) / COLUMNS)
    sheet = Image.new("RGB", (COLUMNS * CELL_W, rows * CELL_H), "white")
    draw = ImageDraw.Draw(sheet)

    for index, path in enumerate(selected):
        x = (index % COLUMNS) * CELL_W
        y = (index // COLUMNS) * CELL_H

        try:
            with Image.open(path) as original:
                img = ImageOps.exif_transpose(original).convert("RGB")
                img.thumbnail((THUMB_W, THUMB_H))

            px = x + (CELL_W - img.width) // 2
            py = y + 5
            sheet.paste(img, (px, py))
            draw.text((x + 5, y + 160), path.name[:28], fill="black")
        except Exception as exc:
            draw.text((x + 5, y + 10), f"ERROR: {path.name[:20]}", fill="red")
            print(f"Could not open {path}: {exc}")

    output_file = OUTPUT / f"{category.lower()}_contact_sheet.jpg"
    sheet.save(output_file, quality=90)
    print(f"{category}: {len(unique_files)} unique images; displayed {len(selected)}")
    print(f"Saved: {output_file.resolve()}")

print("\nContact sheets created.")
