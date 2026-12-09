"""Recover the wrist, temple, and vest beneath the wrist thrower's moving pieces."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


MATERIAL = {
    "leather": ("#432d2d", "#79583e"),
    "linen": ("#756160", "#c2ae96"),
    "cloth": ("#47383b", "#645152"),
    "skin": ("#936a49", "#cc9d6b"),
    "metal": ("#79583e", "#ba8c5e"),
}


def restore_reel_part(visible, paths):
    full = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(full)
    for material, width, coordinates in paths:
        fiber(brush, coordinates, width, *MATERIAL[material])
    full.alpha_composite(visible)
    return full
