"""Pixel geometry of attack hardware. The same parts can be drawn at distinct, authored joints."""
from math import cos, sin, pi

from draw import DARK, INK, PALETTES


class Mount:
    def __init__(self, cell, origin, size, angle, material, accent):
        self.cell = cell
        self.x, self.y = origin
        self.k = size / 20
        self.cos = cos(angle)
        self.sin = sin(angle)
        self.material = material
        self.accent = accent
        self.ramp = PALETTES[material]
        self.glint = PALETTES[accent][4]

    def at(self, x, y):
        return (round(self.x + (x*self.cos-y*self.sin)*self.k),
                round(self.y + (x*self.sin+y*self.cos)*self.k))

    def poly(self, pts, tone=2, *, mat=None, outline=INK):
        self.cell.poly([self.at(*pt) for pt in pts], mat or self.material, tone=tone, outline=outline)

    def line(self, pts, tone=3, thickness=1):
        self.cell.line([self.at(*pt) for pt in pts], self.ramp[tone], thickness)

    def glow(self, x, y, size=2):
        self.cell.dot(*self.at(x, y), self.glint, size)

    def pin(self, x, y):
        self.cell.dot(*self.at(x,y), INK, 3)
        self.cell.dot(*self.at(x,y), self.ramp[4])

    def disk(self, x, y, radius, tone=2, mat=None):
        self.poly([(x+radius*cos(i*pi/5),y+radius*sin(i*pi/5)) for i in range(10)],
                  tone, mat=mat)


def bell(m, open_, charge, _loaded):
    rim = round(open_*4)
    m.poly([(-3,-18),(5,-16),(10,-9),(11,5),(17,14),(14,18),(-15,18),(-20,13),(-13,3),(-11,-8)])
    m.poly([(-17,13),(-12,8),(10-rim,9),(17,14),(12,17),(-13,17)],0,mat='iron')
    m.poly([(-5,-15),(-3,-15),(-8,-5),(-9,6),(-15,11),(-13,3),(-12,-8)],4,outline=None)
    m.line([(-17,14),(-8,15),(7,15),(15,14)],4,2)
    m.line([(-7,-12),(-3,-4),(-5,1),(-2,8)],0,2)
    m.pin(-2,-15)
    m.pin(2,16)
    if charge:
        m.glow(-14,13)
    return m.at(-17,13)


def spool(m, open_, charge, loaded):
    m.poly([(11,-13),(17,-9),(18,10),(8,16),(-7,14),(-17,8),(-16,-8)],1,mat='iron')
    m.disk(0,0,15,3)
    m.disk(0,0,11,0,mat='iron')
    for i in range(6):
        a=i*pi/3+open_
        m.line([(0,0),(10*cos(a),10*sin(a))],3,2)
    m.disk(0,0,4,4)
    m.line([(0,0),(4,-8),(15,-11+open_*7)],2,2)
    m.pin(14,-11+open_*7)
    m.line([(-11,3),(-16,4),(-19,0)],4,2)
    if loaded:
        m.poly([(-22,-1),(-19,-6),(-13,-5),(-14,-2),(-18,-2),(-19,3)],3)
    return m.at(-20,0)


def shield(m, open_, charge, _loaded):
    j = round(8*open_)
    m.poly([(-20,-14),(-9,-20),(12,-18),(17,-12),(14,13),(5,20),(-8,18),(-17,9)])
    m.poly([(-17,-12),(-8,-16),(-5-j/3,13),(-12,10),(-16,4)],3,outline=None)
    m.poly([(2,-15),(12,-14),(13,6),(8,15),(1,15),(7,1)],0,outline=None)
    for y in (-8,0,8):
        m.poly([(-11,y),(-11+j,y-2),(-3+j,y-1),(-4,y+2)],0,mat='iron')
        if charge:
            m.glow(-10+j,y)
    m.pin(-10,-12)
    m.pin(7,14)
    return m.at(-13,-3)


def flag(m, open_, charge, _loaded):
    ripple = round(7*open_)
    m.poly([(4,20),(8,19),(8,-21),(5,-22)],1,mat='brown')
    m.poly([(6,-18),(-8,-17-ripple/2),(-24,-12-ripple),(-17,-5),(-23,1-ripple),
            (-10,1+ripple/2),(6,-1)],2,mat=m.accent)
    m.poly([(5,-15),(-7,-13-ripple/2),(-16,-11-ripple),(-9,-6),(6,-8)],3,mat=m.accent,outline=None)
    m.line([(5,-2),(-9,-1+ripple/2),(-17,-4)],4)
    if charge:
        m.glow(-18,-9-ripple)
    return m.at(-22,-10-ripple)


