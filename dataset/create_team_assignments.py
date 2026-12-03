from pathlib import Path
import csv

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "dataset" / "mendeley_v2_annotation_inventory.csv"
OUT = ROOT / "dataset" / "team_assignments"

if not SOURCE.exists():
    raise SystemExit("Master inventory not found.")

if OUT.exists() and any(OUT.iterdir()):
    raise SystemExit("Assignment folder already contains files. Nothing overwritten.")

with SOURCE.open("r", newline="", encoding="utf-8-sig") as f:
    reader = csv.DictReader(f)
    fields = list(reader.fieldnames)
    rows = list(reader)

members = ["Member_1", "Member_2", "Member_3", "Member_4"]
assignments = {m: [] for m in members}
category_counts = {m: {} for m in members}

for category in ["Healthy", "Mixed_Infected", "Single_Infected"]:
    category_rows = sorted(
        [r for r in rows if r["source_category"] == category],
        key=lambda r: r["image_path"]
    )

    for member in members:
        category_counts[member][category] = 0

    for row in category_rows:
        # Balance total workload first, then category workload.
        member = min(
            members,
            key=lambda m: (
                len(assignments[m]),
                category_counts[m][category],
                members.index(m)
            )
        )

        item = dict(row)
        item["annotator_id"] = member
        assignments[member].append(item)
        category_counts[member][category] += 1

OUT.mkdir(parents=True, exist_ok=True)
output_fields = fields + ["annotator_id"]

print("\n--- TEAM ASSIGNMENT SUMMARY ---")

for member in members:
    path = OUT / f"{member}_annotations.csv"

    with path.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=output_fields)
        writer.writeheader()
        writer.writerows(assignments[member])

    print(f"\n{member}: {len(assignments[member])} images")
    for category in ["Healthy", "Mixed_Infected", "Single_Infected"]:
        print(f"  {category}: {category_counts[member][category]}")
    print(f"  Saved: {path}")

print("\nTotal assigned:", sum(map(len, assignments.values())))
print("Master inventory unchanged.")
