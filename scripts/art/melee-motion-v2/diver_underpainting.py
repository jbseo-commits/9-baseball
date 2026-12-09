"""Complete the folded neck and pipe joins behind the removable bags."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_diver_tool(visible, path):
    tool = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(tool)
    fiber(pen, path, 7, "#79583e", "#a67c52")
    for x,y in path[1:-1]:
        pen.point((x-1,y-1), fill="#c2ae96")
    tool.alpha_composite(visible)
    return tool


def restore_diver_pack(visible, path):
    bag = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(bag), path, 6, "#554038", "#936a49")
    bag.alpha_composite(visible)
    return bag


def restore_diver_keeper(visible, geometry, grips):
    body = Image.new("RGBA", visible.size)
    pen = ImageDraw.Draw(body)
    fiber(pen, geometry["coat"], 16, "#57574a", "#7d7c68")
    fiber(pen, geometry["harness"], 11, "#47383b", "#a67c52")
    fiber(pen, geometry["leg"], 12, "#47383b", "#936a49")
    for x,y in geometry["coat"][1:]:
        pen.line((x-6,y-5,x-4,y+7), fill="#47383b", width=2)
        pen.line((x-2,y-4,x-1,y+4), fill="#686756", width=2)
        pen.line((x+1,y-6,x+3,y+4), fill="#554038", width=2)
        pen.point((x-4,y-4), fill="#9b827a")
    for x,y in geometry["leg"][1:-1]:
        pen.line((x-4,y-3,x+3,y), fill="#322329", width=2)
        pen.line((x-4,y-4,x+1,y-2), fill="#a67c52")
    for arm, (x,y) in zip(geometry["arms"], grips, strict=True):
        fiber(pen, [*arm,(x,y)], 10, "#554038", "#936a49")
        pen.ellipse((x-4,y-4,x+4,y+4), fill="#231c25")
        pen.line((x-2,y-2,x+2,y-2), fill="#c2ae96", width=2)
    body.alpha_composite(visible)
    return body
