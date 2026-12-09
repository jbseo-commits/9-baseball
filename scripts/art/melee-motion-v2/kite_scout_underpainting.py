"""Reconstruct the slope kite's narrow control spars and jacket beneath the cloth."""
from PIL import Image, ImageDraw


def restore_scout(body, rig):
    repair = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(repair)
    ink, leather, timber, bronze = "#231c25", "#432d2d", "#554038", "#936a49"
    hub = tuple(rig["shoulder"])
    x, y = rig["belt"]
    jacket = [(x - 8, y - 7), (x + 3, y - 7), (x + 7, y - 2), (x + 7, y + 6),
              (x + 4, y + 11), (x, y + 9), (x - 3, y + 7), (x - 8, y + 7)]
    draw.polygon(jacket, fill=ink)
    draw.polygon([(x-6,y-5),(x+2,y-6),(x+5,y-1),(x+5,y+6),(x+3,y+8),(x-3,y+5),(x-7,y+6)], fill=leather)
    draw.line([(x-5,y-1),(x,y),(x+4,y+2)], fill=timber, width=3)
    draw.line([(x-5,y-2),(x,y-1),(x+4,y+1)], fill=bronze)
    for points in (*rig["ribs"], [rig["grip"], rig["seat"]], [rig["wrist"]]):
        path = [hub, *(tuple(point) for point in points)]
        draw.line(path, fill=ink, width=4, joint="curve")
        draw.line(path, fill=timber, width=2, joint="curve")
        for a, b in path[:-1]:
            draw.point((a - 1, b - 1), fill=bronze)
    repair.paste(body, mask=body.getchannel("A"))
    return repair
