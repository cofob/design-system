# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools[woff]==4.60.1"]
# ///
"""Converts the web font to TTF: the variable font, one static font for each weight, and two italic fonts.

Manrope has no italic. The italic fonts are the upright fonts with a slant, for gpui, which does not slant text.

uv run tools/native-tokens/fonts.py
"""

import base64
import hashlib
import math
from io import BytesIO
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph
from fontTools.ttLib.tables.otBase import BaseTable
from fontTools.ttLib.tables.ttProgram import Program
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "packages/design-system-css/src/styles/fonts/Manrope.woff2.base64"
SHA256 = "b079b975d509b2bac8c43ba6fac399095b9d9eb9bc7761486b5ea675da7b7fd1"
OUTPUT = Path(__file__).resolve().parent / "fonts"
WEIGHTS = {"Regular": 400, "Medium": 500, "SemiBold": 600, "Bold": 700}
ITALICS = {"Regular": "Italic", "Bold": "Bold Italic"}
ANGLE = 12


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


def slant_anchors(value: object, slope: float) -> None:
    """Moves the points that hold the marks in the GPOS table."""
    if isinstance(value, list):
        for item in value:
            slant_anchors(item, slope)
    elif isinstance(value, BaseTable):
        value.ensureDecompiled()
        if type(value).__name__.endswith("Anchor"):
            value.XCoordinate += round(value.YCoordinate * slope)
        for item in vars(value).values():
            slant_anchors(item, slope)


def slant(font: TTFont, style: str) -> None:
    """Makes an italic font from an upright one. The widths and the kerning stay."""
    slope = math.tan(math.radians(ANGLE))
    glyf, hmtx = font["glyf"], font["hmtx"]
    names = font.getGlyphOrder()
    for name in names:
        glyf[name].removeHinting()
    # A turned or mirrored part would lean the wrong way, so these glyphs get outlines of their own.
    turned = [
        name
        for name in names
        if glyf[name].isComposite() and any(hasattr(part, "transform") for part in glyf[name].components)
    ]
    outlines = {name: glyf[name].getCoordinates(glyf) for name in turned}
    for name, (coordinates, ends, flags) in outlines.items():
        glyph = Glyph()
        glyph.numberOfContours = len(ends)
        glyph.coordinates, glyph.endPtsOfContours, glyph.flags = coordinates, ends, flags
        glyph.program = Program()
        glyf[name] = glyph
    for name in names:
        glyph = glyf[name]
        if glyph.isComposite():
            for part in glyph.components:
                # The parts are already slanted, so only their positions change.
                part.x += round(part.y * slope)
        elif glyph.numberOfContours > 0:
            for index, (x, y) in enumerate(glyph.coordinates):
                glyph.coordinates[index] = (x + round(y * slope), y)
    for name in names:
        glyph = glyf[name]
        glyph.recalcBounds(glyf)
        hmtx[name] = (hmtx[name][0], getattr(glyph, "xMin", 0))
    for tag in ("fpgm", "prep", "cvt "):
        if tag in font:
            del font[tag]
    slant_anchors(font["GPOS"].table, slope)

    font["post"].italicAngle = -ANGLE
    font["hhea"].caretSlopeRise = font["head"].unitsPerEm
    font["hhea"].caretSlopeRun = round(font["head"].unitsPerEm * slope)
    font["OS/2"].fsSelection = (font["OS/2"].fsSelection & ~0x40) | 0x01
    font["head"].macStyle |= 2
    file_name = f"Manrope-{style.replace(' ', '')}"
    for name_id, value in {2: style, 3: file_name, 4: f"Manrope {style}", 6: file_name}.items():
        font["name"].setName(value, name_id, 3, 1, 0x409)
        font["name"].setName(value, name_id, 1, 0, 0)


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
    for style, italic in ITALICS.items():
        font = TTFont(OUTPUT / f"Manrope-{style}.ttf", recalcTimestamp=False)
        slant(font, italic)
        font.save(OUTPUT / f"Manrope-{italic.replace(' ', '')}.ttf")


main()
