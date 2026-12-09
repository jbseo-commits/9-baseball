"""Restore the bark ribbing and the thorn shaft hidden by the original mantle and hand."""
from PIL import Image, ImageDraw


def fiber(draw, points, width, base, grain):
    points = [tuple(point) for point in points]
    draw.line(points, fill="#231c25", width=width, joint="curve")
    draw.line(points, fill=base, width=width-2, joint="curve")
    if width >= 5:
        draw.line([(x-1, y-1) for x, y in points], fill=grain, width=1, joint="curve")


def restore_guide_branch(visible, geometry):
    result = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(result), geometry["branch"], 4, "#79583e", "#936a49")
    result.alpha_composite(visible)
    return result


def restore_guide_mantle(visible, geometry):
    result = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(result), geometry["mantle_link"], 5, "#554038", "#936a49")
    result.alpha_composite(visible)
    return result


def restore_guide_body(visible, geometry, grip):
    result = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(result)
    fiber(brush, geometry["spine"], 13, "#554038", "#936a49")
    fiber(brush, geometry["retainer"], 8, "#432d2d", "#79583e")
    for x, y in geometry["spine"][1:-1]:
        brush.line((x-5, y-5, x-3, y+7), fill="#79583e", width=2)
        brush.line((x-3, y-4, x-1, y-1, x-2, y+4), fill="#ba8c5e", width=1)
        brush.line((x+3, y-3, x+4, y+1, x+4, y+6), fill="#322329", width=2)
        brush.point([(x-4, y+1), (x-2, y+6), (x+2, y-1)], fill="#a67c52")
    for x, y in geometry["retainer"][1:-1]:
        brush.line((x-2, y-3, x+1, y+2, x, y+5), fill="#936a49", width=1)
        brush.line((x+2, y-2, x+3, y+2, x+1, y+7), fill="#231c25", width=1)
    for leg in geometry["legs"]:
        fiber(brush, leg, 6, "#432d2d", "#79583e")
    fiber(brush, geometry["forearm"], 8, "#554038", "#936a49")
    x, y = grip
    brush.ellipse((x-3, y-3, x+3, y+3), fill="#231c25")
    brush.line((x-2, y-1, x+2, y-2), fill="#ba8c5e", width=2)
    brush.line((x-2, y+1, x+1, y), fill="#936a49", width=2)
    result.alpha_composite(visible)
    return result
