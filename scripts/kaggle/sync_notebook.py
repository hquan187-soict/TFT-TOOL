"""Rebuild TFT-Meta-AI-v1.ipynb from train_meta_v2.py, the CI source of truth.

Each `# %%` section becomes one cell; `# %% [markdown]` sections become markdown cells.
Usage: python scripts/kaggle/sync_notebook.py          (rewrite the notebook)
       python scripts/kaggle/sync_notebook.py --check  (exit 1 when the notebook is stale)
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / "train_meta_v2.py"
NOTEBOOK = HERE / "TFT-Meta-AI-v1.ipynb"


def build_cells(source: str) -> list:
    headers = re.findall(r"^# %%(.*)\n", source, flags=re.M)
    bodies = re.split(r"^# %%.*\n", source, flags=re.M)[1:]
    cells = []
    for header, body in zip(headers, bodies):
        body = body.rstrip("\n")
        if "[markdown]" in header:
            text = "\n".join(line[2:] if line.startswith("# ") else line.lstrip("#") for line in body.splitlines())
            cells.append({"cell_type": "markdown", "metadata": {}, "source": text.splitlines(keepends=True)})
        else:
            cells.append({
                "cell_type": "code", "execution_count": None, "metadata": {}, "outputs": [],
                "source": body.splitlines(keepends=True),
            })
    return cells


def render(notebook: dict) -> str:
    return json.dumps(notebook, indent=1, ensure_ascii=False) + "\n"


def main() -> int:
    current = NOTEBOOK.read_text(encoding="utf-8")
    notebook = json.loads(current)
    notebook["cells"] = build_cells(SCRIPT.read_text(encoding="utf-8"))
    expected = render(notebook)
    if "--check" in sys.argv:
        if expected != current:
            print(f"{NOTEBOOK.name} is out of sync. Run: python scripts/kaggle/sync_notebook.py")
            return 1
        print(f"{NOTEBOOK.name} matches {SCRIPT.name}.")
        return 0
    NOTEBOOK.write_text(expected, encoding="utf-8")
    print(f"Rebuilt {NOTEBOOK.name} with {len(notebook['cells'])} cells.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
