"""Authoring primitives in one 160-pixel, left-facing, grounded sprite cell."""
from math import hypot
from PIL import Image, ImageDraw, ImageColor

INK = '#19161c'
DARK = '#31262d'

PALETTES = {
    'iron': ('#35343c', '#4a484d', '#646068', '#857e81', '#afa3a0'),
    'brown': ('#372730', '#503a35', '#684b3e', '#92694d', '#bb9170'),
    'bronze': ('#412b2c', '#674038', '#996044', '#bf8751', '#e6bb7d'),
    'clay': ('#482c2f', '#66403a', '#905849', '#bc8062', '#edb689'),
    'olive': ('#272b29', '#3e4433', '#555d43', '#73765a', '#a3a183'),
    'slate': ('#263038', '#354a4a', '#4c6560', '#69877a', '#98ab94'),
    'linen': ('#453b40', '#665653', '#887768', '#b6a18a', '#dcc4a7'),
    'wine': ('#321f2a', '#4b2a39', '#6b3844', '#935455', '#c88473'),
    'ash': ('#302932', '#483b47', '#65525c', '#85717a', '#b39a99'),
    'jade': ('#243338', '#345252', '#4c7e70', '#7cb3a0', '#bdd9b9'),
    'bone': ('#4b3837', '#6d514b', '#a17966', '#cfa68b', '#eed1a8'),
}


def lerp(a, b, t):
    return round(a + (b - a) * t)


class Cell:
    def __init__(self):
        self.image = Image.new('RGBA', (160, 160))
        self.pen = ImageDraw.Draw(self.image)

    def dot(self, x, y, color, size=1):
        self.pen.rectangle((round(x), round(y), round(x) + size - 1, round(y) + size - 1), fill=color)

    def line(self, points, color, width=1):
        self.pen.line([(round(x), round(y)) for x, y in points], fill=color, width=width)

    def poly(self, points, mat, *, tone=2, outline=INK, light=True):
        points = [(round(x), round(y)) for x, y in points]
        palette = PALETTES[mat]
        x0, y0, x1, y1 = min(x for x, _ in points), min(y for _, y in points), max(x for x, _ in points), max(y for _, y in points)
        mask = Image.new('L', (x1 - x0 + 1, y1 - y0 + 1))
        ImageDraw.Draw(mask).polygon([(x-x0, y-y0) for x, y in points], fill=255)
        coords = mask.load()
        shades = [ImageColor.getrgb(c) + (255,) for c in palette]
        pixels = self.image.load()
        width, height = mask.size
        for y in range(height):
            for x in range(width):
                if not coords[x, y] or not (0 <= x+x0 < 160 and 0 <= y+y0 < 160):
                    continue
                left = x > 0 and coords[x-1, y]
                right = x < width-1 and coords[x+1, y]
                top = y > 0 and coords[x, y-1]
                bottom = y < height-1 and coords[x, y+1]
                shade = tone
                if light:
                    light_edge = (not top and right) or (not left and top and right and bottom)
                    shade += 1 if light_edge else -1 if not bottom or not right else 0
                    level = (x / max(width-1, 1)) * .73 + (y / max(height-1, 1)) * .27
                    shade += (1 if level < .32 else -1 if level > .58 else 0)
                    if width > 13 and height > 12:
                        notch = (y//5 + x//4*3) % 9
                        if (level < .35 and notch == 2) or (level > .43 and notch == 6):
                            shade += 1 if level < .35 else -1
                    # Small clusters follow the drawing rather than the screen or composited frame.
                    if (x*11 + y*17 + (y//3)*7 + (x//3)*13) % 43 < 3:
                        shade += 1 if level < .52 else -1
                pixels[x+x0, y+y0] = shades[min(4, max(0, shade))]
        if outline:
            self.pen.polygon(points, outline=outline)

    def oval(self, bounds, mat, *, tone=2):
        x0, y0, x1, y1 = bounds
        w, h = x1-x0, y1-y0
        self.poly([(x0+0.3*w,y0),(x0+0.7*w,y0),(x1,y0+0.3*h),(x1,y0+0.68*h),
                   (x0+0.68*w,y1),(x0+0.32*w,y1),(x0,y0+0.7*h),(x0,y0+0.3*h)], mat, tone=tone)

    def segment(self, a, b, radii, mat, *, tone=2):
        ax, ay = a
        bx, by = b
        length = max(1, hypot(bx-ax, by-ay))
        dx, dy = -(by-ay)/length, (bx-ax)/length
        r, q = radii
        self.poly([(ax+dx*r, ay+dy*r), (bx+dx*q, by+dy*q),
                   (bx-dx*q, by-dy*q), (ax-dx*r, ay-dy*r)], mat, tone=tone)

    def ring(self, x, y, r, mat, *, tone=2):
        self.oval((x-r,y-r,x+r,y+r), mat, tone=tone)
        self.oval((x-r+3,y-r+3,x+r-3,y+r-3), 'iron', tone=0)
        self.dot(x-1, y-1, PALETTES[mat][3], 2)


def joints(c, mat, hip, knee, heel, *, heel_width=8, dark=False):
    c.segment(hip, knee, (7,5), mat, tone=1 if dark else 2)
    c.segment(knee, (heel[0], heel[1]-5), (5,4), mat, tone=1 if dark else 2)
    x,y=heel
    c.poly([(x-4,y-12),(x+5,y-11),(x+6,y-3),(x+4,y),(x-heel_width,y),(x-heel_width,y-3),(x-5,y-5)],
           'brown', tone=1 if dark else 2)
    c.line([(x-heel_width+2,y-3),(x+3,y-3)], '#8e7460' if not dark else '#57464b')
    kx, ky = knee
    c.poly([(kx-6,ky-2),(kx-4,ky-5),(kx+2,ky-6),(kx+5,ky-3),(kx+4,ky+4),
            (kx+1,ky+6),(kx-4,ky+4)], 'iron', tone=1 if dark else 2)
    c.line([(kx-4,ky-2),(kx-1,ky-3),(kx+2,ky-2)], '#7b7173' if dark else '#af9890')
    c.line([(kx-2,ky+8),(x-3,y-8),(x-5,y-7)], '#382d32', 2)
    c.dot(x-3,y-9,'#927964')
    c.dot(x-8,y-2,'#5b4b4a')
