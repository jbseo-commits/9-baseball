"""Complete the open folio and the narrow vest beneath its small belt lights."""
from PIL import Image, ImageChops, ImageDraw


def restore_folio(visible, original, grip):
    fill = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(fill)
    x, y = grip
    draw.polygon([(x-7,y-5),(x+1,y-7),(x+4,y-2),(x+3,y+4),(x-4,y+5),(x-7,y+2)], fill="#211a23")
    draw.polygon([(x-5,y-3),(x+1,y-5),(x+2,y-1),(x+1,y+3),(x-4,y+3),(x-5,y+1)], fill="#584137")
    draw.line([(x-4,y-3),(x+1,y-4)], fill="#b19f98")
    image = Image.composite(fill, Image.new("RGBA", visible.size), original.getchannel("A"))
    image.alpha_composite(visible)
    return image


def restore_reader(body, rig):
    cover = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(cover)
    ink, dark, cloth, wool, edge = "#211a23", "#3f3036", "#4b3a3e", "#645055", "#926e59"
    x, y = rig["hip"]
    draw.polygon([(x-8,y-12),(x+7,y-12),(x+11,y-5),(x+9,y+8),(x+11,y+17),
                  (x+15,y+26),(x+9,y+33),(x+1,y+35),(x-4,y+31),(x-8,y+23),(x-8,y+11),
                  (x-10,y+4)], fill=ink)
    draw.polygon([(x-6,y-9),(x+5,y-10),(x+8,y-4),(x+7,y+8),(x+9,y+17),(x+12,y+25),
                  (x+7,y+30),(x+1,y+32),(x-5,y+24),(x-6,y+12),(x-8,y+3)], fill=dark)
    draw.line([(x-6,y-1),(x+6,y-2)], fill=edge, width=2)
    for trace in [[(x-2,y+3),(x-3,y+12),(x-3,y+22)],[(x+3,y+5),(x+4,y+16),(x+8,y+24)]]:
        draw.line(trace, fill=cloth, width=4)
        draw.line([(a-1,b-1) for a,b in trace], fill=wool, width=1)
    u, v = rig["hand"]
    draw.line([tuple(rig["elbow"]),(u,v)], fill=ink, width=8)
    draw.line([tuple(rig["elbow"]),(u,v)], fill=cloth, width=5)
    draw.ellipse((u-3,v-3,u+3,v+3), fill=dark)
    draw.line([(u-2,v-2),(u+1,v-2)], fill="#b19f98", width=2)
    a, b = rig["cord"]
    draw.line([(a-5,b-4),(a,b)], fill=cloth, width=5)
    complete = body.copy()
    coverage = ImageChops.multiply(cover.getchannel("A"), ImageChops.invert(body.getchannel("A")))
    complete.paste(cover, mask=coverage)
    return complete
