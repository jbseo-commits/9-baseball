"""Eight original rigs, with separate planted limbs, silhouettes, and attack sockets."""
from dataclasses import dataclass
from math import pi

from devices import DEVICES, Mount, extent
from draw import DARK, INK, PALETTES, joints, lerp

GROUND = 143


def limit(value, low, high):
    return max(low, min(value, high))


@dataclass(frozen=True)
class Pose:
    weight: float
    drop: float
    reach: float
    angle: float
    aperture: float
    fold: float = 0
    loaded: bool = True
    charged: bool = False


# A face controls the silhouette and eye line independently from the equipment.
FACES = {
    'mask': [(-10,-5),(-5,-10),(4,-11),(11,-6),(11,3),(6,9),(-7,9),(-11,4)],
    'beak': [(-5,-10),(4,-12),(11,-6),(8,1),(7,8),(-4,8),(-7,3),(-17,3),(-13,-2)],
    'hood': [(-13,4),(-10,-6),(-4,-13),(5,-13),(12,-7),(16,7),(11,12),(6,8),(-5,9)],
    'maw': [(-14,-4),(-8,-10),(6,-9),(13,-5),(14,3),(9,9),(-10,10),(-16,6)],
    'skull': [(-10,-8),(-4,-12),(6,-12),(10,-7),(11,0),(5,5),(5,12),(-4,11),(-5,6),(-10,4)],
    'eye': [(-12,-2),(-7,-10),(5,-13),(12,-7),(14,1),(9,9),(0,12),(-12,7),(-16,1)],
    'crown': [(-11,7),(-11,-9),(-7,-14),(-4,-8),(-1,-20),(4,-13),(7,-8),(12,-16),(11,7),(4,11),(-7,11)],
    'prism': [(-13,0),(-7,-11),(2,-15),(10,-9),(15,-1),(8,10),(-3,13),(-9,8)],
    'spines': [(-12,-6),(-10,-13),(-5,-10),(-2,-17),(1,-9),(9,-13),(8,-5),(13,1),(10,9),(-7,11),(-12,5)],
    'horn': [(-13,-9),(-17,-17),(-8,-14),(0,-10),(8,-9),(13,-3),(12,6),(6,10),(-5,10),(-11,5)],
    'visor': [(-12,-5),(-7,-10),(5,-12),(12,-4),(12,5),(7,9),(-8,8),(-13,2)],
    'stump': [(-12,5),(-12,-4),(-7,-11),(-2,-8),(3,-12),(7,-9),(10,-12),(12,3),(6,12),(-7,11)],
}


def face(c, x, y, scale, kind, body, surface, accent, fold):
    y = max(8 + 21*scale, y)
    def at(u, v):
        return (x+(u+v*.23*fold)*scale, y+v*scale)

    c.poly([at(u,v) for u,v in FACES[kind]], surface if kind not in ('hood','maw','horn','stump') else body, tone=2)
    c.poly([at(*p) for p in [(-10,-5),(-6,-8),(2,-7),(8,-2),(4,3),(-3,2),(-11,4)]], body, tone=0)
    c.poly([at(*p) for p in [(-8,-2),(-3,-4),(3,-2),(0,2),(-5,5),(-10,4)]],
           'bone' if kind in ('hood','mask','visor','skull') else accent, tone=3)
    c.line([at(-10,-4),at(-5,-6),at(2,-6),at(7,-2)], PALETTES[surface][4], max(1,round(scale)))
    c.line([at(-8,0),at(-4,-1),at(-2,0)], INK, max(1,round(scale*2)))
    c.dot(*at(-6,-1), PALETTES[accent][4], max(1,round(scale*2)))
    if kind in ('skull','maw','beak','horn'):
        c.line([at(-10,3),at(-5,4),at(2,3)], INK, 1)
        for q in (-8,-5,-2):
            c.dot(*at(q,4), PALETTES['bone'][3])
    elif kind in ('prism','eye'):
        c.line([at(1,-10),at(5,-3),at(3,4),at(-1,8)], PALETTES[accent][4])


