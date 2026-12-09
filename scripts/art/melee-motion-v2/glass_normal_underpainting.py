"""Restore the hidden shoulder sockets, moving cloth roots and quartz hardware."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


MATERIAL = {
    "bronze": ("#554038", "#936a49"),
    "cloth": ("#47383b", "#645152"),
    "wool": ("#57574a", "#686756"),
    "rope": ("#79583e", "#ba8c5e"),
    "glass": ("#375653", "#486e65"),
}


def restore_glass_part(visible, paths):
    full = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(full)
    for material, width, bindings in paths:
        fiber(brush, bindings, width, *MATERIAL[material])
    full.alpha_composite(visible)
    return full
