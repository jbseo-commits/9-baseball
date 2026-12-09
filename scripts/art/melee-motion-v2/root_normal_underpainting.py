"""Restore the bark core underneath leaf blades, pods and root braces."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


MATERIAL = {
    "bark": ("#554038", "#936a49"),
    "cortex": ("#694d3a", "#ba8c5e"),
    "leaf": ("#444829", "#7a8250"),
    "husk": ("#79583e", "#cc9d6b"),
}


def restore_root_part(visible, paths):
    full = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(full)
    for material, width, roots in paths:
        fiber(brush, roots, width, *MATERIAL[material])
    full.alpha_composite(visible)
    return full
