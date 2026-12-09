"""Restore the narrow reeve's fixed pulley and the metal underneath its banner."""
from PIL import Image, ImageChops, ImageDraw


def restore_reeve(body, masks, rig):
    plate = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(plate)
    x, y = rig["hook"]
    u, v = rig["base"]
    a, b = rig["bell"]
    c, d = rig["brace"]
    for points in ([(u,v),(x+3,y+2),(x,y)], [(c,d),(a-8,b+10),(a,b)]):
        draw.line(points, fill="#231c25", width=12, joint="curve")
        draw.line(points, fill="#554038", width=8, joint="curve")
        draw.line([(j-1,k-1) for j,k in points], fill="#936a49", width=2, joint="curve")
    for u, v in ((x,y),(a,b)):
        draw.ellipse((u-4,v-4,u+4,v+4), fill="#231c25")
        draw.ellipse((u-3,v-3,u+2,v+2), fill="#79583e")
        draw.point((u-2,v-2), fill="#ba8c5e")
    coverage = ImageChops.lighter(masks["weapon"], masks["bell"])
    body.paste(plate, mask=ImageChops.multiply(coverage, plate.getchannel("A")))
    strip = Image.new("RGBA", body.size)
    rib = ImageDraw.Draw(strip)
    rib.line([(c-6,d-14),(c-4,d+7),(c-4,d+27)], fill="#231c25", width=9)
    rib.line([(c-7,d-13),(c-5,d+9),(c-5,d+26)], fill="#554038", width=5)
    rib.line([(c-8,d-10),(c-6,d+8),(c-6,d+22)], fill="#936a49", width=1)
    body.paste(strip, mask=ImageChops.multiply(masks["banner"], strip.getchannel("A")))
    return body
