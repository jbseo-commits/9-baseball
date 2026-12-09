"""Paint the isolated shoulder collar, gauntlet, and cloth of the glaze sentry."""
from PIL import Image, ImageChops, ImageDraw


def restore_glaze_sentry(body, rig):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    ink, shadow, dye, leather = "#231c25", "#432d2d", "#564447", "#694d3a"
    x, y = rig["mantle"]
    points = [(x-7,y-6),(x+1,y-8),(x+5,y-4),(x+4,y+3),(x+3,y+7),(x-2,y+10),(x-5,y+6),(x-9,y)]
    draw.polygon(points, fill=ink)
    draw.polygon([(x-6,y-5),(x+1,y-6),(x+3,y-2),(x+1,y+5),(x-2,y+8),(x-5,y+4),(x-7,y)], fill=shadow)
    draw.line([(x-5,y-4),(x-2,y-2),(x+1,y+4)], fill=dye, width=2)
    draw.line([(x-4,y-5),(x+1,y-3),(x+2,y)], fill=leather)
    axle, shoulder = tuple(rig["axle"]), tuple(rig["shoulder"])
    draw.line([shoulder, axle], fill=ink, width=9)
    draw.line([shoulder, axle], fill=dye, width=6)
    u, v = axle
    draw.ellipse((u-4,v-4,u+4,v+4), fill=ink)
    draw.ellipse((u-3,v-3,u+2,v+2), fill=leather)
    draw.point((u-2,v-2), fill="#ba8c5e")
    hand, grip = tuple(rig["hand"]), tuple(rig["grip"])
    draw.line([hand, grip], fill=ink, width=8)
    draw.line([hand, grip], fill="#936a49", width=5)
    draw.line([(hand[0]-1,hand[1]-1),(grip[0]-1,grip[1]-1)], fill="#c2ae96", width=2)
    complete = body.copy()
    mask = ImageChops.multiply(ImageChops.invert(body.getchannel("A")), patch.getchannel("A"))
    complete.paste(patch, mask=mask)
    return complete
