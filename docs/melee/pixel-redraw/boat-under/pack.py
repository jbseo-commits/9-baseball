# 배경 한 장, 물결 8장, 리브, 깜박임, 눈물, 등불을 한 시트로 묶는다
import json,sys
from kit import *
OUT=sys.argv[1]; F=[np.load('f%d.npz'%k) for k in range(8)]; pl=F[0]['c'].copy(); sea=F[0]['sea']; H,W=sea.shape; lx,ly=F[0]['lamp']; TOP=276
L=np.load('liv-sprite.npz'); liv=L['c'].copy(); la=L['alpha']; b=liv[43:49,160:171]; b[b.sum(2)>560]=liv[51,163]
sheet=np.zeros((H+2+8*(H-TOP+2),900,4),np.uint8); fr={}
def place(name,x,y,c,al,n=1,first=True): h,w=al.shape; sheet[y:y+h,x:x+w]=np.dstack([c*al[...,None],al*255]).astype(np.uint8); fr.setdefault(name,[x,y,w,h,n])
place('place',1,1,pl,np.ones((H,W),bool))
for k in range(8): d=sea&(np.abs(F[k]['c'].astype(int)-pl).sum(2)>0); place('tide',1,H+3+k*(H-TOP+2),F[k]['c'][TOP:],d[TOP:],8)
place('liv',645,1,liv,la)
# 깜박임: 눈꺼풀을 내리고 속눈썹을 아래 선에 놓는다
A=Art(249,249); A.c=liv.astype(float).copy(); X,Y=A.X,A.Y
for up,lo,sk,cr in (([(145,57),(150,58.5),(156,59.5),(162,60),(168,62.5),(174,67)],[(145,58),(151,64.5),(158,68.5),(165,70),(174,69)],(196,104,100),(150,72,80)),([(187,75),(192,71.5),(198,70.5),(205,73)],[(188,76),(193,79.5),(199,81),(205,80)],(236,136,98),(176,84,76))):
    u,l=spl(up,10),spl(lo,10); m=A.poly(np.r_[u+[0,-1.6],l[::-1]+[0,1]]); A.c[m]=sk; near=nd.binary_dilation(m,iterations=3)&(Y<np.interp(X,u[:,0],u[:,1])+1)&(X>=u[0,0]-1)&(X<=u[-1,0]+1)&(A.c.sum(2)<230); A.c[near]=np.array(sk)*.86; q,_,_=A.stroke(u+[0,.2],.7,.7,.7); A.c[q]=cr; q,T,_=A.stroke(l,1.35,.7,.75); A.c[q]=(28,10,24)
    for k in range(6,len(l)-4,7): dx=(k/len(l)-.55)*5; q,_,_=A.stroke([l[k],l[k]+[dx*.8,2.4]],.6); A.c[q]=(28,10,24)
d=(np.abs(A.c-liv).sum(2)>0)&la; ys,xs=np.where(d); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1; place('lids',645,260,A.c[y0:y1,x0:x1],d[y0:y1,x0:x1]); off={'lids':[int(x0),int(y0)]}
# 눈물: 맺혔다가 뺨을 타고 내려가 사라지는 여섯 장
path=spl([(152,71),(151,78),(151.5,86),(154,94)],12); off['tear']=[146,68]
for k in range(6):
    A.c=liv.astype(float).copy(); end=[2,8,15,23,31,36][k]; st=[0,0,1,8,20,30][k]
    for i,(px,py) in enumerate(path[st:end+1]): x,y=int(round(px)),int(round(py)); A.c[y,x]=(216,158,150) if i<end-st-2 else (240,206,190)
    px,py=path[end]; x,y=int(round(px)),int(round(py))
    if k<5: A.c[y,x]=A.c[y+1,x]=(255,248,230); A.c[y+1,x+1]=(226,168,158); A.c[y+2,x]=(150,78,92)
    d=(np.abs(A.c-liv).sum(2)>0); place('tear',645+k*16,300,A.c[68:100,146:160],d[68:100,146:160],6)
# 등불: 심지가 커졌다 줄어드는 세 장
off['lamp']=[int(lx)-4,int(ly)-6]
for k,(r1,r2) in enumerate(((1.8,9),(2.9,9),(1.1,4.2))):
    c=pl.astype(float).copy(); yy,xx=np.mgrid[0:H,0:W]; D=np.hypot(xx-lx,(yy-ly)*.8); g=(abs(xx-lx)<=3)&(abs(yy-ly)<=5)&(xx!=lx); c[g&(D<r2)]=(255,199,90); c[g&(D>=r2)]=(232,132,46); c[g&(D<r1)]=(255,246,208); sl=(slice(ly-6,ly+7),slice(lx-4,lx+5)); place('lamp',645+k*11,336,c[sl],g[sl],3)
im=Image.fromarray(sheet); im.save(OUT+'.png',optimize=True); u=np.unique(sheet.reshape(-1,4),axis=0); print(im.size,'colors',len(u))
if len(u)<=256:  # 색을 잃지 않고 색인 PNG로
    k=(sheet.astype(np.uint32)*np.array([1<<24,1<<16,1<<8,1],np.uint32)).sum(2,dtype=np.uint32); uk,inv=np.unique(k,return_inverse=True); p=Image.fromarray(inv.reshape(k.shape).astype(np.uint8),'P'); cols=np.stack([(uk>>s)&255 for s in (24,16,8,0)],1).astype(np.uint8); p.putpalette(cols[:,:3].tobytes()); p.save(OUT+'.png',optimize=True,transparency=cols[:,3].tobytes()); assert (np.asarray(Image.open(OUT+'.png').convert('RGBA'))==sheet).all()
json.dump({'width':im.width,'height':im.height,'frames':{k:[int(z) for z in v] for k,v in fr.items()},'at':{**off,'tide':[0,TOP]}},open(OUT+'.json','w'),indent=2); import os; print(os.path.getsize(OUT+'.png'),fr,off)
