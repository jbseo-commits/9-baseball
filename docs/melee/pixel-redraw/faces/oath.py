"""검은 검사의 결말. 칼을 넣고 몸을 낮춰 연의 손을 잡는다. 결정타 원화의 낮은 자세에서 칼을 빼고, 연은 손을 내민 원화 그대로다."""
from quay import *
HERO=Image.open(R.parent/'finisher-cinematic-v1/source/hero.png').convert('RGBA'); HX,HY,HW,HH=440,506,450,330; SH,SY=.50,.60
_d=ImageDraw.Draw(HERO); _d.polygon([(632,630),(652,632),(656,646),(646,652),(630,646)],fill=(196,124,102,255)); _d.line([(630,640),(641,646),(654,644)],fill=(30,16,28,255),width=3); _d.line([(634,630),(650,633)],fill=(64,34,48,255),width=2)
HERO=np.array(HERO).astype(float); hs=HERO[HY:HY+HH,HX:HX+HW]; Y0,X0=np.mgrid[:HH,:HW]; X0=X0+HX; Y0=Y0+HY
def hp(p):
    im=Image.new('L',(HW,HH)); ImageDraw.Draw(im).polygon([(x-HX,y-HY) for x,y in p],fill=255); return np.array(im)>0
ARM_H=[(590,684),(620,676),(660,690),(676,688),(690,684),(716,688),(740,694),(772,696),(790,702),(806,712),(806,744),(790,744),(774,738),(758,728),(736,734),(700,736),(672,730),(640,722),(610,716),(592,706)]
BODY_H=[(440,840),(440,600),(440,528),(476,520),(500,540),(520,548),(524,534),(556,524),(584,532),(606,548),(620,566),(624,582),(640,594),(662,600),(672,616),(684,640),(676,668),(668,676),(664,660),(652,668),(646,682),(632,682),(622,690),(626,700),(612,716),(588,732),(576,742),(552,744),(556,752),(600,748),(640,741),(652,750),(676,752),(700,764),(722,782),(732,806),(744,840)]
sky=((hs[...,2]-hs[...,0]>14)&(hs[...,2]>=hs[...,1]))
_l,_n=nd.label(sky); sky=np.isin(_l,1+np.where(nd.sum(sky,_l,range(1,_n+1))>45)[0])
def lift(m,key=True):
    o=hs.copy(); m=m&~(sky&((Y0<700)|(Y0>796)|(not key))); lab,n=nd.label(m); m=lab==1+int(np.argmax(nd.sum(m,lab,range(1,n+1)))); m=nd.binary_closing(m,iterations=2)|m; hole=nd.binary_fill_holes(m)&~m; hl,hn=nd.label(hole); hole=np.isin(hl,1+np.where(nd.sum(hole,hl,range(1,hn+1))<260)[0]); o[hole]=(26,19,33,255); m|=hole; e=nd.binary_dilation(m,iterations=2)&~m; o[e]=(18,12,24,255); m=m|e; o[~m]=0; o[m,3]=255; return o
def openhand():  # 칼을 쥐던 주먹 대신, 같은 그림에서 뒤로 펴고 있던 빈손을 뒤집어 손목에 잇는다
    box=(200,730,312,810); a=np.array(HERO[box[1]:box[3],box[0]:box[2]]); y,x=np.mgrid[box[1]:box[3],box[0]:box[2]]
    im=Image.new('L',(112,80)); ImageDraw.Draw(im).polygon([(u-200,v-730) for u,v in [(302,742),(296,741),(284,744),(270,747),(262,752),(246,750),(222,745),(214,749),(218,757),(232,760),(214,766),(208,773),(214,779),(234,776),(220,785),(220,794),(230,795),(244,786),(252,780),(254,798),(262,800),(270,790),(278,782),(286,776),(300,766)]],fill=255); m=np.array(im)>0
    m&=~((a[...,2]-a[...,0]>10)&(a[...,2]>=a[...,1])&(a[...,:3].max(-1)<110)); m=nd.binary_closing(m,iterations=1); lab,n=nd.label(m); m=lab==1+int(np.argmax(nd.sum(m,lab,range(1,n+1)))); e=nd.binary_dilation(m,iterations=2)&~m; a[e]=(18,12,24,255); m|=e; a[~m]=0; a[m,3]=255
    c=np.zeros((HH,HW,4)); wx,wy=770-HX,716-HY; f=a[:,::-1]; ox=wx-(311-296); oy=wy-(753-730); c[oy:oy+80,ox:ox+112]=f
    return np.array(Image.fromarray(c.astype('uint8'),'RGBA').rotate(17,Image.BICUBIC,center=(wx,wy))).astype(float)
