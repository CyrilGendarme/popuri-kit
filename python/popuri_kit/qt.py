"""Credits dialog for the PyQt6 apps (qt_ui_kit theme)."""

from __future__ import annotations

import html

from pathlib import Path

from PyQt6.QtGui import QPixmap
from PyQt6.QtWidgets import QDialog, QDialogButtonBox, QFrame, QHBoxLayout, QLabel, QScrollArea, QVBoxLayout, QWidget

ICONS = Path(__file__).with_name("icons")


def app_icon_path(app_id: str) -> Path | None:
    """Bundled 128 px icon of a Popuri app (e.g. for QApplication.setWindowIcon)."""
    p = ICONS / f"{app_id}.png"
    return p if p.exists() else None

from . import PLATFORM_LABELS, load_apps, other_apps


def _set_role(widget: QWidget, role: str) -> None:
    try:
        from qt_ui_kit.theme import set_role

        set_role(widget, role)
    except ImportError:
        pass


class CreditsDialog(QDialog):
    def __init__(self, current_app_id: str, extra_html: str = "", parent: QWidget | None = None) -> None:
        super().__init__(parent)
        self.setWindowTitle("Credits")
        self.resize(560, 640)
        catalogue = load_apps()
        current = next((a for a in catalogue["apps"] if a["id"] == current_app_id), None)
        publisher = catalogue["publisher"]

        layout = QVBoxLayout(self)
        title = QLabel("Credits")
        _set_role(title, "title")
        layout.addWidget(title)
        intro = QLabel(
            f'{html.escape(current["name"] if current else "This app")} is made by '
            f'<a href="{html.escape(publisher["url"])}">{html.escape(publisher["name"])}</a>.'
        )
        intro.setOpenExternalLinks(True)
        layout.addWidget(intro)
        if extra_html:
            extra = QLabel(extra_html)
            extra.setWordWrap(True)
            extra.setOpenExternalLinks(True)
            layout.addWidget(extra)

        heading = QLabel("More from Popuri")
        _set_role(heading, "accent")
        layout.addWidget(heading)

        body = QWidget()
        cards = QVBoxLayout(body)
        for app in other_apps(catalogue, current_app_id):
            card = QFrame()
            _set_role(card, "card")
            col = QVBoxLayout(card)
            head = QHBoxLayout()
            icon_path = app_icon_path(app["id"])
            if icon_path:
                icon = QLabel()
                icon.setPixmap(QPixmap(str(icon_path)).scaled(44, 44))
                icon.setFixedSize(44, 44)
                head.addWidget(icon)
            name = QLabel(html.escape(app["name"]))
            _set_role(name, "title")
            head.addWidget(name, 1)
            col.addLayout(head)
            tagline = QLabel(html.escape(app.get("tagline", "")))
            tagline.setWordWrap(True)
            _set_role(tagline, "dim")
            col.addWidget(tagline)
            links = []
            for key, url in app.get("platforms", {}).items():
                label = PLATFORM_LABELS.get(key, key)
                links.append(f'<a href="{html.escape(url)}">{label}</a>' if url else f"{label} (soon)")
            platforms = QLabel(" · ".join(links))
            platforms.setOpenExternalLinks(True)
            col.addWidget(platforms)
            cards.addWidget(card)
        cards.addStretch(1)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setWidget(body)
        layout.addWidget(scroll, 1)

        buttons = QDialogButtonBox(QDialogButtonBox.StandardButton.Close)
        buttons.rejected.connect(self.reject)
        layout.addWidget(buttons)