def pack_feature(c, name, x, y, radius, palette, trim, fold):
    x, y = limit(x,32,121), limit(y,24,126)
    w = limit(radius*.55,6,19)
    height = limit(radius*.73,8,24)
    bend = round(fold*9)
    pale = PALETTES[trim][4]
    def poly(vertices, tone=2, material=palette):
        c.poly([(limit(x+i,7,152),limit(y+j,7,GROUND-1)) for i,j in vertices], material, tone=tone)

    if name in ('mantle','tabs','hood','collar'):
        corners = {
            'mantle':[(8,-3),(17,7),(28,30+bend),(21,29),(25,39+bend),(11,35),(6,20),(-6,11)],
            'tabs':[(-6,-5),(8,-6),(27,9),(15,12),(23,24+bend),(11,18),(8,32),(0,21),(-9,11)],
            'hood':[(-14,-5),(-12,-14),(0,-20),(11,-15),(21,3),(12,14),(6,6),(-7,8)],
            'collar':[(-15,2),(-18,-6),(-10,-9),(1,-1),(11,-14),(17,-9),(17,7),(5,15),(-9,11)]
        }
        poly(corners[name],2,trim)
        c.line([(x-7,y+4),(x+4,y+5),(min(151,x+15),min(140,y+14+bend))],PALETTES[trim][0],2)
    elif name in ('rack','ribs','hooks','runes'):
        poly([(-w,-height),(w/2,-height-3),(w,-height/2),(w,6),(0,height),(-w,9)],1)
        for i in range(3):
            u = x-w/2+i*w*.55
            top = max(7,y-height-4-i*4+bend)
            c.segment((u,top),(u+w/5,min(140,y+8+i*4)),(2+i%2,3),trim)
            c.line([(u,top+2),(u+2,top+7)],pale,1)
        if name=='hooks':
            poly([(9,-8),(20,-12),(26,-5),(24,3),(13,7),(13,3),(20,-1),(18,-5)],3,trim)
        if name=='runes':
            poly([(-4,-7),(3,-5),(5,2),(-2,6),(-6,1)],4,trim)
    elif name in ('tail','fin','wings','plumes'):
        apex = -height-(7 if name in ('fin','plumes') else 0)
        poly([(-w,5),(-6,-4),(1,apex),(11,apex+3+bend),(9,2),
              (25,1-bend),(28,9),(18,12),(8,19),(-3,12)],2,trim)
        c.line([(x-10,min(137,y+7)),(x,min(141,y+11)),(min(151,x+20),min(142,y+7))],pale)
    elif name in ('spikes','tusks','legs'):
        for i, v in enumerate((-w,-w/3,w/3,w)):
            poly([(v-3,3),(v-4,-5),(v+i-5,-height+i*3+bend/2),(v+6,-8),(v+6,6)],2+i%2,trim)
    elif name in ('pack','flask'):
        poly([(-w,-height),(4,-height-4),(w+4,-11),(w+4,9),(w/3,height),
              (-w,height-1),(-w-3,-7)],2)
        poly([(-w+3,-height+3),(4,-height+2),(4,-height+6),(-w+1,-height+8)],4,trim)
        c.line([(x-w+1,y-3),(x+w,y-6),(x+w,y-2),(x-w+1,y+2)],INK,2)
        if name=='flask':
            c.oval((x-6,max(7,y-10),x+6,min(141,y+10)),trim,tone=3)
            c.dot(x-3,y-4,pale,2)


