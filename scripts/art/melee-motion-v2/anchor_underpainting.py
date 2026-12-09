"""Restore the anchor loader's vest under the belt gear and his hand behind the stock."""
from PIL import Image, ImageChops, ImageDraw


def restore_anchor_loader(body, rig):
    repair = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(repair)
    ink, shade, cloth, light = "#231c25", "#373932", "#57574a", "#686756"
    x, y = rig["belt"]
    draw.polygon([(x-10,y-8),(x+4,y-10),(x+10,y-3),(x+10,y+6),(x+8,y+13),
                  (x+3,y+16),(x-3,y+12),(x-7,y+8),(x-10,y+3)], fill=ink)
    draw.polygon([(x-8,y-6),(x+3,y-8),(x+8,y-2),(x+8,y+6),(x+6,y+12),
                  (x+2,y+13),(x-6,y+7),(x-8,y+2)], fill=shade)
    draw.polygon([(x-6,y-5),(x+5,y-4),(x+7,y),(x+3,y+3),(x-4,y+2)], fill=cloth)
    draw.line([(x-5,y-4),(x-1,y-3),(x+4,y-2)], fill=light)
    draw.line([(x-5,y+5),(x-1,y+7),(x+4,y+8)], fill="#45463a", width=2)
    draw.line([(x+2,y-6),(x+4,y-9),(x+7,y-7),(x+6,y-2)], fill="#79583e", width=2)
    a, b = tuple(rig["hand"]), tuple(rig["grip"])
    draw.line([a,b], fill=ink, width=8)
    draw.line([a,b], fill="#936a49", width=5)
    draw.line([(a[0]-1,a[1]-1),(b[0]-1,b[1]-1)], fill="#c2ae96", width=2)
    out = body.copy()
    mask = ImageChops.multiply(repair.getchannel("A"), ImageChops.invert(body.getchannel("A")))
    out.paste(repair, mask=mask)
    return out
