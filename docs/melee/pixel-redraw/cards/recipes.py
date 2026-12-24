# 카드마다 쓰는 색 테마와 마무리
from pixel import *
SHARED1=dict(advanceWedge=dict(th='dusk'),bloodPrice=dict(th='red'),cleave=dict(th='red',over=lambda a:sparks(a,64,46,26,-1.4,1.1,40,2)),crossCurrent=dict(th='teal'),crossCut=dict(th='gold',over=lambda a:sparks(a,64,47,22,-1.5,1.2,34,5)),edgeBurst=dict(th='night'),foldedRow=dict(th='gold'),
 gatherEdge=dict(th='night',warm=.16,over=lambda a:sparks(a,73,30,44,.9,.5,40,3)),ironNerve=dict(th='red'),laneProbe=dict(th='dusk',gl=(64,30,50)),lastWord=dict(th='red'))
def steam(pts,cs):
    def f(a):
        for P,w,c in pts: m,t,_=a.stroke(spl(P,14),w,.25,.5); a.put(m&~((a.X+2*a.Y)%5==0),0,c)
    return f
SHARED2=dict(overlapBrace=dict(th='dusk'),pivotStep=dict(th='teal',over=lambda a:star(a,64,45,7,'fbffff','7fe0ea')),quickCut=dict(th='night'),readyBreath=dict(th='night',over=steam([([(98,32),(104,25),(100,18),(108,10),(105,2)],1.6,'8fb4c4'),([(101,31),(110,27),(110,20),(118,13)],1.1,'56789a')],0)),
 scarReading=dict(th='dusk'),slashRelay=dict(th='night'),sleeveSeal=dict(th='night'),storeStrength=dict(th='night'),tideTurn=dict(th='teal'),woundCut=dict(th='red',smooth=2))
HERO=dict(heroNotch=dict(th='red'),heroOath=dict(th='dusk'),heroRelease=dict(th='red'),heroScar=dict(th='red'),heroSheathe=dict(th='night',over=lambda a:star(a,44,33,8,'ffffff','ffc0a0')),heroWhirl=dict(th='red'), **{'ironPoint-rip':dict(th='night'),'ironPoint-crush':dict(th='night')},knifeBridge=dict(th='night',over=lambda a:sparks(a,64,40,26,-1.5,1.1,34,6,'f4feff a8e4f4 5aa0d0 2f5a90')),midnightSteel=dict(th='night',over=lambda a:sparks(a,70,42,40,-1.4,1.0,40,7)),pursuitBeat=dict(th='dusk'),redLine=dict(th='red'),
 scarfBreak=dict(th='red'),**{'scarfBreak-breach':dict(th='red')},stepGuard=dict(th='dusk',over=lambda a:sparks(a,80,34,30,-.3,1.0,34,8)),ironMark=dict(th='night'),ironSting=dict(th='night'),redFlank=dict(th='dusk',over=lambda a:sparks(a,62,46,34,-.9,.8,40,9)),redPursuit=dict(th='red'),
 **{'scarfBreak-tempo':dict(th='dusk',rp=dict(water='07101f 0d1c34 163050 24507a 3c80a0 6fbcc4'))})
HERO_PEOPLE=[('finisher-cinematic-v1/hero.webp',(128,8,384,200),'heroFocus',60),
 ('finisher-cinematic-v1/hero.webp',(210,262,466,454),'heroLunge',60),
 ('finisher-cinematic-v1/hero.webp',(384,268,640,460),'ironPoint',60),
 ('ego-refusal/hero.webp',(560,180,1360,780),'ironSet',60),
 ('ego-refusal/hero-pride.webp',(560,60,1440,720),'oathEdge',60)]
RP.update(moon='6a3a2c a8623a dc9a4e f6cc78 ffeeb0 fffbe0',deepgreen='071418 0c2422 15382f 225240 387456 5e9c70')
g='green'
LIV={'bindLatch':dict(th=g),'bindShaft':dict(th=g),'hookBind':dict(th=g),'hookBind-guard':dict(th=g),'hookBind-retreat':dict(th=g,over=lambda a:sparks(a,64,28,26,-1.4,1.3,30,3)),'hookReap-crush':dict(th=g),'hookReap-rip':dict(th=g),'leverGuard':dict(th=g),'livFurl':dict(th='night'),'livHarvest':dict(th='gold'),'livReap':dict(th=g),
 'livSweep':dict(th='dusk'),'livWhirl':dict(th='teal'),'reapBack':dict(th=g),'reapRoot':dict(th=g),'resetHook':dict(th='night'),'shaftGuard':dict(th=g),'hingeRing':dict(th=g,over=lambda a:sparks(a,66,42,24,-1.5,1.2,30,5)),'latchCenter':dict(th=g),'lowReap':dict(th='gold'),'rootCross':dict(th=g)}
LIV_PEOPLE=[('finisher-cinematic-v1/liv.webp',(44,0,300,192),'livCoil',62),
 ('finisher-cinematic-v1/liv.webp',(226,256,482,448),'hookReap',62),
 ('ego-refusal/liv.webp',(420,140,1420,809),'livBleed',62)]