def armour(c, x, y, w, h, body, metal, trim, slant):
    # Overlapping panels establish separate rib cage and hip rather than a flat torso.
    c.poly([(x-w,y+5),(x-w*.62,y-h*.5),(x+w*.45,y-h*.55),(x+w,y-h*.23),
            (x+w*.69+slant,y+h*.27),(x+w*.25+slant,y+h*.67),
            (x-w*.44+slant,y+h*.68),(x-w*.53,y+h*.22)],body,tone=2)
    c.poly([(x-w*.93,y-1),(x-w*.58,y-h*.36),(x-w*.08,y-h*.35),(x+w*.32,y-h*.19),
            (x+w*.25,y+h*.1),(x-w*.35,y+h*.26),(x-w*.7,y+h*.16)],metal,tone=2)
    c.poly([(x-w*.84,y-2),(x-w*.53,y-h*.28),(x-w*.11,y-h*.27),(x+w*.2,y-h*.16),
            (x-w*.35,y-h*.13)],metal,tone=4,outline=None)
    c.poly([(x+w*.08,y+h*.2),(x+w*.53+slant,y+h*.12),(x+w*.4+slant,y+h*.4),
            (x+w*.18+slant,y+h*.55),(x-w*.32+slant,y+h*.49)],body,tone=1,outline=None)
    c.segment((x-w*.44,y+h*.31),(x+w*.61+slant,y+h*.32),(2,2),'brown',tone=3)
    c.oval((x-4+slant,y+h*.3-3,x+4+slant,y+h*.3+4),trim,tone=3)
    seams = [(x-w*.23,y+h*.36),(x-w*.33,y+h*.57),(x-w*.18,y+h*.6)]
    c.line(seams,DARK,2)
    for dx,dy in [(-w*.48,-h*.25),(w*.1,-h*.17),(w*.15,h*.35)]:
        c.dot(x+dx,y+dy,PALETTES[trim][4],2)


def gear_mount(profile, x, y, p):
    size = profile['deviceSize']
    weapon = profile['device']
    angle = p.angle
    size_limit = 29 if weapon in ('rail','spear','needle','pipe') else 34
    size = min(size_limit,size)
    x0,y0,x1,y1=extent(weapon,size,p,profile['material'],profile['accent'])
    return (limit(x,7-x0,152-x1),limit(y,7-y0,GROUND-y1)),size,angle


def sails(c, x, y, spread, body, accent, fold, aperture):
    span=min(60,28+spread*.65+aperture*7-fold*20)
    lift=12+spread*.20+aperture*8-fold*7
    ax=max(11,x-span*.94)
    bx=min(151,x+span)
    top=max(12,y-lift)
    notch=min(135,y+7+fold*6)
    c.poly([(ax,top+8),(x-10,top),(x+7,top-4),(bx,top+3),(bx-7,top+13),
            (x+14,notch),(x+3,y-3),(x-17,y+5),(ax+8,top+17)],body,tone=2)
    c.poly([(ax,top+8),(x-11,top+2),(x+4,top-1),(x-3,y-6),(x-18,y+1),(ax+6,top+14)],
            accent,tone=3)
    c.poly([(x+7,top-3),(bx-2,top+4),(bx-7,top+11),(x+18,y+1),(x+3,y-5)],
           body,tone=3)
    c.line([(ax+2,top+9),(x+4,top-1),(bx-2,top+4)],PALETTES[accent][4],2)
    c.line([(x-14,y+1),(x+4,top-1),(x+17,y+3)],PALETTES[body][0],2)
    for a in (-1,1):
        u=min(150,max(8,x+a*span*.61))
        c.line([(x+4,top+2),(u,top+12),(u+a*4,top+14)],PALETTES[accent][3],1)


