"""Pixel drawings and independent pose keys for the six representative enemies."""
from math import sin, cos, pi

from draw import INK, DARK, PALETTES, joints, lerp


def rivets(c, points, metal='bronze'):
    for x,y in points:
        c.dot(x,y,INK,3)
        c.dot(x,y,PALETTES[metal][3])


def tabs(c, pts, tone='wine'):
    for x,y in pts:
        c.poly([(x,y),(x+5,y+1),(x+3,y+8),(x-1,y+6)], tone, tone=1)


def bell(c, p, phase):
    lean, dip, aim, ext, fold = p
    a, b, f = round(lean), round(dip), fold
    # Two wheel hubs stay planted as the suspended mass swings and the chassis sinks.
    deck = 118 + round(9*f + b*.38)
    for x,y,r in [(106,125+round(f*3),16),(56,127+round(f*3),14)]:
        c.oval((x-r,y-r,x+r,min(143,y+r)), 'iron', tone=1)
        c.ring(x,y,r-3,'brown',tone=3)
        for j in range(6):
            ang = j*pi/3
            c.line([(x,y),(x+cos(ang)*(r-4),y+sin(ang)*(r-4))], '#a0795d', 2)
        c.ring(x,y,4,'bronze',tone=3)
    c.poly([(38,deck-7),(108,deck-12),(133,deck-7),(127,deck+7),(89,deck+11),(39,deck+7),(26,deck)],
           'brown', tone=2)
    c.line([(38,deck-3),(104,deck-7),(129,deck-4)], '#bd9173',2)
    for x in [39,59,100,122]:
        c.poly([(x,deck-6),(x+5,deck-6),(x+6,deck+6),(x+1,deck+7)], 'iron', tone=2)
    # Under the cap, both struts are drawn to their own joints during the drop.
    crown = (77+a, 33+b+round(39*f))
    hx,hy = crown
    strut_l = (hx-17,hy+2)
    strut_r = (hx+26,hy-2)
    c.segment((42,deck-6),strut_l,(5,4),'brown',tone=3)
    c.segment((117,deck-7),strut_r,(7,4),'brown',tone=2)
    c.segment(strut_l,strut_r,(5,5),'iron',tone=3)
    shoulder_y = min(deck-16,hy+26)
    c.poly([(hx+20,hy+1),(hx+26,hy-1),(hx+31,shoulder_y),(112,deck-9),
            (107,deck-12),(hx+26,shoulder_y)],'brown',tone=1)
    c.line([(hx+25,hy+10),(hx+28,shoulder_y),(109,deck-12)],'#916d57',2)
    c.poly([(hx-19,hy+4),(hx-16,hy+5),(45,deck-12),(43,deck-12),(46,deck-44)],'iron',tone=2)
    for y in range(hy+20,deck-11,14):
        x=lerp(hx-18,45,(y-hy)/max(1,deck-hy))
        c.line([(x-5,y),(x+3,y-2)],'#a28467',2)
        c.dot(x-2,y-2,'#cfaa7e')
    c.poly([(42,deck-6),(55,deck-17),(98,deck-20),(116,deck-11),(105,deck-6),(52,deck-1)],'iron',tone=1)
    c.line([(49,deck-8),(59,deck-14),(96,deck-16),(107,deck-11)],'#82756c')
    for dx in (0,1,2):
        c.line([(57+dx*6,deck-5),(50+dx*6,deck+4)],'#9d724f')
    c.line([(87,deck+5),(117,deck+2),(126,deck-1)],'#302a29',2)
    c.poly([(hx-25,hy+3),(hx-19,hy-10),(hx-11,hy-12),(hx-7,hy-20),(hx+1,hy-22),(hx+6,hy-16),
            (hx+22,hy-12),(hx+32,hy-5),(hx+25,hy+3),(hx+8,hy+7)], 'bronze', tone=2)
    c.poly([(hx-19,hy-4),(hx-9,hy-8),(hx+4,hy-8),(hx+13,hy-4),
            (hx+23,hy-5),(hx+24,hy-1),(hx+9,hy+2),(hx-7,hy+3)],'iron',tone=1)
    c.line([(hx-18,hy-8),(hx-6,hy-13),(hx+9,hy-12),(hx+21,hy-9)], '#d3a674',2)
    c.line([(hx-8,hy-12),(hx-4,hy-17),(hx+1,hy-18)],'#e6bb86')
    rivets(c, [(hx-8,hy-4),(hx+7,hy-4),(hx-1,hy)])
    c.poly([(hx-6,hy+5),(hx+2,hy+7),(hx+6,hy+16),(hx+2,hy+19),(hx-5,hy+14)],'bronze',tone=3)
    rivets(c,[(hx-15,hy-4),(hx+21,hy-4),(43,deck),(117,deck-2)])
    c.poly([(hx+17,hy+5),(hx+27,hy+3),(111,deck-13),(101,deck-10),(98,deck-23),(93,deck-11)],
           'wine', tone=1)
    tabs(c,[(97,deck-15),(105,deck-15),(111,deck-18)])
    dx = round(aim + a*.45)
    if phase == 1:
        x,y = hx+dx-6, hy+7
        c.segment((hx-4,hy),(x,y+11),(2,2),'iron')
        c.poly([(x-7,y),(x+7,y),(x+13,y+9),(x+15,y+25),(x+24,y+41),(x+13,y+46),
                (x-21,y+46),(x-30,y+40),(x-19,y+28),(x-15,y+11)], 'bronze', tone=3)
        c.poly([(x+6,y+2),(x+12,y+11),(x+13,y+23),(x+23,y+40),(x+10,y+41),
                (x+3,y+27),(x+6,y+17)],'bronze',tone=1,outline=None)
        c.poly([(x-9,y+5),(x-5,y+8),(x-10,y+22),(x-18,y+33),(x-21,y+35),
                (x-13,y+19)],'bronze',tone=4,outline=None)
        c.poly([(x-30,y+40),(x-13,y+35),(x+12,y+35),(x+24,y+41),(x+12,y+47),
                (x-14,y+47),(x-26,y+45)], 'iron', tone=0)
        c.line([(x-24,y+42),(x-11,y+44),(x+11,y+44),(x+18,y+42)], '#c38758',2)
        for t in (14,20,30):
            c.line([(x-15-t//6,y+t),(x-8,y+t+2),(x+9,y+t+2)], '#694538')
        c.line([(x-5,y+5),(x-9,y+14),(x-7,y+19),(x-13,y+27),(x-12,y+32)], INK,2)
        c.dot(x-15,y+33,'#e4a16d',2)
        c.line([(x-5,y+11),(x+5,y+12),(x+11,y+10)],'#bb8460',1)
        c.line([(x-24,y+38),(x-11,y+36),(x+10,y+36),(x+20,y+39)],'#d2a06c')
        for xx,yy in [(-18,25),(-14,29),(7,29),(11,31),(-2,39)]:
            c.dot(x+xx,y+yy,'#684238')
        hammer = (x-29+round(ext*9),y+32-round(ext*19))
        c.segment((45,deck-10),hammer,(2,2),'iron',tone=2)
        c.poly([(hammer[0]-3,hammer[1]-6),(hammer[0]+5,hammer[1]-7),(hammer[0]+8,hammer[1]+4),
                (hammer[0]-4,hammer[1]+5)], 'iron', tone=3)
        return {'release': (x-24,y+42), 'contact': (x-13,y+23)}
    opening = max(.0, min(1,ext))
    y = min(deck-28,hy+19)
    x = hx-5+dx
    for side in (-1,1):
        s = side*(8+round(9*opening))
        c.poly([(x+s,y-10),(x+s+11*side,y-8),(x+s+14*side,y+12),
               (x+s+3*side,y+17),(x+s-6*side,y+13)], 'bronze', tone=2)
        c.line([(x+s,y-6),(x+s+9*side,y-5),(x+s+10*side,y+10)], '#d7a376')
    c.poly([(x-8,y-14),(x+9,y-12),(x+12,y+11),(x+4,y+19),(x-13,y+15),(x-14,y+1)], 'iron', tone=1)
    mouth=(x-18-round(8*opening),y+26)
    c.poly([(x-4,y-6),(x+8,y),(x+3,y+15),(mouth[0]+11,mouth[1]+7),(mouth[0]-8,mouth[1]),
            (mouth[0]-4,mouth[1]-11),(x-12,y+3)], 'bronze', tone=3)
    c.oval((mouth[0]-9,mouth[1]-5,mouth[0]+10,mouth[1]+6),'iron',tone=0)
    c.line([(mouth[0]-6,mouth[1]),(mouth[0]+7,mouth[1]+3)], '#daa067',2)
    return {'release': mouth, 'contact': (x-5,y+1)}


def kite(c, p):
    lean,dip,aim,ext,bend=p
    dx,dy=round(lean),round(dip)
    shoulder=(81+dx,76+dy)
    sx,sy=shoulder
    spread=round(35*ext)
    # Front and rear sail spars have separate travel. Cut corners and two ragged tails stay identifiable folded.
    front=(max(13,sx-34-spread//2),sy-26+round(aim))
    rear=(min(151,sx+35+spread//2),sy-25-round(aim*.55))
    peak=(sx+4,sy-34-round(ext*8))
    tail=(sx+10,sy-1)
    c.poly([peak,rear,(rear[0]-7,rear[1]+17),(sx+25,sy-1),(sx+40,sy+22),(sx+27,sy+15),
            (sx+19,sy+19),tail],'slate',tone=3)
    c.poly([front,peak,tail,(sx-18,sy+6),(sx-15,sy-8),(front[0]+8,front[1]+18)],'linen',tone=3)
    c.line([front,peak,rear],'#c1b196',2)
    c.line([front,(sx-7,sy-26),tail,(sx+22,sy-22),rear],'#746e65',1)
    c.line([peak,(sx+8,sy-15),tail],'#b9865c',2)
    c.line([(front[0]+5,front[1]+12),(sx-8,sy-24),(sx+6,sy-10)],'#d0b49a')
    c.line([(rear[0]-8,rear[1]+9),(sx+23,sy-20),(sx+12,sy-7)],'#919d91')
    for x,y in (front,rear,peak):
        rivets(c,[(x-1,y)])
    calf_y=min(143,sy+40+round(18*bend))
    hip=(sx+8,sy+16)
    joints(c,'slate',hip,(sx+18+round(3*ext),min(135,sy+28)),(sx+23,calf_y),heel_width=7,dark=True)
    joints(c,'ash',(sx+4,sy+12),(sx-10+round(14*bend),min(134,sy+24)),(sx+1,calf_y),heel_width=8)
    c.poly([(sx-12,sy-5),(sx+7,sy-8),(sx+15,sy+1),(sx+16,sy+16),(sx+4,sy+21),
            (sx-7,sy+14),(sx-11,sy+3)], 'slate',tone=2)
    c.poly([(sx-11,sy+5),(sx+11,sy+12),(sx+12,sy+18),(sx-8,sy+13)], 'brown',tone=2)
    c.line([(sx-3,sy-6),(sx+5,sy+12)], '#bf9c72',3)
    c.poly([(sx-8,sy+5),(sx-1,sy+1),(sx+11,sy+7),(sx+9,sy+12),(sx-4,sy+10)],'iron',tone=2)
    c.line([(sx-7,sy+6),(sx,sy+3),(sx+6,sy+6)],'#9a9c86')
    for vx,vy in [(sx-10,sy+6),(sx+3,sy+15),(sx+15,sy+10)]:
        c.dot(vx,vy,'#d6b28a')
    c.line([(front[0]+3,front[1]+7),(sx-18,sy-22),(sx+2,sy-14)],'#8f7967',2)
    c.line([(rear[0]-10,rear[1]+8),(sx+28,sy-15),(sx+18,sy-8)],'#aab6a0')
    c.poly([(sx+13,sy-4),(sx+24,sy-7),(sx+35,sy+1),(sx+30,sy+3),(sx+37,sy+8),
            (sx+26,sy+9),(sx+15,sy+4)],'wine',tone=2)
    head_y=sy-16+round(8*bend)
    c.poly([(sx-12,head_y-8),(sx+1,head_y-10),(sx+6,head_y-3),(sx+4,head_y+10),
            (sx-8,head_y+9),(sx-16,head_y+5),(sx-16,head_y-3)],'ash',tone=2)
    c.poly([(sx-16,head_y-1),(sx-6,head_y-2),(sx-3,head_y+3),(sx-10,head_y+5),
            (sx-17,head_y+4)], 'bronze',tone=3)
    c.line([(sx-16,head_y+1),(sx-9,head_y+1)], '#e7d5b6',2)
    wrist=(sx-18-round(12*ext),sy+11+round(aim*.4))
    elbow=(sx-12,sy+9+round(aim*.15))
    c.segment((sx-5,sy),elbow,(5,4),'slate',tone=3)
    c.segment(elbow,wrist,(4,3),'linen',tone=2)
    c.poly([(wrist[0]-6,wrist[1]+4),(wrist[0]+1,wrist[1]-2),(wrist[0]+6,wrist[1]),
            (wrist[0]+1,wrist[1]+7)],'iron',tone=2)
    c.line([tail,(sx+6,sy+17),(wrist[0]+4,wrist[1]+2)],'#a79275')
    return {'release': (wrist[0]-5,wrist[1]+4), 'contact': (sx-1,sy+11)}


def reel(c,p,*, free=False):
    lean,dip,aim,ext,fold=p
    dx,dy=round(lean),round(dip)
    x,y=78+dx,64+dy
    brace=round(ext*8)
    hip=(x+3-brace//2,min(122,y+29))
    joints(c,'ash',(hip[0]+7,hip[1]),(98+dx//2+brace,min(133,y+46+brace)),(94,143),dark=True)
    joints(c,'brown',hip,(66-brace-round(fold*6),min(134,y+48+brace)),(70,143),heel_width=11)
    tail_y=min(104,y+24)
    c.poly([(x+9,y-4),(x+16,y-4),(x+25,tail_y+5),(x+27,tail_y+17),
            (x+18,tail_y+14),(x+22,tail_y+24),(x+9,tail_y+18),(x+3,tail_y-3)],'wine',tone=1)
    c.line([(x+13,y+3),(x+16,tail_y),(x+22,tail_y+13)],'#b4786a',2)
    c.poly([(x-9,y-12),(x+7,y-14),(x+17,y-3),(x+12,y+14),(x+19,min(132,y+44)),
            (x+10,min(136,y+49)),(x+3,min(130,y+36)),(x-8,min(134,y+45)),(x-14,min(129,y+36)),
            (x-11,y+14)],'ash',tone=2)
    c.line([(x-8,y-5),(x-8,y+13),(x-10,min(129,y+33)),(x-6,min(132,y+38))],'#a28b85',2)
    c.line([(x+6,y+17),(x+10,min(125,y+29)),(x+15,min(134,y+41))],'#37313a',2)
    for dx in (-6,0,6):
        c.line([(x+dx,y+25),(x+dx+2,min(132,y+37)),(x+dx-2,min(136,y+42))],'#45333d',2)
    c.poly([(x-8,y-12),(x-3,y-7),(x+10,y-2),(x+7,y+11),(x-2,y+11),
            (x-3,y+1),(x-12,y-7)],'iron',tone=2)
    c.line([(x-8,y-9),(x-2,y-5),(x+7,y-1)],'#b39b94',2)
    c.line([(x-5,y+1),(x,y+5),(x+7,y+5)],'#a89486')
    c.poly([(x-13,y+12),(x+11,y+8),(x+15,y+14),(x-12,y+19)],'brown',tone=3)
    c.poly([(x-7,y+13),(x,y+11),(x+2,y+16),(x-4,y+19)],'bronze',tone=3)
    back=(x+22,min(124,y+2))
    c.segment((x+6,y-13),(back[0]+5,min(135,back[1]+22)),(4,5),'iron',tone=1)
    c.ring(*back,16,'iron',tone=2)
    c.ring(*back,13,'bronze',tone=3)
    for j in range(6):
        ang=j*pi/3+ext*.9
        c.line([back,(back[0]+cos(ang)*10,back[1]+sin(ang)*10)],'#977b5e',2)
    c.ring(*back,4,'iron',tone=3)
    crank=(back[0]+19,back[1]-11+round(ext*9))
    rear_elbow=(back[0]+10,back[1]+6+round(4*ext))
    c.segment((x+11,y+2),rear_elbow,(5,4),'ash',tone=2)
    c.segment(rear_elbow,crank,(4,3),'iron',tone=2)
    c.segment(back,crank,(2,2),'iron',tone=3)
    c.oval((crank[0]-4,crank[1]-3,crank[0]+4,crank[1]+4),'brown',tone=3)
    c.line([(crank[0]-3,crank[1]-2),(crank[0]+1,crank[1]-3)],'#d0a282',1)
    hy=y-25+round(fold*11)
    c.poly([(x-15,hy-12),(x-3,hy-15),(x+4,hy-8),(x+2,hy+3),(x+10,hy+10),(x+3,hy+16),
            (x-7,hy+12),(x-9,hy+4),(x-20,hy+3),(x-19,hy-5)], 'ash',tone=2)
    c.poly([(x-15,hy-9),(x-9,hy-6),(x-7,hy+3),(x-15,hy+9),(x-24,hy+1),(x-20,hy-4)],'iron',tone=2)
    c.line([(x-20,hy-1),(x-14,hy-2)],'#e0c6a5',2)
    c.line([(x-4,hy-9),(x+1,hy-5),(x-1,hy+5)],'#88757c')
    c.line([(x-17,hy+1),(x-11,hy+2),(x-9,hy+7)],'#928174')
    c.dot(x-11,hy+3,DARK,2)
    c.poly([(x-3,hy+10),(x+6,hy+8),(x+16,hy+19),(x+12,hy+22),(x+17,hy+26),
            (x+6,hy+22)], 'wine',tone=2)
    fore=(x-24-round(ext*18),min(130,y+18+round(aim)))
    elbow=(x-18,y+14+round(aim*.55))
    c.segment((x-7,y-3),elbow,(7,5),'ash')
    c.segment(elbow,fore,(5,3),'iron',tone=3)
    for q in (.18,.42,.69):
        c.dot(lerp(elbow[0],fore[0],q),lerp(elbow[1],fore[1],q)-2,'#b9a29a')
    c.oval((fore[0]-4,fore[1]-4,fore[0]+3,fore[1]+3),'brown',tone=2)
    c.line([(back[0]-13,back[1]+5),(x+4,y+16),fore],'#a68f69',2)
    if not free:
        c.poly([(fore[0]-7,fore[1]-2),(fore[0]-9,fore[1]+4),(fore[0]-4,fore[1]+10),
                (fore[0]+1,fore[1]+6),(fore[0]-5,fore[1]+6),(fore[0]-6,fore[1]+2)],'bronze',tone=3)
    return {'release': (fore[0]-7,fore[1]+3), 'tether': fore, 'contact': (x-9,y+6)}


def kiln(c,p):
    lean,dip,aim,ext,fold=p
    dx,dy=round(lean),round(dip)
    x,y=80+dx,min(125,110+dy)
    # Rear leg, hooked tail, and two chipped clay plates under separate balance keys.
    c.poly([(x+17,y-5),(x+29,y-18),(x+40,y-25+round(aim)),(x+47,y-22+round(aim)),
            (x+58,y-32+round(aim)),(x+56,y-24+round(aim)),(x+48,y-17+round(aim)),
            (x+32,y-10),(x+24,y+4)],'clay',tone=2)
    for px,py in [(x+31,y-14),(x+40,y-20+round(aim)),(x+52,y-22+round(aim))]:
        c.line([(px-1,py-3),(px+1,py+1)],'#4a2b31')
    for hx,hy,foot in [(x+15,y+6,(113,142)),(x-15,y+6,(62,142)),
                       (x+17,y+13,(103,143)),(x-16,y+11,(55,143))]:
        knee=(lerp(hx,foot[0],.55)-round(4*fold),min(137,hy+12))
        c.segment((hx,hy),knee,(5,3),'brown')
        c.segment(knee,(foot[0]+3,foot[1]-2),(3,2),'clay',tone=1)
        c.poly([(foot[0]+4,foot[1]-5),(foot[0]+6,foot[1]),(foot[0]-7,foot[1]),
                (foot[0]-5,foot[1]-3),(foot[0],foot[1]-3)],'brown',tone=3)
    c.poly([(x-29,y+8),(x-24,y-14),(x-12,y-22),(x-1,y-28),(x+16,y-27),(x+25,y-17),
            (x+27,y+1),(x+21,y+15),(x-2,y+18),(x-20,y+16)],'clay',tone=2)
    c.poly([(x-23,y-10),(x-20,y-19),(x-10,y-23),(x-5,y-31),(x+4,y-29),(x+11,y-22),
            (x+6,y-10),(x-8,y-5),(x-19,y-3)],'clay',tone=3)
    c.poly([(x+11,y-22),(x+18,y-29),(x+25,y-20),(x+23,y-11),(x+17,y-4),(x+8,y-6)],'clay',tone=3)
    for a,b in [(-15,-17),(4,-21),(18,-18),(-9,6),(10,4),(18,5)]:
        c.line([(x+a,y+b),(x+a-3,y+b+4),(x+a+1,y+b+6)],'#593a3b')
        c.dot(x+a-1,y+b-2,'#d19770')
    c.line([(x-19,y-4),(x-9,y-9),(x+5,y-11),(x+15,y-12)],'#e9a475',2)
    c.oval((x-13,y-29,x+7,y-17),'clay',tone=4)
    c.oval((x-10,y-27,x+3,y-21),'iron',tone=0)
    c.line([(x-9,y-24),(x-6,y-22),(x+2,y-23)],'#82504b')
    c.poly([(x-20,y+1),(x-9,y+1),(x-6,y-2),(x+13,y-5),(x+22,y-9),(x+24,y-4),
            (x+16,y+2),(x+2,y+5),(x-7,y+9),(x-18,y+8)],'clay',tone=1)
    c.line([(x-18,y+3),(x-10,y+3),(x-4,y),(x+5,y-1),(x+13,y-3)],'#d29069')
    for j in range(3):
        c.line([(x-6+j*6,y+10-j),(x-2+j*6,y+8-j),(x+j*6,y+9-j)],'#bb856a')
    hx=x-24-round(ext*9); hy=min(133,y+5+round(aim*.44))
    c.poly([(hx-16,hy+1),(hx-12,hy-9),(hx-4,hy-13),(hx+7,hy-9),(hx+11,hy-4),
            (hx+7,hy+7),(hx-3,hy+10),(hx-14,hy+6)],'brown',tone=2)
    c.poly([(hx-9,hy-12),(hx-6,hy-17),(hx-1,hy-9),(hx-3,hy-4)],'clay',tone=3)
    c.line([(hx-14,hy+3),(hx-9,hy+4),(hx-6,hy+3)],'#1d171c',2)
    c.dot(hx-9,hy-3,'#f0c583',2)
    return {'release': (hx-16,hy+3), 'contact': (x-14,y-11)}


def script(c,p):
    lean,dip,aim,ext,fold=p
    x,y=78+round(lean),min(111,73+round(dip))
    hip=(x+6,min(126,y+34))
    joints(c,'ash',(hip[0]+10,hip[1]),(97,min(136,y+46)),(93,143),dark=True)
    joints(c,'brown',hip,(70,min(135,y+42)),(73,143))
    c.poly([(x-19,y-8),(x-8,y-17),(x+10,y-12),(x+24,y+5),(x+18,y+19),(x+26,min(140,y+58)),
            (x+11,min(140,y+61)),(x+3,min(138,y+52)),(x-13,min(136,y+50)),(x-10,y+25),(x-12,y+18)],
           'slate',tone=2)
    c.line([(x-17,y-5),(x-6,y-12),(x+6,y-7),(x+18,y+6)],'#a89987',2)
    c.line([(x+17,y+18),(x+16,min(139,y+43)),(x+21,min(139,y+55))],'#908779',1)
    c.line([(x+2,y+25),(x+1,min(133,y+44)),(x-6,min(133,y+48))],'#192623',2)
    c.poly([(x-13,y-4),(x-2,y-9),(x+9,y-4),(x+15,y+4),(x+8,y+10),(x-7,y+8)],
           'slate',tone=3)
    c.line([(x-11,y+1),(x-2,y-4),(x+5,y-2),(x+13,y+5)],'#a79a84',2)
    c.line([(x+7,y+12),(x+15,y+14),(x+15,y+20),(x+5,y+19)],'#342e35',2)
    for sx,sy in [(x+10,y+20),(x+15,y+23),(x+10,y+27)]:
        if sy<135:
            c.poly([(sx-3,sy-3),(sx+3,sy-4),(sx+5,sy+2),(sx+4,sy+7),(sx-3,sy+6)],'linen',tone=2)
            c.dot(sx-1,sy-2,'#d1b896')
    c.poly([(x-10,y+9),(x+8,y+13),(x+5,min(135,y+43)),(x+1,min(136,y+48)),
            (x-6,min(135,y+43))],'linen',tone=3)
    for z in (17,22,27,34):
        if y+z<135:
            c.line([(x-6,y+z),(x-2,y+z+1),(x+3,y+z)],'#6f5650')
    hx=x-20-round(ext*7); hy=y-7+round(fold*8)
    c.poly([(hx-16,hy-5),(hx-9,hy-14),(hx+1,hy-16),(hx+9,hy-6),(hx+12,hy+12),
            (hx-2,hy+14),(hx-15,hy+9),(hx-18,hy+2)],'slate',tone=2)
    c.poly([(hx-14,hy-3),(hx-3,hy-7),(hx+1,hy-1),(hx-3,hy+9),(hx-13,hy+9)],'bone',tone=2)
    c.line([(hx-15,hy),(hx-8,hy-1)],'#332831',2)
    c.dot(hx-12,hy-1,'#dbc3a3')
    c.line([(hx-13,hy-6),(hx-7,hy-10),(hx-1,hy-11),(hx+5,hy-4)],'#b1a68d',2)
    c.line([(hx+1,hy),(hx+8,hy+9),(hx+8,hy+13)],'#202a2c',2)
    staff=(x+27,y-14+round(aim*.33))
    sx,sy=staff
    c.segment((x+13,min(139,y+55)),(sx,sy-24),(2,2),'brown',tone=3)
    c.line([(sx-4,sy-17),(sx-4,sy-22),(sx+3,sy-24),(sx+7,sy-17)],'#b19975',2)
    c.poly([(sx-8,sy-17),(sx+8,sy-17),(sx+10,sy-12),(sx+8,sy+17),(sx-6,sy+18),(sx-9,sy+11)],
           'iron',tone=2)
    c.poly([(sx-5,sy-9),(sx+5,sy-10),(sx+6,sy+11),(sx-4,sy+12)],'bronze',tone=4)
    c.line([(sx,sy-10),(sx+1,sy+12)],'#644337',2)
    c.dot(sx-4,sy-8,'#ffca89',2)
    stamp=(x-28-round(ext*12),min(135,y+25+round(aim)))
    elbow=(x-17,y+16+round(aim*.44))
    c.segment((x-9,y+3),elbow,(7,5),'slate',tone=3)
    c.segment(elbow,stamp,(5,3),'linen')
    c.segment((stamp[0]-4,stamp[1]-3),(stamp[0]+1,stamp[1]+4),(4,4),'brown')
    c.poly([(stamp[0]-12,stamp[1]+2),(stamp[0]+4,stamp[1]+2),(stamp[0]+6,stamp[1]+5),
            (stamp[0]+3,stamp[1]+8),(stamp[0]-10,stamp[1]+8)],'bronze',tone=2)
    return {'release': (stamp[0]-5,stamp[1]+7), 'contact': (x-8,y+16)}


def glass(c,p):
    lean,dip,aim,ext,fold=p
    x,y=82+round(lean),min(112,69+round(dip))
    twist=round(ext*9)
    hip=(x+2+twist//2,min(126,y+32))
    joints(c,'slate',(hip[0]+7,hip[1]),(95+twist,min(134,y+49-twist//3)),(95,143),dark=True)
    joints(c,'ash',hip,(66-twist+round(6*fold),min(133,y+42+twist)),(70,143),heel_width=11)
    flare=min(126,y+31)
    c.poly([(x+14,y-5),(x+21,y-2),(x+28,flare-9),(x+25,flare+5),
            (x+17,flare+9),(x+10,flare+3),(x+14,y+13)],'slate',tone=1)
    c.line([(x+19,y+5),(x+22,flare-3),(x+19,flare+4)],'#677b70',2)
    c.poly([(x-15,y-16),(x+2,y-18),(x+23,y-5),(x+21,y+16),(x+14,min(133,y+38)),
            (x-1,min(132,y+39)),(x-7,y+22),(x-15,y+17),(x-18,y-4)],'slate',tone=2)
    c.poly([(x+7,y-10),(x+16,y-12),(x+25,y-5),(x+22,y+6),(x+14,y+11),(x+8,y+6)],
           'iron',tone=2)
    c.line([(x+10,y-8),(x+16,y-8),(x+22,y-4)],'#aea095',2)
    c.line([(x-9,y+12),(x-3,y+15),(x+13,y+14),(x+13,y+17),(x-5,y+20)],'#9b8f82')
    c.line([(x-1,y+23),(x-2,min(141,y+35)),(x+1,min(142,y+42))],'#29272d',2)
    c.poly([(x-15,y+6),(x+17,y+4),(x+16,y+8),(x-16,y+12)],'bronze',tone=2)
    c.poly([(x+15,y+19),(x+24,y+16),(x+27,y+26),(x+26,y+34),(x+14,y+33)],'brown',tone=2)
    c.line([(x+16,y+21),(x+22,y+20),(x+25,y+24)],'#ad8c69')
    c.dot(x+20,y+26,'#e0b484',2)
    c.segment((x+14,y-7),(x+21,min(136,y+44)),(3,3),'iron',tone=2)
    for tx,ty in [(x+11,y+1),(x+12,y+16),(x+17,min(131,y+28)),(x-12,y+14)]:
        rivets(c,[(tx,ty)])
    hl=(x+12,y-25+round(4*ext)+round(fold*8))
    hx,hy=hl
    c.poly([(hx-13,hy-11),(hx+3,hy-14),(hx+12,hy-6),(hx+12,hy+3),(hx+6,hy+12),
            (hx-8,hy+12),(hx-13,hy+4)],'iron',tone=3)
    c.line([(hx-10,hy-7),(hx-2,hy-10),(hx+7,hy-6)],'#ada19c',2)
    c.poly([(hx-13,hy-1),(hx-3,hy-1),(hx-7,hy+8),(hx-15,hy+7)],'bronze',tone=2)
    c.dot(hx-12,hy+2,'#dbc998',2)
    c.line([(hx-7,hy+4),(hx-2,hy+7),(hx+7,hy+4)],'#27282d',2)
    c.dot(hx+4,hy-3,'#aa988a',3)
    # Box is carried across one shoulder, with fold-out reflector and a visible mechanical shutter.
    bx=x-22-round(ext*10)
    by=y-7+round(aim)
    near_elbow=(x-15-round(9*ext),min(133,y+10+round(aim*.38)))
    rear_elbow=(x+8+round(4*ext),min(132,y+11+round(aim*.2)))
    c.segment((x-5,y+1),near_elbow,(7,5),'slate',tone=3)
    c.segment(near_elbow,(bx-7,by+9),(5,4),'linen',tone=2)
    c.segment((x+8,y-5),rear_elbow,(7,5),'iron',tone=2)
    c.segment(rear_elbow,(bx+13,by+12),(5,4),'iron',tone=3)
    c.line([(near_elbow[0]-2,near_elbow[1]),(bx-8,by+8)],'#c4ac8f',2)
    c.poly([(bx-18,by-14),(bx+5,by-23),(bx+20,by-16),(bx+20,by+13),
            (bx-7,by+21),(bx-18,by+13)],'bronze',tone=2)
    c.poly([(bx-14,by-11),(bx+4,by-19),(bx+4,by+12),(bx-14,by+17)],'iron',tone=0)
    aperture=(bx-14-round(6*ext),by+2)
    aw,ah=aperture
    c.poly([(aw,ah),(aw+7,ah-11),(aw+17,ah-8),(aw+17,ah+6),(aw+8,ah+11)],'jade',tone=3)
    c.poly([(aw+1,ah),(aw+8,ah-8),(aw+13,ah-7),(aw+8,ah+1),(aw+6,ah+7)],
           'jade',tone=4,outline=None)
    c.line([(aw+6,ah+7),(aw+8,ah+1),(aw+16,ah+5)],'#376263')
    gap=round(9*ext)
    c.line([(bx-14,by-12),(bx-11,by-12+gap),(bx-7,by-8+gap)],'#d2a36f',2)
    c.line([(bx+7,by-17),(bx+16,by-13),(bx+16,by+10),(bx+8,by+13)],'#b78a67',2)
    rivets(c,[(bx+10,by-12),(bx+10,by+9)])
    return {'release': (aw,ah), 'contact': (x-7,y+13)}
