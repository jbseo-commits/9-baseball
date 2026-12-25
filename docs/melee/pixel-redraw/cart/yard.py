import sys; sys.path[:0]=['../cards','../boat-under']
# 큰 문 안쪽 안뜰: 횃불이 켜진 돌벽과 홍예 통로, 닳은 돌바닥
from props import *
K=3; W,H=122,166; U=40; D=16
m=begin(8,(.10,.06,.07),.6); st=mat('stone',(.12,.075,.055),(.26,.17,.12),rough=.8,bump=1.,scale=2.8,dist=.05); arch=mat('arch',(.16,.10,.07),(.32,.22,.15),rough=.8,bump=.8,scale=3,dist=.05); fl=mat('floor',(.11,.075,.06),(.24,.17,.13),rough=.6,bump=.8,scale=3,dist=.04); dk=mat('deep',(.03,.018,.02),(.06,.035,.03),rough=1)
z0=0; cx=.18; R=.86; sp=1.55
hole=lambda x,z:abs(x-cx)<R+.10 and z<sp+math.sqrt(max(0,1-((x-cx)/(R+.10))**2))*(R+.10)
box((0,3.2,2),(9,.2,6),dk); wall(st,1.0,-2.4,2.6,0,4.4,.56,.27,hole)
for i in range(13): a=math.pi*(i+.5)/13; box((cx+(R+.12)*math.cos(a),.90,sp+(R+.12)*math.sin(a)),(.20,.30,.25),arch,(0,-a+math.pi/2,0),b=.03)
for s in (-1,1):
    for i in range(6): box((cx+s*(R+.12),.90,.13+i*.26),(.26,.30,.235),arch,b=.03)
wall(mat('far',(.07,.04,.035),(.15,.09,.07),rough=.9,bump=.9,scale=3,dist=.05),2.6,-1.6,2.,0,3.2,.44,.22); box((cx,2.45,.5),(.42,.12,1.0),m['wood'],b=.01); [box((cx,2.38,z),(.44,.03,.05),m['iron'],b=0) for z in (.25,.75)]
y=-2.6
while y<2.4:
    x=-3.2+random.uniform(-.3,0)
    while x<3.2: w=random.uniform(.42,.66); box((x+w/2,y+.17,-.06+random.uniform(-.012,.012)),(w-.025,.325,.12),fl,b=.025); x+=w
    y+=.35
for x in (-.98,1.34): 
    tube([(x,.80,2.0),(x,.62,2.02),(x,.60,2.16)],.028,m['iron']); lathe([(.03,0),(.10,.06),(.115,.14)],m['iron'],(x,.60,2.14),14); o=lathe([(0,0),(.075,.05),(.085,.12),(.05,.24),(.012,.36)],m['hot'],(x,.60,2.25),14); lamp('POINT',(x,.45,2.46),34,(1,.46,.15),.10)
lamp('POINT',(cx+.5,1.75,1.9),40,(1,.5,.2),.2); lamp('AREA',(-1.0,-3,3.2),70,(1,.6,.32),1.5,(0,.8,1)); lamp('AREA',(-3.4,-2,2.0),30,(.4,.55,1),1,(0,.6,.6))
h=5.0; finish('yard',W,H,(0,-D,1.9+D*.10),(0,.6,1.62),36*D*U/W*1.02,30,k=K,exposure=.35)
