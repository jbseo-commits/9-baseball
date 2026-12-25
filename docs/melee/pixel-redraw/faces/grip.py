"""목소리가 나올 때마다 보이는 주먹. 전신 초상에서 무기를 쥔 손을 가져와 무기를 눕히고, 자루 끝을 (77,19)에 맞춘다."""
from yeon_bust import *
A=Image.open(R/'bell-answer.png').convert('RGBA'); J=json.loads((R/'bell-answer.json').read_text()); INK=(0x1a,0x12,0x18)
def arm(name):
    u,v,w,h=J[name]; return A.crop((u,v,u+w,v+h))
def short(im,cut,gap):  # 긴 자루의 가운데를 잘라 끝을 손 쪽으로 당긴다
    a=np.array(im); y,x=np.mgrid[:a.shape[0],:a.shape[1]]; d=np.array([.616,.788]); t=x*d[0]+y*d[1]; near=a.copy(); near[t>cut]=0; far=a.copy(); far[t<cut+gap]=0; v=np.round(d*gap).astype(int); far=np.roll(far,(-v[1],-v[0]),(0,1)); m=far[...,3]>0; near[m]=far[m]; return Image.fromarray(near,'RGBA'),v
_liv,_v=short(arm('liv'),130,40); ARMS={'hero':arm('hero'),'liv':_liv}
def hold(name,deg,scale,tip,back,squeeze):  # tip: 자루 끝, 돌린 뒤 (76,19)로 온다
    im=ARMS[name]; S_=4; big=Image.new('RGBA',(80*S_,48*S_)); a=np.radians(deg); c,s=np.cos(a),np.sin(a); k=scale*S_; tx,ty=(76-back)*S_,19*S_
    # 출력 → 원본. 화면은 y가 아래라 부호를 뒤집는다
    m=(c/k,-s/k,tip[0]-(c*tx-s*ty)/k, s/k,c/k,tip[1]-(s*tx+c*ty)/k)
    b=np.array(im).astype(float); b[...,:3]*=b[...,3:]/255; big=np.array(Image.fromarray(b.astype('uint8'),'RGBA').transform((80*S_,48*S_),Image.AFFINE,m,Image.BICUBIC)).astype(float)
    t=big.reshape(48,S_,80,S_,4).mean((1,3)); al=t[...,3]; rgb=(t[...,:3]/np.maximum(al,1)[...,None]*255); rgb=((rgb-88)*1.16+94+squeeze).clip(0,255); return (rgb*np.array((1.02,1,.86) if name=='liv' else (1,1,1))).clip(0,255),al>120
if __name__=='__main__':
    out=np.zeros((96,480,4),'uint8')
    for j,(n,deg,sc,tip) in enumerate((('hero',36,.84,(163,140)),('liv',52,.84,(164-_v[0],143-_v[1])))):
        rows=[hold(n,deg+d,sc,tip,back,sq) for d,back,sq in ((-9,7,-16),(-6,5,-10),(-3,3,-5),(2,1,0),(1,0,8),(0,0,2))]
        pal=Image.fromarray(np.concatenate([np.where(m[...,None],c,0) for c,m in rows],1).astype('uint8')).quantize(36,method=Image.Quantize.MAXCOVERAGE,kmeans=4)
        for f,(c,m) in enumerate(rows):
            q=np.array(Image.fromarray(c.astype('uint8')).quantize(palette=pal,dither=0).convert('RGB')); m=m.copy(); m[:,78:]=False; lab,k=nd.label(m); 
            if k>1: m=lab==1+int(np.argmax(nd.sum(m,lab,range(1,k+1))))
            e=m&~nd.binary_erosion(m,border_value=1); q[e]=INK
            q=np.dstack([q,m*255]); 
            q[19,77]=(*INK,255); q[19,78:]=0; q[~(q[...,3]>0)]=0; out[j*48:j*48+48,f*80:f*80+80]=q
    Image.fromarray(out,'RGBA').save(R/'voice-grip.png',optimize=True)
