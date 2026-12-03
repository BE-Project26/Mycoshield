from pathlib import Path
import csv
import shutil
import os
import tkinter as tk
from tkinter import ttk, messagebox
from PIL import Image, ImageTk

ROOT = Path(__file__).resolve().parent.parent
CSV_FILE = ROOT / "dataset" / "mendeley_v2_annotation_inventory.csv"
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
    raise SystemExit(f"Inventory not found: {CSV_FILE}")

with CSV_FILE.open("r", newline="", encoding="utf-8-sig") as f:
    reader = csv.DictReader(f)
    fieldnames = reader.fieldnames
    rows = list(reader)

if not rows:
    raise SystemExit("The annotation inventory is empty.")

if not fieldnames or "image_path" not in fieldnames:
    raise SystemExit("The inventory is missing the image_path column.")

class Annotator:
    def __init__(self, root):
        self.root = root
        self.index = 0
        self.dirty = False
        self.tk_image = None
        self.backup_created = False

        root.title("MycoShield - Image Annotation Tool")
        root.geometry("1250x850")
        root.minsize(950, 650)

        main = ttk.Frame(root, padding=12)
        main.pack(fill="both", expand=True)

        self.counter = ttk.Label(main, text="", font=("Arial", 12, "bold"))
        self.counter.pack(anchor="w")

        self.info = ttk.Label(main, text="", font=("Arial", 10))
        self.info.pack(anchor="w", pady=(4, 10))

        content = ttk.Frame(main)
        content.pack(fill="both", expand=True)

        self.image_area = ttk.Label(
            content,
            text="Image preview",
            anchor="center",
            relief="groove"
        )
        self.image_area.pack(side="left", fill="both", expand=True, padx=(0, 12))

        side = ttk.Frame(content, width=330)
        side.pack(side="right", fill="y")
        side.pack_propagate(False)

        ttk.Label(
            side,
            text="Select visible class(es):",
            font=("Arial", 11, "bold")
        ).pack(anchor="w")

        ttk.Label(
            side,
            text="You may select more than one. Do not guess."
        ).pack(anchor="w", pady=(3, 6))

        self.class_list = tk.Listbox(
            side,
            selectmode=tk.MULTIPLE,
            height=10,
            exportselection=False,
            font=("Arial", 10)
        )
        for label in LABELS:
            self.class_list.insert(tk.END, label)
        self.class_list.pack(fill="x")
        self.class_list.bind("<<ListboxSelect>>", self.mark_dirty)

        ttk.Label(
            side,
            text="Review status:",
            font=("Arial", 11, "bold")
        ).pack(anchor="w", pady=(18, 5))

        self.status = tk.StringVar(value="PENDING")
        self.status_box = ttk.Combobox(
            side,
            textvariable=self.status,
            values=STATUSES,
            state="readonly"
        )
        self.status_box.pack(fill="x")
        self.status_box.bind("<<ComboboxSelected>>", self.mark_dirty)

        ttk.Label(
            side,
            text="Reviewer notes:",
            font=("Arial", 11, "bold")
        ).pack(anchor="w", pady=(18, 5))

        self.notes = tk.Text(side, height=8, wrap="word")
        self.notes.pack(fill="x")
        self.notes.bind("<KeyRelease>", self.mark_dirty)

        ttk.Label(
            side,
            text=(
                "Reminder: These are provisional visual observations. "
                "Do not treat them as expert-confirmed disease diagnoses."
            ),
            wraplength=310,
            foreground="#8a4b08"
        ).pack(anchor="w", pady=15)

        nav = ttk.Frame(main)
        nav.pack(fill="x", pady=(12, 0))

        ttk.Button(nav, text="Previous", command=lambda: self.move(-1)).pack(side="left")
        ttk.Button(nav, text="Save", command=self.save).pack(side="left", padx=8)
        ttk.Button(nav, text="Save & Next", command=self.save_next).pack(side="left")
        ttk.Button(nav, text="Next without saving", command=lambda: self.move(1)).pack(side="left", padx=8)

        root.protocol("WM_DELETE_WINDOW", self.close)
        self.load_image()

    def mark_dirty(self, event=None):
        self.dirty = True

    def load_image(self):
        row = rows[self.index]
        self.counter.config(
            text=f"Image {self.index + 1} of {len(rows)}"
        )
        self.info.config(
            text=f"Source: {row['source_category']}    |    {row['image_path']}"
        )

        self.class_list.selection_clear(0, tk.END)
        saved_labels = [
            x.strip() for x in row.get("provisional_label", "").split(";")
            if x.strip()
        ]
        for i, label in enumerate(LABELS):
            if label in saved_labels:
                self.class_list.selection_set(i)

        saved_status = row.get("review_status", "PENDING") or "PENDING"
        self.status.set(saved_status if saved_status in STATUSES else "PENDING")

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

    def save(self):
        row = rows[self.index]
        selected = self.class_list.curselection()
        row["provisional_label"] = "; ".join(LABELS[i] for i in selected)
        row["review_status"] = self.status.get()
        row["reviewer_notes"] = self.notes.get("1.0", "end-1c").strip()

        if not self.backup_created:
            backup = CSV_FILE.with_suffix(".csv.bak")
            if not backup.exists():
                shutil.copy2(CSV_FILE, backup)
            self.backup_created = True

        temp_file = CSV_FILE.with_suffix(".csv.tmp")
        with temp_file.open("w", newline="", encoding="utf-8-sig") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)

        os.replace(temp_file, CSV_FILE)
        self.dirty = False
        self.root.title("MycoShield - Image Annotation Tool | Saved")
        return True

    def move(self, amount):
        if self.dirty:
            choice = messagebox.askyesnocancel(
                "Unsaved changes",
                "Save your changes before moving to another image?"
            )
            if choice is None:
                return
            if choice:
                self.save()

        new_index = self.index + amount
        if new_index < 0 or new_index >= len(rows):
            messagebox.showinfo("Annotation", "You have reached the end.")
            return

        self.index = new_index
        self.load_image()

    def save_next(self):
        self.save()
        if self.index < len(rows) - 1:
            self.index += 1
            self.load_image()
        else:
            messagebox.showinfo("Complete", "You reached the final image.")

    def close(self):
        if self.dirty:
            choice = messagebox.askyesnocancel(
                "Unsaved changes",
                "Save your changes before closing?"
            )
            if choice is None:
                return
            if choice:
                self.save()
        self.root.destroy()

root = tk.Tk()
app = Annotator(root)
root.mainloop()
