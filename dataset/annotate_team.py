from pathlib import Path
import csv
import shutil
import os
import sys
import tkinter as tk
from tkinter import ttk, messagebox
from PIL import Image, ImageTk

ROOT = Path(__file__).resolve().parent.parent
ASSIGNMENT_DIR = ROOT / "dataset" / "team_assignments"

MEMBERS = ["Member_1", "Member_2", "Member_3", "Member_4"]

if len(sys.argv) != 2 or sys.argv[1] not in MEMBERS:
    raise SystemExit(
        "Usage: python dataset/annotate_team.py Member_1\n"
        "Choose Member_1, Member_2, Member_3 or Member_4."
    )

MEMBER = sys.argv[1]
CSV_FILE = ASSIGNMENT_DIR / f"{MEMBER}_annotations.csv"

LABELS = [
    "Healthy White",
    "Creamy / Off-White",
    "Green Contamination",
    "Pink Contamination",
    "Yellow Abnormality",
    "Brown Blotch",
    "Possible Insect Infestation",
    "No / Abnormal Growth",
]

STATUSES = [
    "PENDING",
    "PROVISIONAL",
    "MIXED / MULTIPLE CONDITIONS",
    "UNCLEAR IMAGE",
    "NEEDS EXPERT REVIEW",
    "NOT APPLICABLE",
]

if not CSV_FILE.exists():
    raise SystemExit(f"Assignment file not found: {CSV_FILE}")

