"""Complete the seal's long shaft and coat under the stamp keeper's split layers."""
from PIL import Image, ImageChops, ImageDraw


def restore_stem(visible, original, rig):
    fill = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(fill)
    points = [tuple(point) for point in rig["shaft"]]
    draw.line(points, fill="#211a23", width=6, joint="curve")
    draw.line(points, fill="#584137", width=4, joint="curve")
    draw.line([(x-1,y) for x,y in points], fill="#926e59")
    image = Image.composite(fill, Image.new("RGBA", visible.size), original.getchannel("A"))
    image.alpha_composite(visible)
    return image


def restore_stamp_keeper(body, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    ink, deep, coat, light = "#211a23", "#552e33", "#66363a", "#775954"
    x, y = rig["belt"]
    draw.polygon([(x-12,y-10),(x+4,y-14),(x+11,y-5),(x+17,y+3),(x+18,y+12),(x+17,y+22),
                  (x+7,y+23),(x,y+20),(x-11,y+22),(x-16,y+16),(x-16,y+5)], fill=ink)
    draw.polygon([(x-10,y-8),(x+4,y-11),(x+9,y-3),(x+15,y+4),(x+16,y+12),(x+15,y+19),
                  (x+7,y+21),(x,y+17),(x-11,y+19),(x-14,y+16),(x-14,y+5)], fill=deep)
    draw.polygon([(x-11,y),(x-5,y-6),(x+1,y-3),(x+2,y+7),(x-1,y+17),(x-9,y+18),(x-13,y+14)], fill=coat)
    draw.polygon([(x+5,y-6),(x+9,y-3),(x+13,y+4),(x+14,y+14),(x+12,y+18),(x+6,y+18),(x+5,y+8)], fill=coat)
    draw.line([(x-11,y-2),(x-7,y-5),(x-4,y-3),(x-4,y+4)], fill=light)
    draw.line([(x+4,y+2),(x+7,y+8),(x+9,y+14)], fill=light)
    draw.line([(x-12,y-7),(x+9,y-9)], fill="#584137", width=4)
    draw.line([(x-11,y-7),(x+7,y-9)], fill="#926e59")
    draw.line([(x-19,y-2),(x-12,y-3),(x-7,y-3)], fill=ink, width=4, joint="curve")
    draw.line([(x-19,y-2),(x-12,y-3),(x-7,y-3)], fill=deep, width=2, joint="curve")
    shoulder, wrist, grip = (tuple(rig[key]) for key in ("shoulder", "wrist", "grip"))
    draw.line([shoulder,wrist,grip], fill=ink, width=9, joint="curve")
    draw.line([shoulder,wrist,grip], fill=deep, width=6, joint="curve")
    u, v = grip
    draw.ellipse((u-3,v-3,u+3,v+3), fill="#584137")
    draw.line([(u-2,v-1),(u+1,v-2)], fill="#b89679", width=2)
    out = body.copy()
    cover = ImageChops.multiply(ImageChops.invert(body.getchannel("A")), patch.getchannel("A"))
    out.paste(patch, mask=cover)
    return out
