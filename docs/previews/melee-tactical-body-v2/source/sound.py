from pathlib import Path
import numpy as np
import wave

SR=48000
DURATION=12.6
rng=np.random.default_rng(29)
mix=np.zeros((int(SR*DURATION),2))
def clock(d): return np.arange(int(SR*d))/SR
def noise(d,lo,hi):
    x=rng.normal(size=int(SR*d))
    f=np.fft.rfftfreq(len(x),1/SR)
    shape=np.clip((f-lo)/max(lo*.4,30),0,1)*np.clip((hi-f)/max(hi*.25,30),0,1)
    x=np.fft.irfft(np.fft.rfft(x)*shape,len(x))
    return x/max(np.std(x),.001)
def add(x,start,gain=1,pan=0):
    k=int(start*SR); n=min(len(x),len(mix)-k)
    if n>0: mix[k:k+n]+=np.column_stack((x[:n]*np.sqrt((1-pan)/2),x[:n]*np.sqrt((1+pan)/2)))*gain
def bell(d,freq,decay):
    t=clock(d)
    return sum(a*np.sin(2*np.pi*freq*r*t)*np.exp(-t/(decay/r**.35)) for r,a in [(1,1),(1.47,.35),(2.13,.17),(3.2,.07)])*np.minimum(t/.0015,1)
t=clock(DURATION)
add(.009*noise(DURATION,90,1400)+.011*np.sin(2*np.pi*55*t),0)
for i,start in enumerate([.70,1.65,3.25]):
    t=clock(.17)
    add((.4*noise(.17,600,10000)+np.sin(2*np.pi*(490+180*i)*t))*np.exp(-t/.025),start,.045,.3)
t=clock(.2)
add(np.sin(2*np.pi*140*t)*np.exp(-t/.04),6.45,.12,.5)
for start in [6.66,7.52,8.39]:
    t=clock(.22)
    bow=np.sin(2*np.pi*(370*t-380*t*t))*np.exp(-t/.045)+.2*noise(.22,2000,12000)*np.exp(-t/.02)
    add(bow,start,.085,.65)
    t=clock(.28)
    add(noise(.28,700,6500)*np.sin(np.pi*t/.28)**2,start+.03,.025,.05)
# Heavy guard: short dull ring, body of the collision, scraping foot.
t=clock(.5)
guard=.65*np.sin(2*np.pi*180*t)*np.exp(-t/.06)+.27*noise(.5,150,2400)*np.exp(-t/.035)
add(guard,7.04,.3,-.5)
add(bell(.4,480,.07),7.04,.09,-.5)
t=clock(.3)
add(noise(.3,300,5000)*np.sin(np.pi*t/.3)**2,7.10,.022,-.6)
# Sharp parry and a brief reflected whistle.
parry=bell(.75,1800,.13)
add(parry,7.87,.17,-.2)
add(parry,7.99,.035,.35)
t=clock(.12)
add(noise(.12,3500,15000)*np.exp(-t/.013),7.87,.1,-.2)
t=clock(.16)
add(noise(.16,1700,8000)*np.sin(np.pi*t/.16)**2,7.99,.03,.4)
t=clock(.23)
add((np.sin(2*np.pi*140*t)+.23*noise(.23,300,4000))*np.exp(-t/.04),8.18,.16,.6)
# Uncovered hit has a dry, lower thud; no triumphant chime.
t=clock(.3)
hit=(np.sin(2*np.pi*(115*t-75*t*t))+.4*noise(.3,100,1800))*np.exp(-t/.055)
add(hit,8.75,.23,-.5)
for start in [9.45,9.51,9.57]:
    t=clock(.12)
    add(noise(.12,1000,7000)*np.exp(-t/.018),start,.025,.35)
t=clock(DURATION)
mix*=np.minimum(t/.04,1)[:,None]*(1-np.clip((t-12.2)/.4,0,1))[:,None]
mix=np.tanh(mix*1.15)
out=Path(__file__).resolve().parent.parent/'body_bound_sound.wav'
with wave.open(str(out),'wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes((mix*32767).astype('<i2').tobytes())
print(out)