def walker(c, profile, p, winged=False):
    w=profile['width']
    h=profile['stature']
    spread, hunch, arm, length = profile['stance']
    body, metal, accent = profile['main'],profile['material'],profile['accent']
    cut=profile.get('cut','')
    shape={
        'kneel':(-11,15,-6), 'stoop':(-13,10,13), 'robe':(2,-7,3), 'stride':(-7,-6,12),
        'broad':(5,8,-5), 'standard':(-3,-7,0),
    }.get(cut,(0,0,0))
    root=80+round(p.weight+p.fold*14)
    gap,lift,hip_offset=shape
    shoulder_y=limit(GROUND-h*.68+hunch*.48+p.drop+p.fold*h*.36+lift,27,114)
    shoulder=(root-round(hunch*.28)+gap,shoulder_y)
    hip=(root+round(3+p.fold*9)+hip_offset,min(129,shoulder_y+h*.24))
    if cut=='kneel':
        shoulder=(shoulder[0]-5,shoulder_y)
        hip=(hip[0]+7,hip[1]+2)
    scale=limit(h*.009+.04,.59,1.2)
    air=round((1-p.fold)*min(32,12+length*.58)) if winged else 0
    fore=(80-spread*.53,GROUND-air)
    rear=(80+spread*.68,GROUND-air)
    fw=fore[0]+p.fold*18
    rw=rear[0]-p.fold*4
    front_knee=(fw-5-round(p.drop*.35)+(gap if cut=='stride' else 0),
                min(132-air,hip[1]+h*.14-p.fold*7-(14 if cut=='kneel' else 0)))
    rear_knee=(rw+7+round(p.weight*.25)+(6 if cut in ('stoop','broad') else 0),
               min(134-air,hip[1]+h*.14+p.fold*3))
    if cut=='robe':
        rear_knee=(rw+3, min(134-air,hip[1]+h*.15))
    # Airborne slouch moves its joints, while plant points stay on the same baseline whenever standing.
    if winged:
        sails(c,root,shoulder_y-12,spread,body,accent,p.fold,p.aperture)
    joints(c,body,(hip[0]+6,hip[1]),rear_knee,rear,heel_width=6,dark=True)
    pack_feature(c,profile['feature'],root+w*.73,shoulder_y-9,w,body,accent,p.fold+p.aperture*.15)
    joints(c,body,hip,front_knee,fore,heel_width=round(limit(w*.4,5,11)))
    armour(c,*shoulder,w,limit(h*.41,19,40),body,metal,accent,p.weight*.31+p.fold*9)
    if cut=='robe':
        xx,yy=hip
        b=round(p.fold*11)
        c.poly([(xx-15,yy-4),(xx+11,yy-7),(xx+18,yy+10),(xx+28,136-b),
                (xx+11,142-b),(xx+1,135-b),(xx-24,142-b),(xx-17,yy+13)],
               body,tone=2)
        c.line([(xx-11,yy),(xx-9,yy+12),(xx-18,137-b)],PALETTES[accent][3],2)
        c.line([(xx+7,yy+2),(xx+5,yy+16),(xx+10,132-b)],PALETTES[metal][1],2)
        c.poly([(xx-11,yy-10),(xx+7,yy-9),(xx+6,yy+1),(xx+14,131-b),(xx-2,137-b),(xx,yy+7)],
               metal,tone=3)
        c.line([(xx-6,yy-7),(xx+2,yy-4),(xx-1,yy+8),(xx+1,128-b)],PALETTES[accent][4])
    head=(shoulder[0]-w*.28-p.fold*14,shoulder_y-h*.19+p.fold*16)
    face(c,*head,scale,profile['face'],body,metal,accent,p.fold)
    hand,size,angle=gear_mount(profile,shoulder[0]-w*.50-p.reach,shoulder_y+arm+p.drop*.25+p.fold*6,p)
    extra=profile.get('attachment')
    if extra=='crown-bell':
        mount=Mount(c,(head[0]+13,max(24,head[1]-14)),13,-.22-p.aperture*.28,metal,accent)
        DEVICES['bell'](mount,p.aperture*.3,p.charged,True)
        c.line([(head[0]+15,head[1]+1),(head[0]+7,shoulder_y+6)],PALETTES[metal][4],2)
    elif extra=='back-mirror':
        spot=(min(122,root+23),max(28,shoulder_y-13))
        mount=Mount(c,spot,19,.22+p.aperture*.21,metal,accent)
        DEVICES['prism'](mount,p.aperture,p.charged,True)
        c.line([(spot[0]-8,spot[1]+9),(hip[0]+5,hip[1])],PALETTES[metal][2],2)
    elif extra=='nail-comb':
        for i in range(4):
            tip=(min(149,root+12+7*i),max(7,shoulder_y-35+5*i))
            foot=(min(151,root+20+6*i),min(139,shoulder_y+8+i))
            c.segment(tip,foot,(2,3),metal,tone=3)
            c.line([tip,(tip[0]+2,tip[1]+9)],PALETTES[accent][4])
    forearm=(lerp(shoulder[0]-w*.32,hand[0],.53)-4,
             lerp(shoulder_y+4,hand[1],.49)+7+round(4*p.fold))
    other=(hand[0]+7,hand[1]+min(7,w*.32))
    c.segment((shoulder[0]+w*.54,shoulder_y+4), (root+w*.65, shoulder_y+18), (max(4,w*.28),4),body,tone=1)
    c.segment((root+w*.65,shoulder_y+18),other,(4,3),metal,tone=1)
    c.segment((shoulder[0]-w*.40,shoulder_y-2),forearm,(max(4,w*.32),max(3,w*.21)),body,tone=2)
    c.segment(forearm,hand,(max(4,w*.22),3),metal,tone=3)
    c.line([(forearm[0]-2,forearm[1]),(hand[0]+4,hand[1]-2)],PALETTES[metal][4],1)
    c.dot(hand[0]+3,hand[1]+2,PALETTES['brown'][3],3)
    return hand,size,angle,(round(shoulder[0]-w*.42),round(shoulder_y+5))


