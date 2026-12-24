"""The stickers package that receives the imported packs."""

import json
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .names import pack_names
from .telegram import Pack

REPOSITORY = Path(__file__).resolve().parents[4]


@dataclass(frozen=True)
class Workspace:
    root: Path = REPOSITORY / "packages" / "design-system-stickers"

    @property
    def _config(self) -> Path:
        return self.root / "scripts" / "packs.json"

    def packs(self) -> list[dict[str, Any]]:
        return json.loads(self._config.read_text(encoding="utf-8"))

    def _save(self, packs: list[dict[str, Any]]) -> None:
        text = json.dumps(packs, ensure_ascii=False, indent=2) + "\n"
        self._config.write_text(text, encoding="utf-8")

    def find(self, key: str) -> dict[str, Any] | None:
        return next((pack for pack in self.packs() if pack["key"].lower() == key.lower()), None)

    def is_generated(self, key: str) -> bool:
        entry = self.find(key)
        return entry is not None and self._catalog(entry["slug"]).exists()

    def _catalog(self, slug: str) -> Path:
        return self.root / "src" / "generated" / "catalogs" / f"{slug}.json"

    def cache(self, slug: str) -> Path:
        return self.root / ".cache" / "telegram" / slug

    def entry(self, pack: Pack, slug: str | None = None, prefix: str | None = None) -> dict[str, Any]:
        """The configuration of a pack. A pack that is already in the list keeps its names."""
        existing = self.find(pack.key)
        if existing:
            if slug not in (None, existing["slug"]) or prefix not in (None, existing["componentPrefix"]):
                raise ValueError(f"{pack.key} already has the names {existing['slug']} and "
                                 f"{existing['componentPrefix']}.")  # fmt: skip
            return existing
        others = self.packs()
        slugs = [other["slug"] for other in others]
        prefixes = [other["componentPrefix"] for other in others]
        names = ("telegram-emoji", "TelegramEmoji") if pack.system else pack_names(pack.key, slugs, prefixes)
        entry = {
            "key": pack.key,
            "slug": slug or names[0],
            "componentPrefix": prefix or names[1],
            "type": pack.type,
        }
        if not re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+)*", entry["slug"]):
            raise ValueError(f"Invalid slug: {entry['slug']}")
        if not re.fullmatch(r"[A-Z][A-Za-z0-9]*", entry["componentPrefix"]):
            raise ValueError(f"Invalid component prefix: {entry['componentPrefix']}")
        if entry["slug"] in slugs or entry["componentPrefix"].lower() in map(str.lower, prefixes):
            raise ValueError(f"Another pack already uses {entry['slug']} or {entry['componentPrefix']}.")
        if pack.system:
            entry["naming"] = "codepoint"
        return entry

    def generate(self, entry: dict[str, Any]) -> None:
        """Adds the pack to the list and converts it. A new pack that fails does not stay in the list."""
        before = self.packs()
        is_new = entry not in before
        if is_new:
            self._save([*before, entry])
        try:
            self._run_generator(entry["slug"])
        except BaseException:
            if is_new:
                self._save(before)
            raise

    def _run_generator(self, slug: str) -> None:
        subprocess.run(["node", "scripts/generate.mjs", "--pack", slug], cwd=self.root, check=True)
