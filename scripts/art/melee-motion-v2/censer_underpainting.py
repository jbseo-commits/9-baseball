"""Complete the arms, tunic, and cloak overlap beneath the crowded censer."""
from PIL import Image, ImageDraw

from torch_underpainting import stitch


def restore_censer_cloak(visible, seam):
    cape = Image.new("RGBA", visible.size)
    stitch(ImageDraw.Draw(cape), seam, 7, "#3f3036", "#645055")
    cape.alpha_composite(visible)
    return cape


def restore_censer_nozzle(visible, shot, socket):
    cavity = Image.new("RGBA", visible.size)
    x, y = socket
    pen = ImageDraw.Draw(cavity)
    pen.rectangle((x, y-3, x+10, y+3), fill="#211a23")
    pen.line((x+1, y+2, x+9, y+2), fill="#3f3036")
    pen.point((x+8, y-2), fill="#584137")
    cavity.putalpha(shot)
    cavity.alpha_composite(visible)
    return cavity


def restore_censer_keeper(visible, rig):
    body = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(body)
    x, y = rig["chest"]
    brush.polygon([(x-19,y-24),(x-11,y-36),(x+3,y-39),(x+14,y-30),(x+23,y-14),
                   (x+23,y+16),(x+16,y+31),(x-3,y+36),(x-12,y+27),(x-18,y+9)], fill="#211a23")
    brush.polygon([(x-16,y-23),(x-8,y-35),(x+3,y-35),(x+12,y-28),(x+20,y-12),
                   (x+20,y+14),(x+13,y+28),(x-2,y+32),(x-9,y+25),(x-15,y+7)], fill="#3f3036")
    stitch(brush, [(x-7,y-28),(x-11,y-13),(x-9,y+3),(x-5,y+20)], 7, "#4b3a3e", "#645055")
    stitch(brush, [(x+4,y-30),(x+7,y-17),(x+6,y+2),(x+9,y+23)], 8, "#4b3a3e", "#746366")
    stitch(brush, [(x+10,y-24),(x+14,y-11),(x+13,y+8),(x+15,y+15)], 5, "#332730", "#645055")
    for leg in rig["legs"]:
        stitch(brush, leg, 14, "#3f3036", "#645055")
        for x,y in leg[1:]:
            brush.line((x-5,y-1,x+3,y+2), fill="#2a2028", width=2)
            brush.line((x-4,y-2,x+2,y), fill="#775954", width=1)
            brush.point((x-5,y-3), fill="#926e59")
    for points in rig["arms"]:
        stitch(brush, points, 11, "#4b3a3e", "#775954")
        u,v = points[-1]
        brush.ellipse((u-4,v-4,u+4,v+4), fill="#211a23")
        brush.line((u-2,v-1,u+2,v-2), fill="#b89679", width=2)
    body.alpha_composite(visible)
    return body
