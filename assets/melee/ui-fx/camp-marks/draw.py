from PIL import Image
PAL = {
 # flame: hue shifts red->orange->yellow->cream toward the light
 'r':'#6e1a16','R':'#c2401f','O':'#f08a2c','Y':'#ffd25a','W':'#fff6dc',
 # wood: dark outline brown, two shades, warm end grain
 'k':'#2a1708','b':'#5a3218','B':'#8f5a2a','L':'#d39a55',
 # stone: cool blue-greys
 's':'#2b2f44','S':'#5b6380','t':'#9aa6c0',
 # iron: ink outline, cool ramp to near white
 'i':'#14131f','m':'#33384f','M':'#5d6888','n':'#93a2c2','N':'#dfe8ff',
 # card: crimson back, parchment face
 'c':'#1c0f16','p':'#7a2a2a','P':'#b84838','q':'#e07a50','f':'#c9b48c','F':'#efe3c6',
 'x':'#ff5a4a','X':'#7a1414',
}
SPR = {
'rest': """
................
.......r........
......rOr.......
......rYOr..r...
.....rOYYOr.rOr.
....rRYWWYRrrOr.
....rOYWWWYORr..
...rROYWWWYOr...
...rRYYWWYYRr...
...rRRYYYYRRr...
..kbbkrRRRrkbbk.
.kBLBBkrrrkBBLBk
.kbBBBBkkkBBBBbk
..kkbBBBkBBBbkk.
.sSttSsbkbsSttSs
.ssSSsskkkssSSss
""",
'upgrade': """
.............kk.
.Y..........kBk.
YWYiiiiiii.kBk..
.YiNNNNNNNiBk...
..iMnnnnnMik....
...iiiiiii......
................
.iiiiiiiiiiiiii.
iNNNNNNNNNNNNNNi
.iinnnnnnnnnnMi.
...iimMMMMMmii..
.....imMMMmi....
....iimmmmmii...
..kkbBBBBBBBbkk.
.kBLBBBBBBBBLBk.
.kkkkkkkkkkkkkk.
""",
'remove': """
................
...cccccccc.....
..cpPPPPPPpc....
..cPqqqqqqPc....
..cPq.cccccccc..
..cPqcFFFFFFFFc.
..cPqcFffffffFc.
..cPqcFffffffFc.
..cPqcFffffffFc.
..cpPcFffXXXXX..
...cccFfXxxxxxX.
.....cFfXxWWWxX.
.....cFfXxxxxxX.
.....cFFfXXXXX..
......cccccc....
................
""",
}
def sprite(name):
    rows=[r for r in SPR[name].strip('\n').split('\n')]
    assert len(rows)==16 and all(len(r)==16 for r in rows),(name,[len(r) for r in rows],len(rows))
    im=Image.new('RGBA',(16,16))
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.': im.putpixel((x,y),Image.new('RGB',(1,1),PAL[ch]).getpixel((0,0))+(255,))
    return im
sheet=Image.new('RGBA',(16*3*8+40,16*8),(40,44,60,255))
for i,n in enumerate(SPR):
    s=sprite(n); s.save(n+'.png')
    sheet.paste(s.resize((128,128),Image.NEAREST),(i*(128+20),0),s.resize((128,128),Image.NEAREST))
sheet.save('sheet.png')