def torch(m, open_, charge, _loaded):
    up = round(open_*5)
    m.poly([(10,19),(13,15),(-12,-15),(-14,-11)],1,mat='brown')
    m.poly([(-17,-17),(-9,-14),(-10,-7),(-19,-9),(-22,-15)],2)
    m.poly([(-22,-14),(-20,-19),(-18,-23-up),(-13,-20),(-10,-23+up),
            (-7,-16),(-10,-12),(-18,-11)],3,mat=m.accent)
    m.poly([(-20,-15),(-17,-20-up/2),(-13,-15),(-12,-13),(-17,-13)],4,mat=m.accent,outline=None)
    m.pin(-12,-11)
    return m.at(-19,-17)


def prism(m, open_, charge, _loaded):
    shutter = round(5*open_)
    m.poly([(-19,-13),(3,-19),(17,-13),(17,12),(2,18),(-19,10)],2)
    m.poly([(-16,-11),(-5,-14),(-4,11),(-16,7)],0,mat='iron')
    m.poly([(-18,1),(-10,-8-shutter),(-3,-5),(-5,8),(-11,9)],3,mat=m.accent)
    m.poly([(-18,1),(-10,-8-shutter),(-6,-4),(-9,1)],4,mat=m.accent,outline=None)
    m.line([(0,-15),(11,-12),(11,9),(1,14)],3,2)
    m.line([(-10,-11-shutter),(-2,-12-shutter),(1,-8)],4)
    m.pin(7,10)
    m.pin(7,-11)
    return m.at(-18,1)


def stamp(m, open_, charge, _loaded):
    m.poly([(0,-4),(17,-4),(20,1),(16,5),(-4,5),(-8,0)],2,mat='brown')
    m.poly([(-18,-13),(-9,-12),(-6,-9),(-8,10),(-12,14),(-20,11),(-22,-8)],2)
    m.poly([(-20,-10),(-17,-7),(-18,9),(-20,10)],3,outline=None)
    m.line([(-18,-6),(-14,-4),(-14,4),(-18,6)],4)
    if charge:
        m.glow(-18,4)
    m.pin(12,0)
    return m.at(-21,0)


def book(m, open_, charge, _loaded):
    rise = round(open_*11)
    m.poly([(14,-11),(4,-15-rise),(0,-11),(-15,-14+rise/2),(-20,-10),(-18,13),
            (-6,17),(1,13),(14,14)],1)
    m.poly([(1,-9),(4,-12-rise),(12,-9),(12,10),(3,10),(0,12)],3,mat='linen')
    m.poly([(-18,-9),(-13,-11+rise/2),(-2,-7),(-1,10),(-9,12),(-17,9)],3,mat='linen')
    for y in (-5,0,5):
        m.line([(-16,y),(-10,y+2),(-5,y+2)],0)
    m.line([(1,-9),(0,11),(-11,16)],3,2)
    if charge:
        m.glow(-16,-4)
    return m.at(-18,-6)


def hammer(m, open_, charge, _loaded):
    m.poly([(-7,-4),(-22,-1),(-21,4),(-6,4),(17,3),(20,-1),(17,-4)],1,mat='brown')
    m.poly([(-19,-13),(-9,-15),(-4,-10),(-5,11),(-11,15),(-19,12),(-24,7),(-24,-9)],2)
    m.poly([(-20,-9),(-14,-11),(-12,8),(-19,10),(-21,6)],3,outline=None)
    m.line([(-23,-5),(-19,-2),(-19,6),(-16,10)],4)
    m.pin(-10,-10)
    m.pin(-10,10)
    return m.at(-22,0)


def plate(m, open_, charge, _loaded):
    q = round(open_*4)
    m.poly([(-20,-7-q),(-14,-14),(14,-11+q),(18,-4),(13,11),(-8,12),(-15,4)])
    m.poly([(-20,-7-q),(-11,-9),(10,-7+q),(14,-3),(-8,2)],3,outline=None)
    m.line([(-14,-10),(-4,-11),(10,-9+q)],4,2)
    m.line([(-8,3),(6,0),(9,5)],0)
    m.pin(-10,-3)
    return m.at(-18,-6-q)


def pipe(m, open_, charge, _loaded):
    barrel = round(open_*5)
    m.poly([(-20-barrel,-6),(-9,-7),(2,-6),(10,-14),(19,-10),(19,-4),
            (10,-3),(3,5),(-19-barrel,5)],2)
    m.poly([(-20-barrel,-8),(-15-barrel,-7),(-15-barrel,7),(-20-barrel,8),(-24-barrel,4),(-24-barrel,-4)],3)
    m.poly([(-23-barrel,-4),(-20-barrel,-2),(-20-barrel,2),(-23-barrel,4)],0,mat='iron')
    m.line([(-14,-4),(-4,-4),(12,-10),(17,-9)],4)
    m.pin(8,-5)
    if charge:
        m.glow(-23-barrel,-2)
    return m.at(-24-barrel,0)


