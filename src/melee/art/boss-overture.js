import layout from '../../../assets/melee/prologue/thresholds.json';
export { default as thresholdSheet } from '../../../assets/melee/prologue/thresholds.png';

// Timed in ms after the atlas becomes available. Stop at the threat. Neither
// animation nor sound can start combat, consume a card or alter the seed.
export const twinStrike = 1270;
export const twinEcho = twinStrike + 380; // second bell in audio.js
const cues = [
  { beats: [[0,0],[420,1],[620,2],[twinStrike,3],[1440,2],[twinEcho,3],[1810,2],[2010,1],[2220,0]],
    sound: [[620,'rope'],[twinStrike,'twinWheel']] },
  { beats: [[0,0],[390,1],[690,2],[980,3],[1980,2],[2230,0],[2470,1],[2770,0]],
    sound: [[460,'breath'],[980,'kilnBreath']] },
  { beats: [[0,0],[500,1],[940,2],[1120,3],[2360,2],[2610,1],[2980,0]],
    sound: [[780,'cloth'],[1120,'glass']] },
];
export const bossCues = id => cues[layout[id]?.floor];
export const tableauEnd = 3350;
export function bossBeat(id, ms) {
  const { beats } = bossCues(id);
  return beats.findLast(([at]) => ms>=at)?.[1] ?? 0;
}

function light(g,x,y,r,c) {
  const pool=g.createRadialGradient(x,y,1,x,y,r);
  pool.addColorStop(0,c);
  pool.addColorStop(1,'#ff881000');
  g.fillStyle=pool;
  g.fillRect(x-r,y-r,r*2,r*2);
}
function glow(g,x,y,color) {
  g.fillStyle=color;
  g.fillRect(Math.round(x),Math.round(y),2,1);
}

function floorAndShadow(g,ground,area) {
  if(ground) g.drawImage(ground,0,area*36,192,36,0,127,192,36);
  // Different footprints for wheels, the belly and the two sandals.
  g.fillStyle='#090a15b8';
  g.beginPath();
  g.ellipse(area===0 ? 88:96,143,[69,77,44][area],6,0,0,Math.PI*2);
  g.fill();
  const contacts=[[[49,27],[100,30]],[[24,19],[72,22],[126,17]],[[55,19],[92,20]]][area];
  g.fillStyle='#050714';
  for(const [x,w] of contacts)g.fillRect(16+x,143,w,2);
}

function peal(g,frame,ms) {
  for(const [at,x,y] of [[twinStrike,55,64],[twinEcho,115,89]]) {
    const k=(ms-at)/720;
    if(k<0||k>1)continue;
    const burst = Math.max(0,1-k*4.1);
    g.globalAlpha=(1-k)*.92;
    light(g,x,y,36+22*burst,'#ffb246ce');
    light(g,89,140,68,'#fc9e3d70');
    if(burst) {
      g.fillStyle='#fff4ce';
      g.fillRect(x-2,y-2,5,5);
      g.fillRect(x-Math.round(14*burst),y,Math.round(29*burst),1);
      g.fillRect(x,y-Math.round(8*burst),1,Math.round(17*burst));
    }
    // Grit shaken from the iron rim and water spat out from under the
    // two wheels. They fall under gravity after the hammer has recoiled.
    for (let i=0;i<24;i++) {
      const side=i%2 ? -1:1;
      const a=(i*47)%13;
      if(k<.72) glow(g,x+side*(4+k*(13+3*a)),y-(18+3*a)*k+75*k*k,
        i%3?'#fba744':'#fff5c3');
      glow(g,(i%4<2?72:124)+side*(7+k*22),144-(5+a)*4*k*(1-k),i%3?'#a9ced5':'#ffdb95');
    }
    // The vibration is visible in the puddle below the wheels.
    g.strokeStyle='#afdfef';g.lineWidth=1;
    g.beginPath();
    g.ellipse(x,150,4+k*44,1+k*6,0,0,Math.PI*2);
    g.stroke();
  }
  g.globalAlpha=1;
}

function heat(g,frame,ms) {
  // A faint breath remains visible in the rest pose. The vents and the
  // correct moving chimney are located on the four original drawings.
  const [x,y]=[[81,77],[82,80],[86,69],[90,61]][frame];
  const rate=frame===3 ? 1 : frame===2 ? .66 : .32;
  const pulse=.90+.1*Math.sin(ms/90);
  g.globalAlpha=rate*pulse;
  light(g,x,y,47,'#ff8400df');
  light(g,95,140,49,'#f95d148a');
  light(g,55,y+33,14,'#ffb75192');
  for(let i=0;i<8;i++) glow(g,x-6+1.5*i,y-(i%4),'#ffe487');
  g.globalAlpha=1;
  for(let i=0;i<17;i++){
    const t=(ms-920-i*44)/1120;
    if(t<0||t>1)continue;
    const a=68+Math.floor(i%4)*4-23*t+5*Math.sin(6*t+i);
    const b=68-i%3-t*(40+9*(i%4));
    glow(g,a,b,t<.24?'#ffe098':t<.62?'#ff8b29':'#d14a24');
  }
}

function procession(g,frame,ms) {
  const [x,y]=[[126,34],[128,33],[128,34],[138,36]][frame];
  for(let i=0;i<3;i++) {
    const delay=840+i*200, p=Math.min(1,Math.max(0,(ms-delay)/300));
    g.globalAlpha=.35+p*.6;
    light(g,x+i*2,y+i*18,16,'#ffac409e');
    glow(g,x+i*2-1,y+i*18,'#ffe7a6');
  }
  g.globalAlpha=1;
  if(frame===3) light(g,41,52,14,'#ffb656b4');
  for(let i=0;i<14;i++) {
    const t=(ms+i*741)%3390/3390;
    const a=22+i*12-18*t+6*Math.sin(10*t+i);
    glow(g,a,13+130*t,i%3===0?'#d6c8a48d':'#99aaba7f');
  }
}

// Reuse the very battle atlas. Boss silhouettes, gesture and foot row
// stay registered to their source even if the stone plate fails to load.
export function paintOverture(g,id,image,ground,ms) {
  const {floor,pose}=layout[id];
  const frame=bossBeat(id,ms), [x,y]=pose[frame];
  g.clearRect(0,0,192,164);
  g.imageSmoothingEnabled=false;
  // The iron load kicks back against the axle. Keep wheel contact on
  // the sill. Translate the camera and the paving together at impact.
  const age=ms-(ms<twinEcho ? twinStrike : twinEcho);
  const recoil=floor===0 && age>=0 && age<260 && g.save;
  if (recoil) {
    g.save();
    const kick=[3,-2,1,-1,0,0][Math.floor(age/46)];
    g.translate(kick,Math.abs(kick));
  }
  if (g.ellipse) floorAndShadow(g,ground,floor);
  g.drawImage(image,x,y,160,160,16,0,160,160);
  if (g.createRadialGradient) [peal,heat,procession][floor](g,frame,ms);
  if (recoil) g.restore();
  return frame;
}
