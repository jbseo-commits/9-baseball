"""Restore pressure couplings beneath the two removable catcher arms."""
from PIL import Image, ImageChops, ImageDraw


def restore_catcher_mount(body, masks, rig):
    paint = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(paint)
    x, y = rig["hull"]
    for socket in ("upper", "lower"):
        a, b = rig[socket]
        points = [(x, y), (a+5, b-2), (a, b)]
        draw.line(points, fill="#231c25", width=13, joint="curve")
        draw.line(points, fill="#554038", width=9, joint="curve")
        draw.line([(u-1, v-1) for u, v in points], fill="#936a49", width=3, joint="curve")
        draw.ellipse((a-5, b-5, a+5, b+5), fill="#231c25")
        draw.ellipse((a-4, b-4, a+3, b+3), fill="#79583e")
        draw.ellipse((a-3, b-3, a+1, b+1), fill="#a67c52")
        draw.point((a-2, b-2), fill="#d9c5a6")
    draw.line([(x-4,y-1),(x-7,y+6),(x-8,y+12)], fill="#486e65", width=3)
    if "front" in rig:
        points = [tuple(point) for point in rig["front"]]
        draw.line(points, fill="#231c25", width=13, joint="curve")
        draw.line(points, fill="#57574a", width=9, joint="curve")
        draw.line([(u-2,v-2) for u,v in points], fill="#936a49", width=3, joint="curve")
        u, v = points[-1]
        draw.line([(u-4,v+2),(u+4,v+1)], fill="#554038", width=4)
    visible = ImageChops.lighter(masks["weapon"], masks["catcher"])
    body.paste(paint, mask=ImageChops.multiply(visible, paint.getchannel("A")))
    return body
