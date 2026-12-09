"""Paint the surveyor's vest, articulated wrist, and lining under the slate."""
from PIL import Image, ImageChops, ImageDraw


def restore_slate(visible, original, grip):
    fill = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(fill)
    x, y = grip
    draw.polygon([(x-7,y-6),(x+5,y-7),(x+7,y-1),(x+3,y+7),(x-4,y+7),(x-7,y+3)], fill="#211a23")
    draw.polygon([(x-5,y-5),(x+4,y-5),(x+5,y-1),(x+2,y+5),(x-3,y+5),(x-5,y+2)], fill="#41353a")
    draw.line([(x-4,y-4),(x+3,y-4)], fill="#554448")
    fill = Image.composite(fill, Image.new("RGBA", visible.size), original.getchannel("A"))
    fill.alpha_composite(visible)
    return fill


def restore_surveyor(body, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    ink, hide, cloth, mid, warm = "#211a23", "#49352f", "#4b3a3e", "#645055", "#926e59"
    x, y = rig["hip"]
    draw.polygon([(x-16,y+4),(x-17,y-12),(x-12,y-25),(x+1,y-30),(x+16,y-23),
                  (x+19,y-11),(x+17,y+6),(x+8,y+18),(x-8,y+19)], fill=ink)
    draw.polygon([(x-14,y+2),(x-14,y-11),(x-10,y-23),(x+2,y-28),(x+14,y-22),
                  (x+16,y-10),(x+14,y+4),(x+6,y+16),(x-7,y+17)], fill=hide)
    for trace in [[(x-11,y-20),(x-4,y-15),(x-5,y-7)],[(x+4,y-20),(x+3,y-10),(x+1,y-5)],
                  [(x-8,y),(x-7,y+10),(x-4,y+14)],[(x+3,y+1),(x+6,y+10),(x+3,y+16)]]:
        draw.line(trace, fill=cloth, width=5, joint="curve")
        draw.line([(a-1,b-1) for a,b in trace], fill=mid, width=1)
    draw.line([(x-13,y-6),(x+12,y-7)], fill=ink, width=4)
    draw.line([(x-12,y-7),(x+11,y-8)], fill=warm)
    shoulder=tuple(rig["shoulder"])
    for grip in (rig["board"],rig["mark"]):
        u,v=grip
        draw.line([shoulder,(u,v)], fill=ink, width=7)
        draw.line([shoulder,(u,v)], fill=cloth, width=5)
        draw.ellipse((u-3,v-3,u+3,v+3), fill=hide)
        draw.line([(u-2,v-1),(u+1,v-2)], fill=warm, width=2)
    out = body.copy()
    covered = ImageChops.multiply(patch.getchannel("A"), ImageChops.invert(body.getchannel("A")))
    out.paste(patch, mask=covered)
    return out
