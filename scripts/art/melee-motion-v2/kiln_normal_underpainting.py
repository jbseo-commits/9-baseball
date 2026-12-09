"""Paint hidden clay joints, leather mounts and tail roots below split cels."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


MATERIAL = {
    "skin": ("#76473d", "#a1654a"),
    "clay": ("#895342", "#c8865a"),
    "leather": ("#554038", "#936a49"),
    "shade": ("#4e3130", "#76473d"),
}


def restore_kiln_part(visible, paths):
    full = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(full)
    for material, width, seats in paths:
        fiber(brush, seats, width, *MATERIAL[material])
    full.alpha_composite(visible)
    return full
