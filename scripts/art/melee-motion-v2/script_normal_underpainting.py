"""Restore the covered robe folds, hand grips and bound weapon sockets."""
from PIL import Image, ImageDraw

MATERIAL = {
    "wood": ("#554038", "#936a49"),
    "cloth": ("#47383b", "#645152"),
    "paper": ("#936a49", "#c2ae96"),
    "leather": ("#4b3a3e", "#645055"),
    "hide": ("#775954", "#926e59"),
    "wax": ("#66363a", "#89494b"),
}


def restore_script_part(visible, paths, outline):
    full = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(full)
    for material, width, seams in paths:
        points = [tuple(point) for point in seams]
        base, grain = MATERIAL[material]
        brush.line(points, fill=outline, width=width, joint="curve")
        brush.line(points, fill=base, width=width-2, joint="curve")
        if width >= 5:
            brush.line([(x-1, y-1) for x, y in points], fill=grain, width=1, joint="curve")
    full.alpha_composite(visible)
    return full
