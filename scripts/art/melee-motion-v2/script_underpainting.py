"""Restore the robe, sleeve and folding tablet hinges at the authored contact keys."""
from PIL import Image, ImageChops, ImageDraw


def restore_tablet_hinge(visible, original, rig):
    link = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(link)
    x, y = rig["mount"]
    length = 10 if rig["low"] else 12
    points = [(x-length,y+4),(x,y),(x-5,y-7)]
    draw.line(points, fill="#211a23", width=5, joint="curve")
    draw.line(points, fill="#584137", width=3, joint="curve")
    draw.point((x-1,y-1), fill="#926e59")
    link = Image.composite(link, Image.new("RGBA", visible.size), original.getchannel("A"))
    link.alpha_composite(visible)
    return link


def restore_scribe(body, covered, rig):
    opening = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(opening)
    x, y = rig["mount"]
    cx, cy = rig["hip"]
    u, v = rig["sleeve"]
    sx, sy = rig["spine"]
    if rig["low"]:
        draw.polygon([(cx-37,cy-9),(cx-15,cy-22),(cx+13,cy-19),(cx+27,cy-5),
                      (cx+23,cy+14),(cx+6,cy+16),(cx-14,cy+12),(cx-37,cy+11)], fill="#211a23")
        draw.polygon([(cx-34,cy-10),(cx-13,cy-20),(cx+11,cy-17),(cx+24,cy-4),
                      (cx+21,cy+12),(cx+7,cy+13),(cx-14,cy+10),(cx-34,cy+9)], fill="#3f3036")
        draw.polygon([(cx-33,cy+3),(cx-25,cy-10),(cx-15,cy-12),(cx-6,cy-5),
                      (cx-4,cy+8),(cx-12,cy+10),(cx-25,cy+8)], fill="#4b3a3e")
        draw.line([(cx-30,cy+2),(cx-23,cy-9),(cx-16,cy-10)], fill="#645055", width=2)
        draw.line([(cx-9,cy+9),(cx+4,cy+3),(cx+14,cy+6)], fill="#554448", width=3)
        draw.polygon([(cx-4,cy-14),(cx+4,cy-14),(cx+9,cy+7),(cx+6,cy+11),
                      (cx,cy+5)], fill="#4b3a3e")
        draw.line([(cx-2,cy-10),(cx+4,cy+6)], fill="#645055", width=2)
    else:
        draw.polygon([(cx-23,cy-9),(cx-17,cy-19),(cx+2,cy-23),(cx+15,cy-12),
                      (cx+11,cy+13),(cx-14,cy+14),(cx-21,cy+7)], fill="#211a23")
        draw.polygon([(cx-21,cy-8),(cx-15,cy-17),(cx+1,cy-21),(cx+12,cy-11),
                      (cx+9,cy+11),(cx-13,cy+12),(cx-19,cy+6)], fill="#49352f")
        draw.line([(cx-19,cy-7),(cx-13,cy-16),(cx+4,cy-18)], fill="#6b4d40", width=3)
        draw.line([(cx-18,cy+2),(cx-9,cy-1),(cx+7,cy-3)], fill="#3f3036", width=3)
    draw.line([(sx,sy),(u,v),(x,y)], fill="#211a23", width=12, joint="curve")
    draw.line([(sx,sy-1),(u,v-1),(x,y)], fill="#4b3a3e", width=9, joint="curve")
    draw.line([(sx-1,sy-4),(u-1,v-4),(x,y-3)], fill="#645055", width=3, joint="curve")
    draw.ellipse((x-3,y-3,x+3,y+3), fill="#6b4d40")
    draw.line([(x-2,y-2),(x+1,y-2)], fill="#926e59", width=2)
    body.paste(opening, mask=ImageChops.multiply(covered, opening.getchannel("A")))
    return body


def restore_robe_edge(body, hem, rig):
    repair = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(repair)
    x, y = rig["hem_seat"]
    draw.polygon([(x-10,y-12),(x-4,y-18),(x+1,y-14),(x+3,y-4),(x+5,y+6),
                  (x+10,y+14),(x+6,y+17),(x-5,y+17),(x-11,y+11)], fill="#211a23")
    draw.polygon([(x-9,y-10),(x-4,y-15),(x,y-12),(x+1,y-4),(x+3,y+6),
                  (x+7,y+13),(x+5,y+15),(x-4,y+15),(x-9,y+10)], fill="#3f3036")
    draw.line([(x-7,y-11),(x-4,y-1),(x,y+10)], fill="#554448", width=3)
    draw.line([(x-8,y-8),(x-6,y-2),(x-4,y+1)], fill="#645055", width=2)
    fill = ImageChops.multiply(hem, repair.getchannel("A"))
    result = body.copy()
    result.paste(repair, mask=fill)
    return result
