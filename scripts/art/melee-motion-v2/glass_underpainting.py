"""Recover the prism dovetail and the independently pivoted reflector."""
from PIL import Image, ImageChops, ImageDraw


def bar(draw, points, width):
    draw.line(points, fill="#231c25", width=width, joint="curve")
    draw.line(points, fill="#554038", width=width-2, joint="curve")
    draw.line([(x-1,y-1) for x,y in points], fill="#936a49", width=2, joint="curve")


def restore_dovetail(visible, original, rig):
    behind = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(behind)
    bar(draw, [tuple(point) for point in rig["rail"]], 6)
    behind = Image.composite(behind, Image.new("RGBA", visible.size), original.getchannel("A"))
    behind.alpha_composite(visible)
    return behind


def restore_optics_mount(body, regions, rig):
    brackets = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(brackets)
    gx, gy = rig["grip"]
    sx, sy = rig["body"]
    fx, fy = rig["reflector"]
    bar(draw, [(sx,sy),(gx+4,gy+2),(gx,gy)], 11)
    draw.ellipse((gx-4,gy-4,gx+4,gy+4), fill="#231c25")
    draw.ellipse((gx-3,gy-3,gx+3,gy+3), fill="#554038")
    draw.line([(gx-2,gy-2),(gx+1,gy-2)], fill="#ba8c5e", width=2)
    bar(draw, [tuple(rig["seat"]),(fx,fy)], 12)
    draw.ellipse((fx-3,fy-3,fx+3,fy+3), fill="#554038")
    draw.line([(fx-2,fy-2),(fx+1,fy-2)], fill="#ba8c5e", width=2)
    cover = ImageChops.lighter(regions["weapon"], regions["reflector"])
    body.paste(brackets, mask=ImageChops.multiply(cover, brackets.getchannel("A")))
    return body
