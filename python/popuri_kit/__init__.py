"""Popuri kit for the PyQt6 apps: the shared app catalogue and a Credits dialog.

    from popuri_kit import CreditsDialog
    CreditsDialog("voice-to-midi-notes", parent=window).exec()

Reads the same ``apps.json`` as the web and mobile apps: the published copy
(https://popuri.com/apps.json, cached a day in ~/.popuri/apps.json) or the bundled one.
Styling comes from the app's qt_ui_kit theme (apply_theme), so this module only sets roles.
"""

from __future__ import annotations

import json
import time
import urllib.request
from pathlib import Path

APPS_URL = "https://popuri.com/apps.json"
BUNDLED = Path(__file__).resolve().parents[2] / "apps.json"
CACHE = Path.home() / ".popuri" / "apps.json"
MAX_AGE_S = 24 * 3600
PLATFORM_LABELS = {"web": "Web", "desktop": "Desktop", "mobile": "Mobile"}


def _valid(data: object) -> bool:
    return isinstance(data, dict) and isinstance(data.get("apps"), list) and all(
        isinstance(a, dict) and "id" in a and "name" in a for a in data["apps"]
    )


def load_apps(timeout: float = 3.0) -> dict:
    """The catalogue: fresh cache, else the published copy, else stale cache, else bundled."""
    cached = None
    try:
        cached = json.loads(CACHE.read_text(encoding="utf-8"))
        if _valid(cached) and time.time() - CACHE.stat().st_mtime < MAX_AGE_S:
            return cached
    except (OSError, ValueError):
        cached = None
    try:
        with urllib.request.urlopen(APPS_URL, timeout=timeout) as res:  # noqa: S310 (fixed https URL)
            data = json.loads(res.read().decode("utf-8"))
        if _valid(data):
            CACHE.parent.mkdir(parents=True, exist_ok=True)
            CACHE.write_text(json.dumps(data), encoding="utf-8")
            return data
    except (OSError, ValueError):
        pass
    if _valid(cached):
        return cached
    return json.loads(BUNDLED.read_text(encoding="utf-8"))


def other_apps(catalogue: dict, current_app_id: str) -> list[dict]:
    return [a for a in catalogue["apps"] if a["id"] != current_app_id]


def __getattr__(name: str):
    # Lazy so load_apps() works without PyQt6 installed.
    if name == "CreditsDialog":
        from .qt import CreditsDialog

        return CreditsDialog
    raise AttributeError(name)
