"""Paint Karna's belt and trousers where the original front hem covers them."""
from PIL import Image, ImageChops, ImageDraw


def restore_holding_arm(body, shaft_alpha, guide):
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)
    a, b = map(tuple, guide)
    draw.line([a, b], fill="#1d1018", width=5)
    draw.line([a, b], fill="#4d2e37", width=3)
    draw.line([(a[0], a[1] - 1), (b[0], b[1] - 1)], fill="#6c454a", width=1)
    body.paste(patch, mask=ImageChops.multiply(patch.getchannel("A"), shaft_alpha))
    return body


def restore_hip(body, hem_alpha, anchor):
    x0, y0, tilt = anchor
    patch = Image.new("RGBA", body.size)
    draw = ImageDraw.Draw(patch)

    def shade(color, contour):
        draw.polygon([(x0 + x, y0 + y + round(x * tilt / 13)) for x, y in contour], fill=color)

    shade("#1d1018", [(-15, -7), (-5, -9), (7, -9), (17, -6), (18, 3), (13, 10), (7, 13),
                      (2, 12), (-4, 15), (-14, 17), (-17, 13), (-16, 3)])
    shade("#361c24", [(-15, -5), (-5, -8), (7, -8), (16, -5), (17, 3), (12, 9), (6, 11),
                      (1, 11), (-5, 14), (-13, 16), (-16, 13), (-15, 4)])
    shade("#4d2e37", [(-15, 3), (-8, 1), (0, 4), (-2, 9), (-6, 12), (-12, 15), (-15, 14)])
    shade("#6c454a", [(-13, 3), (-6, 3), (-3, 5), (-6, 8), (-10, 8), (-12, 12), (-15, 13)])
    shade("#7f585d", [(-12, 5), (-9, 4), (-6, 5), (-10, 6), (-13, 9)])
    shade("#4d2e37", [(2, 2), (12, 0), (16, 3), (12, 8), (8, 9), (4, 7), (1, 8)])
    shade("#6c454a", [(5, 3), (11, 2), (13, 4), (11, 7), (8, 7), (6, 5), (4, 5)])
    shade("#1d1018", [(-16, -4), (-6, -4), (2, -5), (14, -6), (16, -3), (14, 0), (5, 2),
                      (-7, 2), (-15, 4)])
    shade("#6c3d3a", [(-14, -3), (-5, -3), (3, -4), (14, -5), (14, -3), (11, -1), (3, 0),
                      (-6, 0), (-14, 2)])
    shade("#b87662", [(-12, -2), (-7, -2), (-7, -1), (-13, 0)])
    alpha = ImageChops.multiply(patch.getchannel("A"), hem_alpha)
    body.paste(patch, mask=alpha)
    return body
