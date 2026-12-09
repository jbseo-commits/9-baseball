"""Continue the snail's soft saddle and rolling-channel mount behind the shell."""
from PIL import Image, ImageChops, ImageDraw


def restore_snail(body, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    ink, dull, ochre, gold = "#231c25", "#613831", "#895342", "#ba8c5e"
    x, y = rig["saddle"]
    draw.polygon([(x-22,y+7),(x-18,y-3),(x-9,y-12),(x+5,y-16),(x+19,y-15),
                  (x+31,y-8),(x+41,y+3),(x+41,y+11),(x+28,y+20),(x-16,y+19)], fill=ink)
    draw.polygon([(x-19,y+7),(x-15,y-1),(x-8,y-10),(x+6,y-13),(x+18,y-12),
                  (x+28,y-7),(x+39,y+4),(x+38,y+10),(x+27,y+18),(x-15,y+17)], fill=dull)
    draw.polygon([(x-18,y+8),(x-13,y-1),(x-5,y-7),(x+7,y-8),(x+20,y-3),
                  (x+35,y+4),(x+32,y+11),(x+19,y+12),(x+5,y+9),(x-13,y+13)], fill=ochre)
    draw.line([(x-15,y+3),(x-6,y-4),(x+3,y-7),(x+14,y-5)], fill=gold, width=2)
    for joint in ("shell", "gate", "tail"):
        u, v = rig[joint]
        a = (x+14,y+5)
        draw.line([a,(u,v)], fill=ink, width=11)
        draw.line([a,(u,v)], fill=dull, width=8)
        draw.ellipse((u-4,v-3,u+4,v+3), fill=ochre)
        draw.line([(u-3,v-1),(u+1,v-2)], fill="#a67c52")
    complete = body.copy()
    covered = ImageChops.multiply(ImageChops.invert(body.getchannel("A")), patch.getchannel("A"))
    complete.paste(patch, mask=covered)
    return complete