def pod(m, open_, charge, _loaded):
    gap = round(open_*6)
    m.poly([(15,10),(8,15),(-8,12),(-19,4),(-22,0),(-11,-11-gap/2),
            (4,-14),(14,-9),(20,0)],2)
    m.poly([(-20,0),(-11,-5-gap),(7,-3-gap/2),(13,0),(-9,6+gap/2)],0,outline=None)
    m.line([(-19,-2),(-12,-7-gap/2),(-3,-8-gap/2),(7,-6)],4,2)
    for x in (-12,-5,2):
        m.pin(x,7)
        if charge:
            m.glow(x,-2)
    return m.at(-20,0)


def needle(m, open_, charge, loaded):
    lift = round(6*open_)
    m.poly([(-18,-7),(-9,-8),(14,-4),(15,2),(-11,7),(-21,3)],1)
    m.poly([(-12,-4),(-7,-5),(12,-2),(12,1),(-13,3)],3)
    if loaded:
        m.poly([(-25-lift,0),(-18,-3),(-7,-2),(-8,1),(-17,3)],4,mat=m.accent)
    m.pin(-6,-4)
    return m.at(-25-lift,0)


def cone(m, open_, charge, _loaded):
    flare = round(4*open_)
    m.poly([(17,-1),(12,-5),(0,-7),(-18,-12-flare),(-22,-9-flare),(-22,10+flare),
            (-17,13+flare),(-3,7),(11,6),(18,4)],2)
    m.poly([(-22,-9-flare),(-16,-7-flare),(-15,7+flare),(-21,10+flare)],0,mat='iron')
    m.line([(-22,-8-flare),(-19,-9-flare),(-15,-7-flare)],4,2)
    m.line([(-16,-7),(5,-3),(13,-3)],4)
    if charge:
        m.glow(-20,-3)
    return m.at(-22,0)


def ring(m, open_, charge, loaded):
    m.disk(0,0,16,3)
    m.disk(0,0,10,0,mat='iron')
    m.poly([(9,-3),(16,-6),(20,-1),(16,5),(10,4)],1,mat='brown')
    m.line([(-11,-12),(-5,-15),(4,-15),(10,-12)],4,2)
    m.pin(9,8)
    m.pin(-6,-12)
    if loaded or charge:
        m.glow(-13,-2)
    return m.at(-16,0)


def rail(m, open_, charge, loaded):
    ext = round(open_*6)
    for y in (-5, 4):
        m.poly([(-22-ext,y-3),(14,y-2),(20,y+1),(15,y+4),(-22-ext,y+3)],2)
        m.line([(-21-ext,y-2),(10,y-1),(17,y)],4)
    m.poly([(3,-7),(10,-5),(10,8),(4,9),(1,3)],1)
    m.pin(5,2)
    if loaded:
        m.poly([(-24-ext,0),(-15,-3),(-6,0),(-15,3)],4,mat=m.accent)
    return m.at(-24-ext,0)


def anchor(m, open_, charge, loaded):
    m.poly([(10,0),(17,-3),(19,1),(17,5),(4,4),(-9,3),(-11,0),(-8,-3)],1)
    if loaded:
        m.poly([(-23,-13),(-16,-8),(-16,-5),(-11,-3),(-8,-9),(-4,-8),
                (-7,8),(-17,13),(-25,8),(-20,5),(-16,6),(-14,2),(-21,-2)],2)
        m.line([(-23,-11),(-20,-4),(-14,0),(-15,7),(-20,10)],4,2)
    m.pin(13,0)
    return m.at(-18,0)


def claw(m, open_, charge, _loaded):
    gap = round(8*open_)
    m.poly([(13,-7),(12,7),(5,10),(-7,5),(-10,-3),(-8,-8)],2)
    m.poly([(-4,-7),(-11,-10-gap/2),(-19,-9-gap),(-24,-4-gap),
            (-19,-4-gap),(-15,-2-gap/2),(-8,1)],3)
    m.poly([(-5,0),(-13,4+gap/2),(-22,10+gap),(-20,14+gap/2),(-12,11),(-4,6)],2)
    m.line([(-20,-7-gap),(-15,-8-gap),(-8,-5)],4,2)
    m.pin(-4,-1)
    return m.at(-23,-4-gap)


def shell(m, open_, charge, _loaded):
    lift = round(6*open_)
    m.poly([(17,-8),(8,-15-lift),(1,-18-lift),(-11,-14-lift),(-19,-7),(-23,3),(-16,10),
            (-3,13),(9,10),(19,5)],2)
    m.poly([(-22,3),(-12,0),(-1,1),(9,-2),(15,1),(7,6),(-9,8),(-17,7)],0,outline=None)
    for x, y in [(-12,-11),(-6,-15),(2,-16),(9,-13)]:
        m.line([(x,y-lift),(x+1,y-lift+5),(-12,0)],4)
    m.line([(-19,5),(-10,8),(2,7),(12,3)],3,2)
    if charge:
        m.glow(-17,1)
    return m.at(-22,3)


