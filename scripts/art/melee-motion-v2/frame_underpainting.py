"""Restore the survey frame operator's sleeve and harness beneath the two handholds."""
from PIL import Image, ImageChops, ImageDraw


def restore_frame_operator(body, rig):
    patch=Image.new("RGBA",body.size)
    draw=ImageDraw.Draw(patch)
    ink, hide, cloth, earth, bronze="#231c25","#432d2d","#47383b","#554038","#936a49"
    x,y=rig["hip"]
    draw.polygon([(x-13,y-9),(x-4,y-19),(x+10,y-12),(x+14,y-4),(x+13,y+8),
                  (x+9,y+19),(x-2,y+22),(x-11,y+17),(x-14,y+7)],fill=ink)
    draw.polygon([(x-11,y-8),(x-4,y-16),(x+8,y-10),(x+12,y-3),(x+11,y+7),
                  (x+7,y+17),(x-2,y+19),(x-8,y+15),(x-11,y+6)],fill=hide)
    draw.line([(x-8,y-3),(x-3,y+2),(x-4,y+12)],fill=cloth,width=4)
    draw.line([(x-7,y-4),(x-3,y+2),(x-4,y+10)],fill="#756160")
    draw.line([(x-10,y-4),(x+8,y-6)],fill=earth,width=4)
    draw.line([(x-9,y-5),(x+8,y-7)],fill=bronze)
    if "front_knee" in rig:
        k=tuple(rig["front_knee"])
        draw.line([(x-9,y+5),k],fill=ink,width=13)
        draw.line([(x-9,y+5),k],fill=cloth,width=10)
        draw.line([(x-11,y+5),(k[0]-2,k[1])],fill="#645152",width=3)
    ax,ay=rig["shoulder"]
    for u,v in (rig["grip"],rig["support"]):
        bend=(round((ax+u)/2),round((ay+v)/2)+4)
        draw.line([(ax,ay),bend,(u,v)],fill=ink,width=7,joint="curve")
        draw.line([(ax,ay),bend,(u,v)],fill=cloth,width=5,joint="curve")
        draw.ellipse((u-3,v-3,u+3,v+3),fill=earth)
        draw.line([(u-2,v-1),(u+1,v-2)],fill="#c2ae96",width=2)
    u,v=rig["mantle"]
    draw.line([(ax,ay),(u,v)],fill="#57574a",width=5)
    image=body.copy()
    take=ImageChops.multiply(ImageChops.invert(body.getchannel("A")),patch.getchannel("A"))
    image.paste(patch,mask=take)
    return image
