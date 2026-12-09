"""Render the editable stroke manifest to the six-cell keyed PNG."""
from pathlib import Path
import json
import sys
from PIL import Image, ImageDraw

source = Path(__file__).with_name("pitch-black-pierce.json")
art = json.loads(source.read_text())
size = art["cell"]
x0, y0 = art["anchor"]
sheet = Image.new("RGB", (size * len(art["frames"]), size), art["matte"])
pen = ImageDraw.Draw(sheet)
for index, strokes in enumerate(art["frames"]):
    for tone, vertices in strokes:
        assert all(0 <= x + x0 < size and 0 <= y + y0 < size for x, y in vertices)
        points = [(index * size + x0 + x, y0 + y) for x, y in vertices]
        if len(points) == 1:
            pen.point(points[0], fill=art["palette"][tone])
        else:
            pen.line(points, fill=art["palette"][tone])
output = Path(sys.argv[1]) if len(sys.argv) > 1 else source.with_suffix(".png")
sheet.save(output, optimize=True)
