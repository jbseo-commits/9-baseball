"""Draw Sera's armor and equipment where the original pose obscures them."""
from math import hypot

from PIL import Image, ImageChops, ImageDraw


def armor_behind_shield(body, shield_alpha, sword_alpha, hem_alpha, rig, sword_grip):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    cx, cy = rig["chest"]
    hx, hy = rig["hip"]

    def chest(color, points):
        draw.polygon([(cx + x, cy + y) for x, y in points], fill=color)

    chest("#150e16", [(-13,-10),(-9,-16),(9,-15),(16,-10),(17,0),(13,10),(10,19),(7,22),
                       (-6,23),(-13,18),(-14,9),(-17,-1)])
    chest("#36232c", [(-12,-9),(-8,-14),(8,-13),(14,-9),(15,0),(11,10),(9,18),(6,20),
                       (-6,21),(-11,17),(-12,8),(-15,0)])
    chest("#48333c", [(-11,-8),(-6,-12),(8,-11),(12,-7),(11,-2),(7,2),(2,4),(-5,2),(-9,-1)])
    chest("#61464f", [(-8,-8),(-5,-10),(1,-10),(6,-8),(4,-6),(0,-7),(-5,-5),(-8,-5)])
    chest("#67515a", [(6,-10),(9,-9),(11,-5),(8,-2),(6,-4),(7,-6)])
    chest("#a37168", [(7,-9),(9,-8),(9,-6),(8,-7)])
    chest("#23141d", [(-10,2),(-5,5),(2,6),(9,2),(10,4),(7,8),(2,10),(-4,9),(-9,6)])
    chest("#48333c", [(-9,7),(-4,10),(2,11),(9,7),(8,11),(3,14),(-3,14),(-8,11)])
    chest("#61464f", [(-8,11),(-3,15),(3,15),(7,12),(6,15),(1,18),(-4,17),(-8,15)])
    chest("#23141d", [(-9,17),(-4,18),(3,18),(8,15),(8,18),(4,21),(-5,21),(-9,20)])

    def hip(color, points):
        draw.polygon([(hx + x, hy + y) for x, y in points], fill=color)

    hip("#150e16", [(-11,-6),(3,-9),(11,-6),(16,0),(20,9),(19,15),(14,19),(10,17),(8,12),
                     (2,10),(-3,14),(-10,13),(-13,9)])
    hip("#36232c", [(-10,-4),(3,-7),(10,-4),(14,1),(18,9),(17,15),(14,17),(11,15),(9,11),
                     (1,8),(-4,12),(-9,11),(-11,8)])
    hip("#48333c", [(-10,0),(-5,-2),(2,0),(4,5),(1,8),(-4,8),(-8,11),(-10,8)])
    hip("#67515a", [(-8,1),(-5,0),(-2,1),(-3,3),(-6,3),(-8,5)])
    hip("#48333c", [(3,-3),(10,-1),(14,4),(17,9),(15,13),(11,11),(9,6),(6,4)])
    hip("#61464f", [(8,1),(11,2),(14,7),(13,10),(11,8),(10,5)])
    hip("#a37168", [(9,2),(11,3),(12,5),(10,4)])
    hip("#23141d", [(-11,-5),(-3,-5),(5,-6),(11,-6),(12,-3),(7,-1),(-3,0),(-10,1)])
    hip("#8f5b55", [(-10,-4),(-3,-4),(5,-5),(10,-5),(10,-3),(5,-2),(-3,-1),(-10,0)])
    hip("#c68470", [(-4,-4),(-1,-4),(-1,-2),(-4,-2)])

    shoulder, elbow, grip = [tuple(point) for point in rig["arm"]]
    draw.line([shoulder, elbow], fill="#150e16", width=13)
    draw.line([shoulder, elbow], fill="#48333c", width=10)
    draw.line([(x - 2, y - 2) for x, y in (shoulder, elbow)], fill="#61464f", width=5)
    draw.ellipse((shoulder[0] - 6, shoulder[1] - 6, shoulder[0] + 6, shoulder[1] + 4), fill="#36232c")
    draw.arc((shoulder[0]-6, shoulder[1]-6, shoulder[0]+6, shoulder[1]+4), 190, 308, fill="#a37168", width=2)
    draw.line([elbow, grip], fill="#150e16", width=10)
    draw.line([elbow, grip], fill="#48333c", width=7)
    draw.line([(x - 2, y - 1) for x, y in (elbow, grip)], fill="#67515a", width=3)
    draw.ellipse((grip[0] - 4, grip[1] - 3, grip[0] + 4, grip[1] + 3), fill="#150e16")
    draw.ellipse((grip[0] - 3, grip[1] - 2, grip[0] + 3, grip[1] + 2), fill="#ae837d")
    draw.line((grip[0] - 2, grip[1] - 2, grip[0] + 1, grip[1] - 1), fill="#f5caac")
    sx, sy = sword_grip
    draw.ellipse((sx - 4, sy - 3, sx + 4, sy + 3), fill="#150e16")
    draw.ellipse((sx - 3, sy - 2, sx + 3, sy + 2), fill="#ae837d")
    draw.line((sx - 2, sy - 2, sx + 1, sy - 1), fill="#f5caac")
    obscured = ImageChops.lighter(ImageChops.lighter(shield_alpha, sword_alpha), hem_alpha)
    body.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), obscured))
    return body


def restore_shield_face(visible, sword_alpha, center):
    image = visible.copy()
    mask = visible.getchannel("A")
    x0, y0 = center
    patch = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(patch)
    left, top, right, bottom = mask.getbbox()
    for x in range(left, right):
        ys = [y for y in range(top, bottom) if mask.getpixel((x, y))]
        if len(ys) < 2:
            continue
        for y in range(ys[0] + 1, ys[-1]):
            if sword_alpha.getpixel((x, y)) and not mask.getpixel((x, y)):
                color = "#48333c" if x > x0 else "#3b3243"
                if abs(x - x0) <= 1 or abs(x - x0) + abs(y - y0) == 9:
                    color = "#a37168"
                draw.point((x, y), fill=color)
    image.alpha_composite(patch)
    return image


def restore_sword_hilt(visible, original, grip, guard):
    patch = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(patch)
    grip, guard = tuple(grip), tuple(guard)
    dx, dy = guard[0] - grip[0], guard[1] - grip[1]
    length = hypot(dx, dy)
    pommel = (round(grip[0] - 7 * dx / length), round(grip[1] - 7 * dy / length))
    draw.line([pommel, guard], fill="#150e16", width=6)
    draw.line([pommel, guard], fill="#7e4947", width=4)
    draw.line([(x,y-1) for x,y in (pommel,guard)], fill="#a37168", width=1)
    patch = Image.composite(patch, Image.new("RGBA", visible.size), original.getchannel("A"))
    patch.alpha_composite(visible)
    return patch
