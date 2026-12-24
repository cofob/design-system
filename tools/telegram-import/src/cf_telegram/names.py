"""Pack links, and names for packs in the repository."""

import re
from collections.abc import Iterable
from urllib.parse import parse_qs, urlsplit

ANIMATED_EMOJI = "animated-emoji"
_SHORT_NAME = re.compile(r"[A-Za-z0-9_]+")
_WORDS = re.compile(r"[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z0-9]+|[A-Z0-9]+")


def parse_pack(value: str) -> str:
    """Returns the short name for a link or a short name, or ANIMATED_EMOJI for the standard emoji."""
    if value == ANIMATED_EMOJI:
        return value
    name = value
    if value.startswith(("t.me/", "telegram.me/")):
        value = f"https://{value}"
    url = urlsplit(value)
    if url.scheme in ("http", "https"):
        kind, _, name = url.path.strip("/").partition("/")
        if url.hostname not in ("t.me", "telegram.me") or kind not in ("addstickers", "addemoji"):
            raise ValueError(f"{value} is not a link to a sticker or emoji pack.")
    elif url.scheme == "tg":
        name = parse_qs(url.query).get("set", [""])[0]
        if url.netloc not in ("addstickers", "addemoji"):
            raise ValueError(f"{value} is not a link to a sticker or emoji pack.")
    if not _SHORT_NAME.fullmatch(name):
        raise ValueError(f"{value} has no valid pack name.")
    return name


def pack_names(short_name: str, slugs: Iterable[str], prefixes: Iterable[str]) -> tuple[str, str]:
    """Derives a slug and a component prefix that no other pack uses."""
    base = re.sub(r"_by_\w+$", "", short_name, flags=re.IGNORECASE)
    words = [word.lower() for word in _WORDS.findall(base)] or ["pack"]
    if words[0][0].isdigit():
        words.insert(0, "pack")
    used_slugs = {slug.lower() for slug in slugs}
    used_prefixes = {prefix.lower() for prefix in prefixes}
    suffix = 1
    while True:
        parts = words if suffix == 1 else [*words, f"v{suffix}"]
        slug = "-".join(parts)
        prefix = "".join(part.capitalize() for part in parts)
        if slug not in used_slugs and prefix.lower() not in used_prefixes:
            return slug, prefix
        suffix += 1
