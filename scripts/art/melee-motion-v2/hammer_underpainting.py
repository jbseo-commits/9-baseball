"""Paint the smith's gloved hands and vest where they continue under the detached gear."""
from PIL import Image, ImageChops, ImageDraw


def restore_smith(body, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    ink, hide, coat, hem, brass = "#231c25", "#432d2d", "#47383b", "#645152", "#936a49"
    x, y = rig["waist"]
    draw.polygon([(x-7,y-9),(x+5,y-8),(x+9,y+4),(x+7,y+14),(x+6,y+25),
                  (x+1,y+28),(x-5,y+24),(x-9,y+18),(x-8,y+8)], fill=ink)
    draw.polygon([(x-5,y-7),(x+4,y-6),(x+7,y+4),(x+5,y+15),(x+4,y+23),
                  (x+1,y+25),(x-4,y+22),(x-7,y+17),(x-6,y+7)], fill=hide)
    for pts in [[(x-5,y),(x-2,y+7),(x-5,y+16)],[(x+2,y+3),(x+3,y+10),(x+1,y+20)]]:
        draw.line(pts, fill=coat, width=3)
        draw.line([(u-1,v-1) for u,v in pts], fill=hem, width=1)
    ax, ay = rig["shoulder"]
    for gx, gy in (rig["grip"], rig["support"]):
        draw.line([(ax,ay),(gx,gy)], fill=ink, width=7)
        draw.line([(ax,ay),(gx,gy)], fill=coat, width=5)
        draw.ellipse((gx-3,gy-3,gx+3,gy+3), fill=hide)
        draw.line([(gx-2,gy-1),(gx+1,gy-2)], fill=brass, width=2)
    complete = body.copy()
    covered = ImageChops.multiply(ImageChops.invert(body.getchannel("A")), patch.getchannel("A"))
    complete.paste(patch, mask=covered)
    return complete
