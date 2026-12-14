"""Compatibility entrypoint for local `uvicorn backend.main:app` usage."""
from pathlib import Path
from runpy import run_path

app = run_path(str(Path(__file__).resolve().parents[1] / "main.py"))["app"]