def load_rows():
    with CSV_FILE.open("r", newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        fields = list(reader.fieldnames or [])
        data = list(reader)

    required = {
        "image_path", "source_category", "provisional_label",
        "verified_label", "review_status", "reviewer_notes",
        "annotator_id"
    }

    if not required.issubset(fields):
        raise SystemExit("Assignment CSV is missing required columns.")

    if any(r["annotator_id"] != MEMBER for r in data):
        raise SystemExit("Assignment contains an unexpected annotator ID.")

    return fields, data

FIELDS, ROWS = load_rows()

if not ROWS:
    raise SystemExit("This assignment contains no images.")

class TeamAnnotator:
    def __init__(self, root):
        self.root = root
        self.index = 0
        self.dirty = False
        self.tk_image = None

        root.title(f"MycoShield Annotation - {MEMBER}")
        root.geometry("1250x850")
        root.minsize(950, 650)

        main = ttk.Frame(root, padding=12)
        main.pack(fill="both", expand=True)

        self.counter = ttk.Label(main, font=("Arial", 12, "bold"))
        self.counter.pack(anchor="w")

        self.info = ttk.Label(main, font=("Arial", 10))
        self.info.pack(anchor="w", pady=(4, 10))

        content = ttk.Frame(main)
        content.pack(fill="both", expand=True)

        self.image_area = ttk.Label(
            content, text="Image preview",
            anchor="center", relief="groove"
        )
        self.image_area.pack(
            side="left", fill="both", expand=True, padx=(0, 12)
        )

        side = ttk.Frame(content, width=330)
        side.pack(side="right", fill="y")
        side.pack_propagate(False)

        ttk.Label(
            side, text="Select visible class(es):",
            font=("Arial", 11, "bold")
        ).pack(anchor="w")

        ttk.Label(
            side, text="Select multiple only when appropriate."
        ).pack(anchor="w", pady=(3, 6))

        self.class_list = tk.Listbox(
            side, selectmode=tk.MULTIPLE,
            height=10, exportselection=False,
            font=("Arial", 10)
        )
        for label in LABELS:
            self.class_list.insert(tk.END, label)
        self.class_list.pack(fill="x")
        self.class_list.bind("<<ListboxSelect>>", self.mark_dirty)

        ttk.Label(
            side, text="Review status:",
            font=("Arial", 11, "bold")
        ).pack(anchor="w", pady=(18, 5))

        self.status = tk.StringVar(value="PENDING")
        self.status_box = ttk.Combobox(
            side, textvariable=self.status,
            values=STATUSES, state="readonly"
        )
        self.status_box.pack(fill="x")
        self.status_box.bind("<<ComboboxSelected>>", self.mark_dirty)

        ttk.Label(
            side, text="Reviewer notes:",
            font=("Arial", 11, "bold")
        ).pack(anchor="w", pady=(18, 5))

        self.notes = tk.Text(side, height=8, wrap="word")
        self.notes.pack(fill="x")
        self.notes.bind("<KeyRelease>", self.mark_dirty)

        ttk.Label(
            side,
            text=(
                "Labels are provisional visual observations. "
                "Do not enter expert-confirmed diagnoses without verification."
            ),
            wraplength=310,
            foreground="#8a4b08"
        ).pack(anchor="w", pady=15)

        nav = ttk.Frame(main)
        nav.pack(fill="x", pady=(12, 0))

        ttk.Button(
            nav, text="Previous",
            command=lambda: self.move(-1)
        ).pack(side="left")

        ttk.Button(
            nav, text="Save",
            command=self.save
        ).pack(side="left", padx=8)

        ttk.Button(
            nav, text="Save & Next",
            command=self.save_next
        ).pack(side="left")

        ttk.Button(
            nav, text="Next without saving",
            command=lambda: self.move(1)
        ).pack(side="left", padx=8)

        root.protocol("WM_DELETE_WINDOW", self.close)
        self.load_image()

    def mark_dirty(self, event=None):
        self.dirty = True
        self.root.title(f"MycoShield Annotation - {MEMBER} | Unsaved changes")

    def load_image(self):
        row = ROWS[self.index]

        self.counter.config(
            text=f"{MEMBER} | Image {self.index + 1} of {len(ROWS)}"
        )
        self.info.config(
            text=f"Source: {row['source_category']} | {row['image_path']}"
        )

        self.class_list.selection_clear(0, tk.END)
        saved = [
            x.strip() for x in row.get("provisional_label", "").split(";")
            if x.strip()
        ]

        for i, label in enumerate(LABELS):
            if label in saved:
                self.class_list.selection_set(i)

        saved_status = row.get("review_status", "PENDING") or "PENDING"
        self.status.set(
            saved_status if saved_status in STATUSES else "PENDING"
        )

        self.notes.delete("1.0", tk.END)
        self.notes.insert("1.0", row.get("reviewer_notes", ""))

        image_path = ROOT / row["image_path"]

        try:
            with Image.open(image_path) as img:
                img = img.convert("RGB")
                img.thumbnail((850, 680))
                self.tk_image = ImageTk.PhotoImage(img)

            self.image_area.config(image=self.tk_image, text="")
        except Exception as exc:
            self.tk_image = None
            self.image_area.config(
                image="",
                text=f"Could not display image:\n{image_path}\n\n{exc}"
            )

        self.dirty = False
        self.root.title(f"MycoShield Annotation - {MEMBER}")

    def save(self):
        row = ROWS[self.index]

        selected = self.class_list.curselection()
        row["provisional_label"] = "; ".join(
            LABELS[i] for i in selected
        )
        row["review_status"] = self.status.get()
        row["reviewer_notes"] = self.notes.get(
            "1.0", "end-1c"
        ).strip()

        backup = CSV_FILE.with_suffix(".csv.bak")
        if not backup.exists():
            shutil.copy2(CSV_FILE, backup)

        temp = CSV_FILE.with_suffix(".csv.tmp")

        try:
            with temp.open("w", newline="", encoding="utf-8-sig") as f:
                writer = csv.DictWriter(f, fieldnames=FIELDS)
                writer.writeheader()
                writer.writerows(ROWS)

            os.replace(temp, CSV_FILE)
        except Exception:
            if temp.exists():
                temp.unlink()
            raise

        self.dirty = False
        self.root.title(f"MycoShield Annotation - {MEMBER} | Saved")
        return True

    def move(self, amount):
        if self.dirty:
            choice = messagebox.askyesnocancel(
                "Unsaved changes",
                "Save changes before moving?"
            )
            if choice is None:
                return
            if choice:
                self.save()

        new_index = self.index + amount
        if not 0 <= new_index < len(ROWS):
            messagebox.showinfo("Annotation", "No more images in this direction.")
            return

        self.index = new_index
        self.load_image()

    def save_next(self):
        self.save()
        if self.index < len(ROWS) - 1:
            self.index += 1
            self.load_image()
        else:
            messagebox.showinfo(
                "Assignment complete",
                f"{MEMBER}: You reached the final image."
            )

    def close(self):
        if self.dirty:
            choice = messagebox.askyesnocancel(
                "Unsaved changes",
                "Save changes before closing?"
            )
            if choice is None:
                return
            if choice:
                self.save()

        self.root.destroy()

root = tk.Tk()
app = TeamAnnotator(root)
root.mainloop()
