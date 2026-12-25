"""수레, 할머니, 손주를 한 장으로 묶는다. 결과: assets/melee/prologue/gate-cart.png, .json"""
from pix import *; from granny import seated; from people import boy
im=lambda a:Image.fromarray(a,'RGBA'); P={'back':im(pixel('back',130,125)),'front':im(pixel('front',130,125))}
for i in range(6): P['wheel%d'%i]=im(pixel('w%d'%i,60,60))
for n,w in (('rest',None),('wave-a',8),('wave-b',-14)): P[n]=im(seated(w))
P['still']=im(seated(worry=True)); P['yard']=im(pixel('yard',122,166,3)[:154])
for i in range(6): P['push%d'%i]=im(boy(i))
at={}; x=y=row=0; W=560; sheet=Image.new('RGBA',(W,900))
for n,p in P.items():
    if x+p.width>W: x=0; y+=row+1; row=0
    sheet.paste(p,(x,y)); at[n]=[x,y,p.width,p.height]; x+=p.width+1; row=max(row,p.height)
sheet=sheet.crop((0,0,W,y+row)); al=sheet.getchannel('A'); q=sheet.convert('RGB').quantize(200,method=Image.Quantize.MAXCOVERAGE,kmeans=3,dither=0).convert('RGB'); q.putalpha(al); a=np.array(q); a[a[...,3]==0]=0
at['seat']=[21,29]; at['hands']=[95,31]; D='../../../../assets/melee/prologue/gate-cart'
Image.fromarray(a,'RGBA').save(D+'.png',optimize=True); json.dump(at,open(D+'.json','w'),indent=1); print(sheet.size,__import__('os').path.getsize(D+'.png'))
