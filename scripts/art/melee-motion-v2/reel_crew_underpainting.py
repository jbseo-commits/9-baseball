"""Restore the crew harness and holding hand behind the split reel."""
from PIL import Image, ImageChops, ImageDraw


def restore_crew(body, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    ink, leather, stone, wood, bronze, brass = "#231c25", "#432d2d", "#645152", "#554038", "#936a49", "#ba8c5e"
    shoulder = tuple(rig["shoulder"])
    axle = tuple(rig["axle"])
    hand = tuple(rig["hand"])
    grip = tuple(rig["grip"])
    x, y = rig["belt"]
    draw.polygon([(x-8,y-4),(x+7,y-6),(x+11,y+6),(x+9,y+14),(x+4,y+19),(x-5,y+13),(x-9,y+6)], fill=ink)
    draw.polygon([(x-6,y-2),(x+5,y-4),(x+8,y+5),(x+6,y+12),(x+3,y+16),(x-3,y+12),(x-7,y+5)], fill=leather)
    draw.line([(x-5,y+3),(x+6,y+2)], fill=wood, width=3)
    draw.line([(x-5,y+2),(x+6,y+1)], fill=bronze)
    for a, b, width in ((shoulder, axle, 8), (hand, grip, 7)):
        draw.line([a,b], fill=ink, width=width)
        draw.line([a,b], fill=stone if b == grip else wood, width=width - 3)
        draw.line([(a[0]-1,a[1]-1),(b[0]-1,b[1]-1)], fill=bronze, width=1)
    u, v = axle
    draw.ellipse((u-4,v-4,u+4,v+4), fill=ink)
    draw.ellipse((u-3,v-3,u+2,v+2), fill=wood)
    draw.point((u-2,v-2), fill=brass)
    back = ImageChops.invert(body.getchannel("A"))
    result = body.copy()
    result.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), back))
    return result
