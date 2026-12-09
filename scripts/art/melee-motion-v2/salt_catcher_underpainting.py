"""Paint the hinges and carapace surfaces covered by the catcher and sail."""
from PIL import Image, ImageDraw

from guide_underpainting import fiber


def restore_salt_jaws(visible, path):
    jaws = Image.new("RGBA", visible.size)
    brush = ImageDraw.Draw(jaws)
    fiber(brush, path, 9, "#79583e", "#a67c52")
    for x,y in path[1:-1]:
        brush.point((x-2,y-2), fill="#d9c5a6")
    jaws.alpha_composite(visible)
    return jaws


def restore_salt_sail(visible, path):
    sail = Image.new("RGBA", visible.size)
    fiber(ImageDraw.Draw(sail), path, 5, "#47383b", "#87716d")
    sail.alpha_composite(visible)
    return sail


def restore_salt_keeper(visible, rig, grip):
    body = Image.new("RGBA", visible.size)
    draw = ImageDraw.Draw(body)
    fiber(draw, rig["carapace"], 15, "#57574a", "#9b827a")
    fiber(draw, rig["support"], 12, "#554038", "#a67c52")
    fiber(draw, rig["yard"], 5, "#694d3a", "#a67c52")
    x,y = grip
    draw.ellipse((x-5,y-5,x+5,y+5), fill="#231c25")
    draw.ellipse((x-4,y-4,x+3,y+3), fill="#554038")
    draw.line((x-2,y-2,x+1,y-3), fill="#c2ae96", width=2)
    body.alpha_composite(visible)
    return body
