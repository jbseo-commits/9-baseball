"""Restore the hinge inside the two rail beams and the chassis beneath it."""
from PIL import Image, ImageChops, ImageDraw


def brace(draw, points, width):
    draw.line(points, fill="#211a23", width=width, joint="curve")
    draw.line(points, fill="#584137", width=width-2, joint="curve")
    draw.line([(x-1,y-1) for x,y in points], fill="#926e59", width=2, joint="curve")


def restore_rail_bridge(visible, original, rig):
    rail = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(rail)
    brace(draw, [tuple(point) for point in rig["bridge"]], 6)
    rail = Image.composite(rail, Image.new("RGBA", visible.size), original.getchannel("A"))
    rail.alpha_composite(visible)
    return rail


def restore_rail_frame(body, cover, rig):
    shell = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(shell)
    x, y = rig["axle"]
    foundation = tuple(rig["frame"])
    for u, v in rig["supports"]:
        brace(draw, [foundation,(u,v),(x,y)], 12)
        draw.ellipse((u-3,v-3,u+3,v+3), fill="#6b4d40")
        draw.line([(u-2,v-2),(u+1,v-2)], fill="#b89679", width=2)
    draw.ellipse((x-4,y-4,x+4,y+4), fill="#211a23")
    draw.ellipse((x-3,y-3,x+2,y+2), fill="#7c5a49")
    draw.point((x-2,y-2), fill="#b89679")
    body.paste(shell, mask=ImageChops.multiply(cover, shell.getchannel("A")))
    return body