bodyH,armH=lift(hp(BODY_H)),lift(hp(ARM_H)&(X0<774),False)
fist=lift(hp(ARM_H),False); armH=paste(openhand(),armH); PH=(604-HX,698-HY)
def stand(deg,arm=None):
    b=np.array(Image.fromarray((armH if arm is None else arm).astype('uint8'),'RGBA').rotate(deg,Image.BICUBIC,center=PH)).astype(float); return paste(bodyH.copy(),b)
EX=Image.open(R/'source/yeon-exit.png').convert('RGBA'); C=1254/4
def yeon(i,flip): a,b=i%4,i//4; k=EX.crop((round(a*C),round(b*C),round((a+1)*C),round((b+1)*C))).resize((313,313),0); return np.array(k.transpose(0) if flip else k).astype(float)
WARM=(1.06,.98,.94)
if __name__=='__main__':
    if len(sys.argv)>1: raise SystemExit
    h=np.array(Image.open(R.parent/'travel/hero.png').convert('RGBA').crop((0,160,160,320))); yy,xx=np.mgrid[:160,:160]; v=np.array([35-62,136-96]); L=np.hypot(*v); d=np.abs((xx-62)*v[1]-(yy-96)*v[0])/L; h[(d<4.2)&(yy>97)&((xx-62)*v[0]+(yy-96)*v[1]>4)]=0  # 칼은 칼집에 넣었다
    H_=[shrink(stand(d),SH,None,WARM) for d in (-34,-24,-14,-6,0)]+[shrink(stand(0,fist),SH,None,WARM)]; Y_=[shrink(yeon(i,f)[:250],SY,None,(1.03,.99,.96)) for i,f in ((11,1),(10,1),(13,1))]
    old=Image.open(R/'first-touch.png').convert('RGBA'); j=json.loads((R/'first-touch.json').read_text()); keep=[k for k in j if not k.startswith(('palm','linen','thumb','hero','yeon','sheathed'))]
    cells=[(k,np.array(old.crop((j[k][0],j[k][1],j[k][0]+j[k][2],j[k][1]+j[k][3])))) for k in keep]+[('hero%d'%i,a) for i,a in enumerate(H_)]+[('yeon%d'%i,a) for i,a in enumerate(Y_)]+[('sheathed',h)]
    at_,x,y,row=dict(),0,0,0; sh=Image.new('RGBA',(768,1800))
    for n,a in cells:
        h,w=a.shape[:2]
        if x+w>768: x,y,row=0,y+row+1,0
        sh.paste(Image.fromarray(a,'RGBA'),(x,y)); at_[n]=[x,y,w,h]; x+=w+1; row=max(row,h)
    s=np.array(sh.crop((0,0,768,y+row))); m=s[...,3]>0; q=np.array(Image.fromarray(s[...,:3]).quantize(200,method=Image.Quantize.MAXCOVERAGE,kmeans=4,dither=0).convert('RGB')); q[~m]=0
    Image.fromarray(np.dstack([q,m*255]).astype('uint8'),'RGBA').save(R/'first-touch.png',optimize=True); (R/'first-touch.json').write_text(json.dumps(at_,indent=1)+'\n'); print(s.shape,H_[0].shape,Y_[0].shape)
