"""Reconstruct the wick beneath the hand and the robe beneath the lantern rack."""
from PIL import Image, ImageChops, ImageDraw


def restore_wick(visible, original, geometry):
    wick = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(wick)
    points = [tuple(point) for point in geometry["wick"]]
    draw.line(points, fill="#211a23", width=4, joint="curve")
    draw.line(points, fill="#584137", width=2, joint="curve")
    draw.line([(x,y-1) for x,y in points], fill="#926e59", width=1, joint="curve")
    wick = Image.composite(wick, Image.new("RGBA", visible.size), original.getchannel("A"))
    wick.alpha_composite(visible)
    return wick


def restore_rack_harness(body, regions, geometry):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    sx, sy = geometry["shoulder"]
    rx, ry = geometry["rack"]
    u, v = geometry["wick"][2]
    draw.polygon([(sx-17,sy-4),(sx-7,sy-14),(sx+8,sy-12),(sx+18,sy-4),(sx+17,sy+11),
                  (sx+6,sy+20),(sx-9,sy+17),(sx-18,sy+9)], fill="#211a23")
    draw.polygon([(sx-15,sy-4),(sx-6,sy-12),(sx+7,sy-10),(sx+16,sy-3),(sx+15,sy+10),
                  (sx+5,sy+18),(sx-8,sy+15),(sx-16,sy+8)], fill="#3f3036")
    draw.line([(sx-13,sy-2),(sx-6,sy-10),(sx+6,sy-7),(sx+12,sy+1)], fill="#645055", width=3)
    draw.line([(sx,sy-2),(sx+6,sy+3),(sx+9,sy+11)], fill="#4b3a3e", width=4)
    draw.line([(sx+3,sy),(rx,ry)], fill="#211a23", width=7)
    draw.line([(sx+3,sy-1),(rx,ry-1)], fill="#584137", width=4)
    draw.ellipse((rx-3,ry-3,rx+3,ry+3), fill="#926e59")
    draw.line([(sx-8,sy+11),(u+4,v-1),(u,v)], fill="#4b3a3e", width=9)
    draw.line([(sx-7,sy+9),(u+4,v-3),(u-1,v-2)], fill="#645055", width=2)
    draw.ellipse((u-3,v-3,u+3,v+3), fill="#775954")
    draw.point((u-1,v-1), fill="#b89679")
    mask = ImageChops.lighter(regions["wick"], regions["weapon"])
    body.paste(patch, mask=ImageChops.multiply(mask, patch.getchannel("A")))
    return body
