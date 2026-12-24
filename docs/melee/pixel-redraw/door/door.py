import sys; sys.path[:0]=['../cards','../boat-under']
# 쪽문 앞. 문틈의 빛, 두드린 뒤 떨리는 고리 여섯 장
from props import *
def listen(W=640,H=500,k=2,S=36):
    m=begin(91,(.035,.03,.06),.5); random.seed(6); CX=1.55
    ins=lambda x,z: abs(x-CX)<1.62 and z<2.05+(max(0,1-((x-CX)/1.62)**2)**.5)*1.1
    wall(m['stone'],.0,-7,8,-3.4,5,.98,.46,ins); wall(mat('stone',(.05,.055,.075),(.13,.13,.16),rough=.8,bump=.9,scale=3),.75,-7,8,-3.4,5,1.1,.5,ins)
    for i in range(15): t=math.pi*(i+.5)/15; box((CX+1.60*math.cos(t),-.14,2.02+1.26*math.sin(t)),(.40,.42,.34),m['stone'],(0,-t+W2_,0),b=.04)
    for s in (-1,1):
        for z in range(-7,5): box((CX+s*1.62,-.14,z*.46+.02),(.46,.42,.43),m['stone'],(0,0,random.uniform(-.02,.02)),b=.04)
    for i in range(5): box((CX-1.0+i*.50,.20,0),(.475,.16,7),m['wood'],b=.03)
    for z in (-1.55,.15,1.9):
        box((CX+.18,.08,z),(2.35,.08,.24),m['iron'],b=.02); [ball(.055,m['gold'],(CX-.75+a*.46,.02,z)) for a in range(5)]
    box((CX-1.32,.34,0),(.13,.02,7),m['hot'],b=0)  # 빛이 새는 틈
    p=lathe([(0,0),(.20,0),(.23,.05),(.17,.10),(0,.12)],m['gold'],(CX-.72,.10,.78),28); p.rotation_euler=(W2_,0,0)
    r=ring(.34,.062,mat('knocker',(.55,.30,.09),(.75,.46,.15),metal=.9,rough=.32,bump=.3,scale=14),(0,0,-.34),(W2_,0,0),44); g=grp([r],(CX-.72,-.07,.74)); box((CX-.72,-.055,.74),(.16,.12,.10),m['iron'],b=.02)
    lamp('AREA',(CX-1.22,-.34,.3),34,(1,.56,.22),.35,(CX-2.2,-.25,.3)); lamp('AREA',(CX-1.30,-.10,.2),95,(1,.56,.22),.3,(CX-3.4,-1.6,.2)); lamp('AREA',(CX-1.15,-.55,.5),26,(1,.58,.25),.5,(CX-.5,.1,.6)); lamp('AREA',(-4.5,-4,5),240,(.50,.58,1),2,(1,0,.4)); lamp('AREA',(6,-3.4,4),80,(.55,.55,1),1.6,(2,0,.6))
    sc=bpy.context.scene; A=(0,-.30,.22,-.14,.08,.0); 
    for o in sc.objects:
        if o.type=='LIGHT': o.visible_camera=False
    shoot('listen.png',W*k,H*k,(0,-6.4,.55),(0,0,.55),36,S,exposure=.45)
    from bpy_extras.object_utils import world_to_camera_view as wv
    q=lambda p:(lambda c:[c[0]*W,(1-c[1])*H])(wv(sc,sc.camera,V3(p))); c0=q((CX-.72,-.07,.74)); json.dump({'ring':c0,'crack':q((CX-1.335,.34,.5))},open('listen-at.json','w'))
    R=sc.render; x0,x1,y0,y1=[v for v in ((c0[0]-60)/W,(c0[0]+60)/W,1-(c0[1]+96)/H,1-(c0[1]-30)/H)]; R.use_border=True; R.use_crop_to_border=False; R.border_min_x,R.border_max_x,R.border_min_y,R.border_max_y=x0,x1,y0,y1
    r.hide_render=True; R.filepath='listen-n.png'; bpy.ops.render.render(write_still=True); r.hide_render=False; R.use_border=False
    import shutil; shutil.copy('listen.png','listen-c.png')
    finish('listen',W,H,(0,-6.4,.55),(0,0,.55),36,1,k=k)
W2_=math.pi/2
listen()
