# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow==13.0.0"]
# ///
"""Converts the recorded snapshots to WebP without loss.

RECORD_SNAPSHOTS=1 writes PNG files to .build/snapshots, because the OS reads WebP but does not write it.
Run it in any folder: uv run scripts/convert-snapshots.py
"""

from io import BytesIO
from pathlib import Path

from PIL import Image

package = Path(__file__).resolve().parent.parent
count = before = after = 0

for source in sorted((package / ".build/snapshots").glob("*/*.png")):
    image = Image.open(source)
    if image.mode not in ("RGB", "RGBA"):
        raise SystemExit(f"{source.name} has the unexpected mode {image.mode}.")
    profile = image.info.get("icc_profile")
    data = BytesIO()
    # exact keeps the color of transparent pixels.
    image.save(data, "WEBP", lossless=True, exact=True, quality=100, method=6, icc_profile=profile)
    copy = Image.open(data)
    # WebP drops an alpha channel without transparent pixels.
    if image.convert("RGBA").tobytes() != copy.convert("RGBA").tobytes() or copy.info.get("icc_profile") != profile:
        raise SystemExit(f"{source.name} changed in the conversion.")

    folder = package / "Tests/CofobDesignTests/Snapshots" / source.parent.name
    folder.mkdir(parents=True, exist_ok=True)
    (folder / source.name).with_suffix(".webp").write_bytes(data.getvalue())
    # The images from before WebP.
    (folder / source.name).unlink(missing_ok=True)
    count, before, after = count + 1, before + source.stat().st_size, after + len(data.getvalue())
    source.unlink()

print(f"{count} images, {before} bytes as PNG, {after} bytes as WebP")
