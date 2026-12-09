"""Recover kiln ceramic below the shutter hinge or rolling tray."""
from PIL import Image, ImageChops, ImageDraw


def restore_chamber(body, cover, rig):
    repair = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(repair)
    x, y = rig["mount"]
    u, v = rig["back"]
    if rig["type"] == "door":
        if "shell" in rig:
            shell = [tuple(point) for point in rig["shell"]]
            draw.polygon(shell, fill="#694d3a")
            draw.line(shell[:5], fill="#936a49", width=2, joint="curve")
        draw.polygon([(x-11,y-9),(x-3,y-14),(x+12,y-12),(u+5,v-5),(u+6,v+7),
                      (x+6,y+11),(x-8,y+11),(x-14,y+4)], fill="#231c25")
        draw.polygon([(x-9,y-8),(x-2,y-12),(x+9,y-10),(u+3,v-4),(u+4,v+5),
                      (x+5,y+9),(x-7,y+9),(x-12,y+4)], fill="#432d2d")
        draw.line([(x-9,y-7),(x-1,y-12),(x+8,y-10)], fill="#936a49", width=2)
        draw.line([(x-9,y+7),(x+10,y+6),(u+1,v+4)], fill="#694d3a", width=3)
    else:
        draw.polygon([(x-21,y-6),(x-9,y-9),(u+6,v-5),(u+10,v+2),(x+10,y+3),
                      (x-4,y+3),(x-20,y+1)], fill="#231c25")
        draw.polygon([(x-19,y-6),(x-9,y-8),(u+4,v-4),(u+7,v+1),(x+9,y+2),
                      (x-8,y+1),(x-18,y)], fill="#694d3a")
        draw.line([(x-16,y-5),(x+4,y-7),(u+4,v-4)], fill="#936a49", width=2)
        draw.line([(x-16,y-1),(x+3,y-1),(u+5,v)], fill="#432d2d", width=2)
    body.paste(repair, mask=ImageChops.multiply(cover, repair.getchannel("A")))
    return body