def beast(c, profile, p, kind):
    w,h=profile['width'],profile['stature']
    spread,hunch,arm,length=profile['stance']
    body, metal, accent=profile['main'],profile['material'],profile['accent']
    root=80+round(p.weight*.70+p.fold*10)
    y=limit(GROUND-h*.38+hunch*.26+p.drop*.58+p.fold*h*.19,35,130)
    winged = kind=='wing'
    air=round((1-p.fold)*(12+length*.60)) if winged else 0
    if winged:
        y-=air*.58
    short = kind in ('slug','pod')
    legs=6 if kind=='crab' else 4
    path = [(root-w*.64,y+3),(root+w*.45,y+4), (root-w*.45,y+11),(root+w*.73,y+9)]
    heels=[80-spread*.92,80+spread*.9,80-spread*.65,80+spread*.68]
    if legs==6:
        path += [(root-w*.07,y+10),(root+w*.25,y+14)]
        heels.extend([72,91])
    foot=GROUND-air
    if winged:
        sails(c,root,y-h*.31,spread,body,accent,p.fold,p.aperture)
    if short:
        c.poly([(root-w*1.14,y+6),(root-w*.84,y-1),(root+w*.78,y-6),(root+w*1.04,y+7),
                (root+w*.88,141),(root+w*.45,143),(root-w*.76,143),(root-w*1.07,138)],body,tone=1)
        for i in (-2,-1,0,1,2):
            x=root+i*w/3
            c.line([(x-3,133),(x+3,136),(x+5,138)],PALETTES[metal][2],2)
    else:
        for i,(joint,heel) in enumerate(zip(path,heels)):
            toe=(limit(heel,16,144),foot-i%2)
            joint=(joint[0],min(foot-9,joint[1]))
            a=limit(w*.185,3,8)
            knee=(lerp(joint[0],toe[0],.58)+(7 if i%2 else -7)+p.fold*5,
                  min(foot-8,joint[1]+length*.63-p.reach*.15))
            c.segment(joint,knee,(a,a*.72),body,tone=1+i//2%2)
            c.segment(knee,(toe[0],toe[1]-4),(a*.60,2),metal,tone=1+i//2%2)
            c.poly([(toe[0]+3,toe[1]-5),(toe[0]+6,toe[1]),(toe[0]-a-1,toe[1]),
                    (toe[0]-a+1,toe[1]-3),(toe[0]-3,toe[1]-3)],body,tone=2)
            c.oval((knee[0]-3,knee[1]-3,knee[0]+3,knee[1]+3),metal,tone=3)
    pack_feature(c,profile['feature'],root+w*.73,y-h*.26,w,body,accent,p.fold+p.aperture*.2)
    top=max(14,y-h*.36*(1-p.fold*.52))
    c.poly([(root-w*1.08,y+4),(root-w*.82,top+11),(root-w*.35,top+2),
            (root+w*.24,top),(root+w*.86,top+8),(root+w,y+7),(root+w*.55,min(140,y+21)),
            (root-w*.51,min(140,y+18))],body,tone=2)
    # Dorsal armour follows separate keyed depth at each of the three torso sections.
    for i in (-1,0,1):
        xx=root+i*w*.46
        yy=top+2+abs(i)*5+(p.aperture*4 if i==1 else 0)
        c.poly([(xx-w*.27,yy+5),(xx-w*.14,yy-2),(xx+w*.19,yy),(xx+w*.25,yy+8),
                (xx+w*.13,min(y+7,yy+17)),(xx-w*.19,min(y+5,yy+15))],metal,tone=2+i%2)
        c.line([(xx-w*.2,yy+3),(xx-w*.1,yy),(xx+w*.11,yy+1)],PALETTES[metal][4],1)
        c.line([(xx-w*.05,yy+4),(xx-w*.09,yy+9),(xx+w*.04,yy+11)],DARK,1)
    hx,hy=root-w*.72-p.reach*.25,y-4+p.angle*9
    face(c,hx,hy,limit(w/27,.63,1.10),profile['face'],body,metal,accent,p.fold)
    hand,size,angle=gear_mount(profile,hx-w*.14-p.reach*.42,hy+arm*.60,p)
    if kind in ('crab','pod'):
        elbow=(hx+w*.31,min(133,y+7))
        c.segment((root-w*.3,min(133,y+4)),elbow,(w*.22,w*.13),metal)
        c.segment(elbow,hand,(w*.15,3),body,tone=3)
    else:
        c.segment((root-w*.13,top+8),hand,(5,3),metal,tone=1)
    return hand,size,angle,(round(root-w*.53),round(y-3))


def low_profile(c, profile, p, kind):
    w,h=profile['width'],profile['stature']
    spread,hunch,arm,length=profile['stance']
    body,metal,accent=profile['main'],profile['material'],profile['accent']
    x=80+round(p.weight*.62)
    y=limit(132-h*.36+p.drop*.40+p.fold*10,92,132)
    tip=(min(149,x+w+22),min(140,y+11))
    if kind=='rat':
        c.line([(x+9,y+6),(x+24,y+12),tip,(tip[0]+2,tip[1]-5),
                (tip[0]-2,tip[1]-10),(tip[0]-8,tip[1]-10)],INK,5)
        c.line([(x+9,y+4),(x+24,y+10),tip,(tip[0]+1,tip[1]-5),
                (tip[0]-2,tip[1]-10),(tip[0]-8,tip[1]-10)],PALETTES[body][3],2)
        for i in (-1,1):
            toe=(80+i*spread*.64,143)
            knee=(x+i*w*.7,min(135,y+13))
            c.segment((x+i*w*.39,y-2),knee,(5,3),body,tone=2)
            c.segment(knee,(toe[0],140),(3,2),body,tone=3)
            c.line([(toe[0]-4,142),(toe[0]+5,142)],PALETTES[body][4],2)
        c.poly([(x-w,y+6),(x-w*.5,y-15),(x+w*.27,y-20),(x+w*.72,y-10),
                (x+w,y+3),(x+w*.53,y+13),(x-w*.55,y+11)],body,tone=3)
        c.poly([(x-w*.65,y-4),(x-w*.61,y-18),(x-w*.39,y-18),(x-w*.16,y-5)],body,tone=4)
    else:
        c.poly([(x-w*1.2,y+9),(x-w*.46,y-5),(x+w*.5,y-3),(x+w,tip[1]-4),
                (tip[0],tip[1]-9),(tip[0]-4,tip[1]+1),(x+w*.78,tip[1]+3),
                (x+w*.12,143),(x-w*.89,142)],body,tone=2)
        c.poly([(x+w*.46,y),(x+w,y-8),(tip[0]-2,y-8),(x+w*.79,y+8)],accent,tone=2)
        c.line([(x-w*.42,y+4),(x+w*.14,y+7),(tip[0]-3,tip[1]-1)],PALETTES[metal][3],2)
    hx=x-w*.66-p.reach*.16
    hy=y-4+p.angle*6
    face(c,hx,hy,limit(w/29,.48,.88),profile['face'],body,metal,accent,p.fold)
    hand,size,angle=gear_mount(profile,x-w*.38-p.reach*.39,y+arm*.40,p)
    c.segment((x+6,y+4),hand,(4,3),metal,tone=2)
    return hand,size,angle,(round(hx),round(hy+3))


def machine(c, profile, p, wheel):
    w,h=profile['width'],profile['stature']
    spread,hunch,arm,length=profile['stance']
    body,metal,accent=profile['main'],profile['material'],profile['accent']
    root=80+round(p.weight*.78+p.fold*13)
    bridge_y=limit(GROUND-h*.27+p.drop*.46+p.fold*15,99,130)
    top=limit(GROUND-h+hunch*.35+p.drop*.70+p.fold*h*.53,16,102)
    foot=(80-spread*.78,80+spread*.74)
    if wheel:
        for i,xx in enumerate(foot):
            r=round(min(16,10+w*.14-i*4))
            yy=GROUND-r
            c.ring(xx,yy,r,metal,tone=2+i)
            for dx,dy in [(0,r-2),(r-3,0),(0,-r+2),(-r+2,0)]:
                c.line([(xx,yy),(xx+dx,yy+dy)],PALETTES[accent][3],2)
            c.ring(xx,yy,4,metal,tone=3)
    else:
        for i,xx in enumerate((*foot,79)):
            knee=(lerp(root,xx,.75)+(6 if i else -5),min(137,bridge_y+12+i))
            c.segment((root+(-1)**i*w*.45,bridge_y-5),knee,(6,4),body,tone=i%2+1)
            c.segment(knee,(xx,139),(4,2),metal,tone=2)
            c.poly([(xx-5,139),(xx+5,137),(xx+8,143),(xx-7,143)],metal,tone=1+i%2)
            c.oval((knee[0]-4,knee[1]-4,knee[0]+4,knee[1]+4),metal,tone=3)
    pack_feature(c,profile['feature'],root+w*.63,top+15,w,body,accent,p.fold+p.aperture*.20)
    c.poly([(root-w,bridge_y-6),(root-w*.64,bridge_y-13),(root+w*.63,bridge_y-16),
            (root+w,bridge_y-8),(root+w*.72,bridge_y+6),(root-w*.84,bridge_y+8)],metal,tone=2)
    c.line([(root-w*.80,bridge_y-5),(root+w*.63,bridge_y-10)],PALETTES[metal][4],2)
    cap_y=top+7
    for dx in (-w*.64,w*.67):
        frame=(root+dx*.53,cap_y)
        lower=(root+dx,bridge_y-6)
        c.segment(frame,lower,(4,6),body,tone=2)
        c.segment((frame[0]-3,frame[1]),(lower[0]-3,lower[1]),(1,2),metal,tone=4)
    c.poly([(root-w*.68,cap_y+3),(root-w*.60,cap_y-6),(root+w*.25,top-3),
            (root+w*.63,top+2),(root+w*.75,cap_y+7),(root+w*.35,cap_y+11),(root-w*.20,cap_y+10)],
           metal,tone=3)
    face(c,root+w*.10,min(111,cap_y+18),limit(w/38,.53,.91),profile['face'],body,metal,accent,p.fold)
    hand,size,angle=gear_mount(profile,root-w*.53-p.reach,cap_y+(bridge_y-cap_y)*.57+arm*.48,p)
    c.segment((root+w*.17,cap_y+6),hand,(4,3),metal,tone=1)
    c.line([(root+w*.15,cap_y+5),hand],PALETTES[metal][4],1)
    return hand,size,angle,(round(root-w*.17),round(cap_y+15))


def paint(c, profile, pose):
    kind=profile['rig']
    if kind=='walker':
        hand,size,angle,contact=walker(c,profile,pose)
    elif kind in ('rat','eel'):
        hand,size,angle,contact=low_profile(c,profile,pose,kind)
    elif kind=='wing' and profile['stature']>=80:
        hand,size,angle,contact=walker(c,profile,pose,winged=True)
    elif kind in ('wheel','tower'):
        hand,size,angle,contact=machine(c,profile,pose,kind=='wheel')
    else:
        hand,size,angle,contact=beast(c,profile,pose,kind)
    mount=Mount(c,hand,size,angle,profile['material'],profile['accent'])
    release=DEVICES[profile['device']](mount,pose.aperture,pose.charged,pose.loaded)
    return {'release':release, 'contact':contact, 'tether':hand}
