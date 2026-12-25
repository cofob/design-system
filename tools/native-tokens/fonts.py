# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools[woff]==4.60.1"]
# ///
"""Converts the web font to TTF: the variable font and one static font for each weight.

uv run tools/native-tokens/fonts.py
"""

import base64
import hashlib
from io import BytesIO
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "packages/design-system-css/src/styles/fonts/Manrope.woff2.base64"
SHA256 = "b079b975d509b2bac8c43ba6fac399095b9d9eb9bc7761486b5ea675da7b7fd1"
OUTPUT = Path(__file__).resolve().parent / "fonts"
WEIGHTS = {"Regular": 400, "Medium": 500, "SemiBold": 600, "Bold": 700}


def rename(font: TTFont, style: str, weight: int) -> None:
    """Sets the names that the systems use to find a static font."""
    # Older name tables have only four styles for each family, so the others get a family of their own.
    basic = style in ("Regular", "Bold")
    names = {
        1: "Manrope" if basic else f"Manrope {style}",
        2: style if basic else "Regular",
        3: f"Manrope-{style}",
        4: "Manrope" if style == "Regular" else f"Manrope {style}",
        6: f"Manrope-{style}",
        16: None if basic else "Manrope",
        17: None if basic else style,
        25: None,
    }
    table = font["name"]
    for name_id, value in names.items():
        table.removeNames(nameID=name_id)
        if value:
            table.setName(value, name_id, 3, 1, 0x409)
            table.setName(value, name_id, 1, 0, 0)
    font["OS/2"].usWeightClass = weight
    bold = style == "Bold"
    font["OS/2"].fsSelection = (font["OS/2"].fsSelection & ~0x61) | (0x20 if bold else 0x40)
    font["head"].macStyle = 1 if bold else 0


def main() -> None:
    data = base64.b64decode("".join(SOURCE.read_text().split()))
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise SystemExit("The web font has an unexpected SHA-256.")
    OUTPUT.mkdir(exist_ok=True)

    variable = TTFont(BytesIO(data), recalcTimestamp=False)
    variable.flavor = None
    variable.save(OUTPUT / "Manrope-Variable.ttf")
    for style, weight in WEIGHTS.items():
        source = TTFont(OUTPUT / "Manrope-Variable.ttf", recalcTimestamp=False)
        font = instancer.instantiateVariableFont(source, {"wght": weight})
        if "STAT" in font:
            del font["STAT"]
        rename(font, style, weight)
        font.save(OUTPUT / f"Manrope-{style}.ttf")


main()
