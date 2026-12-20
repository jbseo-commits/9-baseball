import frames from '../../../assets/melee/prologue/road-lamp.json';
export { default as lampSheet } from '../../../assets/melee/prologue/road-lamp.png';

// A breath of wind bends the flame just after the ember lands.
// Portrait and landscape show the same crop, including the knot.
export const lampWidth = 188;
export const lampHeight = 184;
export const sparkAt = 680;
export const catchAt = 960;
const clamp = n => Math.max(0, Math.min(1, n));

export function paintRoadLamp(g, sheet, road, ms) {
  const age = ms / 1000;
  const offset = Math.round(Math.sin(5*age-1) * Math.exp(-1.2*age)*13);
  const x = 42 + offset, y = Math.round(24 - Math.cos(5*age) * Math.exp(-2*age)*15);
  const center = x+52;
  g.imageSmoothingEnabled=false;
  g.clearRect(0,0,lampWidth,lampHeight);
  function draw(id,dx=0,dy=0) {
    const [sx,sy,w,h] = frames[id];
    g.drawImage(sheet,sx,sy,w,h,x+dx,y+dy,w,h);
  }
  const dot = (a,b,w,h,color) => {
    g.fillStyle=color;
    g.fillRect(Math.round(a),Math.round(b),w,h);
  };
  const hot = road.lit && ms>=catchAt;
  const warm = road.lit && ms>=sparkAt;
  if(warm) {
    const light = g.createRadialGradient(center,y+87,18,center,y+87,90);
    light.addColorStop(0,hot?'#ff9237b0':'#ff6c2436');
    light.addColorStop(.46,hot?'#ef671b62':'#ec441617');
    light.addColorStop(1,'#ef491600');
    g.fillStyle=light;
    g.fillRect(0,0,lampWidth,lampHeight);
  }
  // Articulate the hanging links rather than translating the anchor.
  for(let j=y;j>=-7;j-=7) {
    const cx = 94+Math.round(offset * Math.max(0,j)/y);
    dot(cx-4,j-6,9,8,'#0e101b');
    dot(cx-2,j-5,5,6,'#404555');
    dot(cx-1,j-4,3,4,'#17182a');
    dot(cx-3,j-6,1,4,'#b8c5ad');
    dot(cx,j-3,1,6,'#8b5038');
  }
  const body = hot ? 'gold' : warm ? 'coal' : 'empty';
  draw(body);
  if(hot)draw('flame'+[1,0,2,3,2,0][Math.floor((ms-catchAt)/95)%6],39,64);
  if(road.lit && !warm) {
    const t=clamp(ms/sparkAt);
    const sx=x+1+49*t,sy=y+91-36*Math.sin(t*Math.PI*.96)-14*(1-t);
    dot(sx-1,sy-1,4,4,'#a43623');
    dot(sx,sy,2,2,'#fff8c0');
    dot(sx-3,sy-2,1,2,'#ffbd4a');
  }
  draw('cage');
  draw(road.fighter,-3,47);
  if(hot) {
    // Sparks from the vents die out. The lamp remains lit.
    for(let i=0;i<10;i++) {
      const t=(ms-catchAt-i*106)/1350;
      if(t<=0 || t>=1) continue;
      const u=center+(i%2===0?-1:1)*(12+9*Math.sin(7*t+i)+39*t);
      dot(u,y+48-t*(40+(i%4)*12),t<.22?2:1,t<.6?2:1,t<.24?'#ffed98':t<.63?'#e78f45':'#ad4830');
    }
  } else if(!road.lit) {
    // Cold water traces a facet in the empty chamber.
    const t=clamp((ms-450)/1400);
    if(t>0 && t<1) {
      dot(x+29+2*t,y+71+t*t*31,1,3,'#a0b7af');
      dot(x+30+2*t,y+73+t*t*31,1,1,'#ffeed0');
    }
  }
  return body;
}
