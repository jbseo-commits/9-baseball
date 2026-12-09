"""Recover the Kite captain's harness beneath the launcher and waist streamers."""
from PIL import Image, ImageChops, ImageDraw


def restore_harness(body, streamers, weapon, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    x, y = rig["waist"]

    def facet(color, points):
        draw.polygon([(x+u,y+v) for u,v in points],fill=color)

    facet("#231c25",[(-12,-9),(-5,-12),(7,-11),(13,-7),(17,4),(13,17),(7,21),
                     (2,17),(-3,18),(-12,14),(-15,4)])
    facet("#432d2d",[(-11,-7),(-4,-10),(6,-9),(12,-5),(15,4),(11,15),(7,18),
                     (1,16),(-3,16),(-10,13),(-13,4)])
    facet("#47383b",[(-12,3),(-7,1),(-1,3),(2,8),(-2,12),(-9,13),(-11,9)])
    facet("#615969",[(-10,3),(-7,2),(-3,4),(-5,7),(-9,7)])
    facet("#47383b",[(3,0),(9,-1),(13,3),(12,10),(8,14),(6,11),(4,8)])
    facet("#615969",[(7,1),(10,1),(12,4),(10,7),(8,5)])
    facet("#231c25",[(-12,-4),(-5,-5),(4,-6),(13,-7),(14,-4),(10,0),(3,1),(-8,2),(-12,0)])
    facet("#79583e",[(-11,-3),(-5,-4),(4,-5),(12,-6),(12,-4),(9,-2),(3,0),(-8,1),(-11,0)])
    facet("#ba8c5e",[(-9,-3),(-5,-3),(-5,-1),(-9,0)])

    ax,ay=rig["shoulder"]
    hx,hy=rig["grip"]
    draw.line([(ax,ay),(hx+4,hy),(hx,hy)],fill="#231c25",width=9)
    draw.line([(ax-1,ay-1),(hx+3,hy-1),(hx,hy-1)],fill="#47383b",width=6)
    draw.line([(ax-2,ay-2),(hx+2,hy-2),(hx-1,hy-2)],fill="#756160",width=2)
    draw.ellipse((hx-3,hy-3,hx+3,hy+2),fill="#694d3a")
    draw.line([(hx-2,hy-2),(hx+1,hy-1)],fill="#ba8c5e")
    mask = ImageChops.lighter(streamers, weapon)
    body.paste(patch,mask=ImageChops.multiply(patch.getchannel("A"),mask))
    return body


def restore_launcher(visible, original, rig):
    patch = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(patch)
    points = [tuple(rig[key]) for key in ("grip", "seat", "tip")]
    draw.line(points,fill="#231c25",width=5,joint="curve")
    draw.line(points,fill="#694d3a",width=3,joint="curve")
    draw.line([(x,y-1) for x,y in points],fill="#936a49",width=1,joint="curve")
    patch = Image.composite(patch,Image.new("RGBA",visible.size),original.getchannel("A"))
    patch.alpha_composite(visible)
    return patch


def restore_sail_stays(body, supports, hub):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    for ribs in supports.values():
        for rib in ribs:
            points = [tuple(hub), *(tuple(point) for point in rib)]
            draw.line(points, fill="#231c25", width=3, joint="curve")
            draw.line(points, fill="#694d3a", width=1, joint="curve")
            for x, y in points[:-1]:
                draw.point((x - 1, y - 1), fill="#936a49")
    image = body.copy()
    behind = ImageChops.invert(body.getchannel("A"))
    image.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), behind))
    return image
