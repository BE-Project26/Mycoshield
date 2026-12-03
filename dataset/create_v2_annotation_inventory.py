from pathlib import Path
import hashlib
import csv

ROOT = Path.cwd()
DATASET = ROOT / "dataset" / "mendeley_v2"
OUTPUT = ROOT / "dataset" / "mendeley_v2_annotation_inventory.csv"

CATEGORIES = ["Healthy", "Mixed_Infected", "Single_Infected"]
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

if OUTPUT.exists():
    print(f"STOP: Inventory already exists: {OUTPUT}")
    print("No file was overwritten.")
    raise SystemExit(1)

if not DATASET.exists():
    print(f"ERROR: Dataset folder not found: {DATASET}")
    raise SystemExit(1)

seen_hashes = set()
rows = []
counts = {category: 0 for category in CATEGORIES}
duplicates = 0

for category in CATEGORIES:
    folders = sorted(
        p for p in DATASET.rglob(category)
        if p.is_dir() and p.name == category
    )

    if not folders:
        print(f"ERROR: Could not find category folder: {category}")
        raise SystemExit(1)

    for folder in folders:
        for image_path in sorted(folder.rglob("*")):
            if not image_path.is_file() or image_path.suffix.lower() not in EXTENSIONS:
                continue

            digest = hashlib.sha256(image_path.read_bytes()).hexdigest()

            if digest in seen_hashes:
                duplicates += 1
                continue

            seen_hashes.add(digest)
            counts[category] += 1

            rows.append({
                "image_path": image_path.relative_to(ROOT).as_posix(),
                "source_category": category,
                "provisional_label": "",
                "verified_label": "",
                "review_status": "PENDING",
                "reviewer_notes": "",
                "sha256": digest
            })

expected = {"Healthy": 297, "Mixed_Infected": 291, "Single_Infected": 138}

print("\n--- INVENTORY AUDIT ---")
for category in CATEGORIES:
    print(f"{category}: {counts[category]}")

print(f"Total unique images: {len(rows)}")
print(f"Exact duplicate files skipped: {duplicates}")

if counts != expected or len(rows) != 726:
    print("\nSTOP: Counts differ from the expected audit.")
    print("No inventory CSV was created. We must investigate first.")
    raise SystemExit(1)

with OUTPUT.open("w", newline="", encoding="utf-8-sig") as file:
    writer = csv.DictWriter(file, fieldnames=rows[0].keys())
    writer.writeheader()
    writer.writerows(rows)

print(f"\nSUCCESS: {OUTPUT}")
