"""Paint the bow's covered spine and bark where the weapons overlap the fingers."""
from PIL import Image, ImageChops, ImageDraw


def fiber(draw, points, width):
    draw.line(points, fill="#231c25", width=width, joint="curve")
    draw.line(points, fill="#694d3a", width=width-2, joint="curve")
    draw.line([(x-1,y-1) for x,y in points], fill="#936a49", width=2, joint="curve")


def restore_bow_core(visible, original, geometry):
    branch = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(branch)
    fiber(pen, [tuple(point) for point in geometry["bow"]], 6)
    branch = Image.composite(branch, Image.new("RGBA", visible.size), original.getchannel("A"))
    if "string_support" in geometry:
        ImageDraw.Draw(branch).line([tuple(point) for point in geometry["string_support"]], fill="#231c25", width=1)
    branch.alpha_composite(visible)
    return branch


def restore_root_hand(body, mask, geometry):
    bark = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(bark)
    x, y = geometry["grip"]
    u, v = geometry["arm"]
    arm = [(u,v),(x+4,y-2),(x,y)]
    fiber(draw, arm, 12)
    for offset in (-3,0,3):
        draw.line([(x-4,y+offset),(x+1,y+offset-1),(x+6,y+offset-1)], fill="#554038", width=3)
        draw.line([(x-3,y+offset-1),(x+2,y+offset-2)], fill="#ba8c5e", width=1)
    if geometry["planted"]:
        a, b = geometry["bark"]
        draw.polygon([(a-16,b+9),(a-8,b-5),(a+3,b-12),(a+14,b-7),(a+21,b+5),
                      (a+16,b+17),(a+23,b+30),(a+20,b+37),(a-8,b+35),(a-17,b+28)], fill="#231c25")
        fiber(draw, [(a+2,b-10),(a-4,b+4),(a-6,b+19),(a-12,b+33)], 13)
        fiber(draw, [(a+12,b-4),(a+8,b+10),(a+8,b+22),(a+16,b+32)], 12)
        draw.line([(a-5,b+6),(a-10,b+19),(a-13,b+26)], fill="#a67c52", width=2)
        draw.line([(a+11,b+5),(a+12,b+20),(a+20,b+30)], fill="#79583e", width=2)
    body.paste(bark, mask=ImageChops.multiply(mask, bark.getchannel("A")))
    return body


def restore_root_back(body, mask, geometry):
    branch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(branch)
    x, y = geometry["back"]
    fiber(draw, [(x-5,y-10),(x-2,y-3),(x+1,y+5),(x+3,y+10)], 7)
    fiber(draw, [(x-7,y-1),(x-4,y+5),(x-3,y+9)], 4)
    for point in geometry.get("trim_back", ()):
        draw.point(tuple(point), fill=(0,0,0,0))
    result = body.copy()
    result.paste(branch, mask=ImageChops.multiply(mask, branch.getchannel("A")))
    return result