def orb(m, open_, charge, loaded):
    m.poly([(10,11),(17,8),(18,-3),(9,-11),(5,-15),(-7,-15),(-15,-8),(-15,7),
            (-7,14),(0,13)],2)
    m.disk(-4,0,11,0,mat='iron')
    if loaded:
        m.disk(-4,0,8,3 if not charge else 4,mat=m.accent)
        m.glow(-7,-5)
    m.line([(-13,-8),(-7,-13),(4,-13)],4,2)
    m.pin(12,7)
    return m.at(-12,0)


def bow(m, open_, charge, loaded):
    back = round(open_*11)
    m.poly([(3,-20),(-3,-14),(-10,-8),(-12,1),(-8,9),(-4,13),(4,20),(1,16),
            (-3,6),(-4,-2),(-2,-10),(3,-16)],2)
    m.line([(2,-18),(-7,-7),(-8,1),(-5,9),(2,18)],4,2)
    m.line([(2,-18),(3+back,0),(3,18)],3)
    if loaded:
        m.poly([(-21,0),(-16,-3),(13+back,-1),(16+back,1),(-16,2)],3,mat=m.accent)
    return m.at(-20,0)


def wing(m, open_, charge, _loaded):
    g = round(open_*8)
    m.poly([(-19,-16-g),(3,-18),(16+g,-8),(19,10),(4,19),(-7,12),(-13,14),(-9,4),(-24,-10-g)],2,mat=m.accent)
    m.poly([(-21,-13-g),(-9,-13),(10,-9),(2,3),(-8,0)],3,mat=m.accent,outline=None)
    m.line([(-21,-13-g),(3,-15),(15+g,-7),(17,8)],4,2)
    m.line([(-8,12),(1,3),(3,-15)],0,2)
    m.pin(2,-13)
    return m.at(-21,-12-g)


def spear(m, open_, charge, loaded):
    ext = round(open_*8)
    m.poly([(-23-ext,-2),(-8,-4),(2,-1),(14,-3),(16,0),(15,2),(0,3),(-24-ext,2)],1)
    m.line([(-22-ext,-1),(-7,-2),(0,0),(14,-1)],4,2)
    m.poly([(-9,-3),(-6,-5),(0,-1),(-3,4),(-9,2)],2,mat='bronze')
    if loaded:
        m.poly([(-24-ext,-6),(-17-ext,-3),(-16-ext,3),(-24-ext,6),(-29-ext,0)],3)
    return m.at(-28-ext,0)


def scale(m, open_, charge, _loaded):
    tilt=round(open_*8)
    m.poly([(3,-17),(7,-14),(6,10),(11,16),(-9,16),(-6,11),(-2,8),(-3,-13)],1,mat='iron')
    m.poly([(-22,-6-tilt),(-18,-10-tilt),(13,-10+tilt),(19,-7+tilt),(11,-4+tilt),(-20,-3-tilt)],2)
    m.line([(-21,-8-tilt),(-5,-10),(11,-8+tilt)],4,2)
    m.line([(-18,-5-tilt),(-19,2-tilt),(-22,5-tilt),(-12,5-tilt),(-15,2-tilt),(-16,-5-tilt)],3)
    m.pin(2,-9)
    return m.at(-20,4-tilt)


DEVICES = dict(bell=bell, spool=spool, shield=shield, flag=flag, torch=torch, prism=prism,
               stamp=stamp, book=book, hammer=hammer, plate=plate, pipe=pipe, pod=pod,
               needle=needle, cone=cone, ring=ring, rail=rail, anchor=anchor,
               claw=claw, pincer=claw, shell=shell, orb=orb, bow=bow, wing=wing, spear=spear, scale=scale)


class Outline:
    def __init__(self):
        self.points=[]

    def poly(self, points, *args, **kw):
        self.points.extend(points)

    def line(self, points, color, width=1):
        self.points.extend((x+dx,y+dy) for x,y in points for dx,dy in [(-width,-width),(width,width)])

    def dot(self, x, y, color, size=1):
        self.points.extend([(x,y),(x+size-1,y+size-1)])


def extent(name, size, pose, material, accent):
    pen=Outline()
    origin=Mount(pen,(0,0),size,pose.angle,material,accent)
    DEVICES[name](origin,pose.aperture,pose.charged,pose.loaded)
    return (min(x for x,_ in pen.points),min(y for _,y in pen.points),
            max(x for x,_ in pen.points),max(y for _,y in pen.points))
