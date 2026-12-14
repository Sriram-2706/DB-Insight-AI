"""Compatibility entrypoint for local `uvicorn backend.main:app` usage."""
from os import chdir, getcwd
from pathlib import Path
from runpy import run_path

root = Path(__file__).resolve().parents[1]
previous_directory = getcwd()
try:
    chdir(root)
    app = run_path(str(root / "main.py"))["app"]
finally:
    chdir(previous_directory)
