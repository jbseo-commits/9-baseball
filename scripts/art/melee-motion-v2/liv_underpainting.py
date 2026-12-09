"""Restore belt and undercoat pixels masked by Liv's front sash."""
from PIL import Image, ImageChops, ImageDraw


def restore_costume(body, hem_alpha, anchor):
    x0, y0, tilt = anchor
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)

    def shade(color, points):
        draw.polygon([(x0 + x, y0 + y + round(x * tilt / 12)) for x, y in points], fill=color)

    shade("#201015", [(-15,-7),(-7,-10),(5,-10),(15,-6),(17,2),(12,9),(6,12),(2,11),
                      (-3,16),(-12,18),(-16,13),(-15,6)])
    shade("#422b30", [(-14,-6),(-6,-8),(5,-8),(14,-5),(15,2),(11,8),(5,10),(1,9),(-4,14),
                      (-12,16),(-15,12),(-14,6)])
    shade("#584040", [(-13,1),(-6,0),(1,3),(-2,8),(-5,12),(-11,15),(-14,12),(-13,7)])
    shade("#85695d", [(-13,2),(-7,1),(-4,3),(-6,7),(-9,9),(-11,13),(-13,13),(-12,6)])
    shade("#98786d", [(-12,3),(-8,2),(-6,3),(-10,6),(-12,9)])
    shade("#523540", [(2,2),(11,0),(14,2),(12,6),(8,8),(5,7),(2,8)])
    shade("#6b4b51", [(5,3),(10,2),(12,4),(10,6),(7,6),(6,5)])
    shade("#201015", [(-15,-4),(-6,-4),(1,-5),(14,-6),(15,-3),(13,0),(6,1),(-6,2),(-14,4)])
    shade("#584040", [(-14,-3),(-6,-3),(2,-4),(13,-5),(13,-3),(9,-1),(2,0),(-6,1),(-13,2)])
    shade("#98875b", [(-12,-2),(-7,-2),(-7,-1),(-13,0)])
    shade("#a59d61", [(-12,-2),(-9,-2),(-9,-1),(-12,-1)])
    body.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), hem_alpha))
    return body


def restore_forearm(body, shaft_alpha, guide):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    wrist, elbow = map(tuple, guide)
    draw.line([wrist, elbow], fill="#201015", width=6)
    draw.line([wrist, elbow], fill="#584040", width=4)
    draw.line([(x, y - 1) for x, y in (wrist, elbow)], fill="#85695d", width=2)
    body.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), shaft_alpha))
    return body


def restore_braced_coat(body, shaft_alpha):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    draw.polygon([(81,88),(90,88),(89,96),(91,102),(96,114),(94,129),(88,127),(86,121),
                  (81,125),(80,115),(82,104),(81,99)],fill="#201015")
    draw.polygon([(82,89),(89,89),(88,96),(90,102),(95,114),(93,126),(89,126),(87,120),
                  (82,122),(81,116),(83,104),(82,98)],fill="#523540")
    draw.polygon([(83,90),(87,90),(87,98),(89,101),(91,107),(89,110),(86,108),(85,103),
                  (82,99)],fill="#584040")
    draw.polygon([(84,101),(87,101),(90,104),(91,108),(88,108),(85,105)],fill="#85695d")
    draw.polygon([(86,110),(91,113),(92,118),(92,123),(89,124),(88,120),(86,116)],fill="#6b4b51")
    draw.polygon([(88,115),(91,116),(91,119),(90,120),(89,118)],fill="#755253")
    draw.polygon([(83,110),(85,109),(85,117),(82,121),(81,116)],fill="#422b30")
    body.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), shaft_alpha))
    return body
