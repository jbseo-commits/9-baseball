// The crossing in "첫 손님". The camera stays on the same river bank.
// Stage 288 x 192. The detail cut uses the existing open hand and bracer
// drawings from the introduction. Stone coordinates are palm-relative.
import atlas from '../../../assets/melee/prologue/bread-at-gate.json';
import poses from '../../../assets/melee/prologue/yeon-exit.json';

const ink = '#130f1b';
const round = Math.round;
const ease = n => (1 - Math.cos(Math.PI*Math.min(1,Math.max(0,n)))) / 2;

export function ferryBeat(page, pick, ms) {
  const taking = page === 1 && pick === 0;
  // Cut back on the question. In the other answer leave an empty forward seat.
  const detail = page === 0 ? ms >= 1520 : taking && ms < 2110;
  const tip = taking ? ease((ms-470)/465) : 0;
  const reach = taking ? ease(ms/495) - ease((ms-1210)/750) : 0;
  return {
    detail, tip, reach, stones:taking && ms >= 935 ? 1 : 2,
    gesture:page === 0 && ms < 610 ? 'stand'
      : page === 1 && pick === 1 ? 'receive' : 'empty-hand',
    moored:page === 2,
  };
}

function rect(g,x,y,w,h,c) {
  g.fillStyle=c;
  g.fillRect(round(x),round(y),w,h);
}

function stone(g,x,y,cool,lit) {
  const palette = cool ? [ink,'#343142','#555870','#88a4b9','#cedfe1','#fff6da']
    : [ink,'#482b28','#78503b','#af7a4f','#f1c883','#fff1b9'];
  const rows = [
    '    000000    ',
    '  0034444300  ',
    ' 034553333320 ',
    '02343333332220',
    '02333223332210',
    '02223333222110',
    ' 012222211110 ',
    '  0011111100  ',
    '    000000    ',
  ];
  rows.forEach((row,j) => {
    for (let i=0;i<row.length;i++) if(row[i]!==' ') rect(g,x+i,y+j,1,1,palette[row[i]]);
  });
  if(lit) {
    rect(g,x+4,y-2,1,8,'#fff7dd');
    rect(g,x+1,y+2,7,1,'#fff7dd');
  }
}

function fareDetail(g, sheet, state, ms) {
  const { reach,tip }=state;
  rect(g,0,0,288,192,'#07091a80');
  g.save();
  g.translate(144,96);
  g.scale(1.46,1.46);
  g.translate(-144,-96);
  const dx = round(64*tip);
  const palmX = 281 + dx;
  const palmY = 51 - round(4*tip);
  // Yeon offers both. Liv's gloved palm comes underneath, catching only
  // the near stone as Yeon draws the other hand back.
  if(reach > 0) {
    g.save(); g.translate(round(106*reach)+9,83); g.scale(-1,1);
    g.drawImage(sheet,...atlas.sentry3,0,0,180,100);
    g.restore();
  }
  g.save(); g.translate(palmX, palmY); g.scale(-1,1);
  g.drawImage(sheet,...atlas.baker3,0,0,180,100);
  // The cuff continues past the right edge on the close shot.
  g.restore();
  stone(g,palmX-138,palmY+34,false,ms>=2120 && ms<2300);
  const nearX = 122 - 42*tip - 106*(tip===1 ? 1-reach : 0);
  const nearY = 81 + 36*tip*tip;
  stone(g,nearX,nearY,true,(ms>2670 && ms<2840) || (tip===1 && ms<1110));
  g.restore();
}

function hull(g,y,front) {
  // Carvel strakes follow the sheer at the bow and stern. Caulk, scarf
  // joints, copper rivets and two wet rails are all whole pixels.
  for(let i=0;i<270;i++) {
    const x=10+i;
    const rise=round(20*Math.pow(Math.abs(i-135)/135,4));
    if(!front){
      rect(g,x,y-13-rise,1,23+rise,ink);
      rect(g,x,y-12-rise,1,3,'#50302a');
      rect(g,x,y-12-rise,1,1,'#ce8952');
      continue;
    }
    const start=y-rise;
    const height=Math.min(31+rise,i*1.25,(270-i)*1.5);
    if(height<1) continue;
    rect(g,x,start,1,round(height),ink);
    for(let j=0;j<height-2;j++){
      const seam=(j-5)%8;
      let tone=j===1 ? '#e2a76a' : j<4 ? '#905131' : seam===0 ? '#1d1420' :
        seam===1 ? '#72452f' : ((i+3*j)%51<9 && j%4===0) ? '#5e392c' : j>20 ? '#30202a' : '#42282a';
      if(i%38===8 && j>4) tone=ink;
      if(i%38===11 && seam===3) tone='#bd8456';
      rect(g,x,start+j,1,1,tone);
    }
  }
}

function mooring(g) {
  rect(g,228,126,29,68,ink);
  rect(g,230,125,25,67,'#4b3631');
  rect(g,231,126,22,4,'#bc855a');
  for(let i=0;i<5;i++){
    rect(g,233+i*4,132+i*3,2,46,i%2?'#71513c':'#281f26');
    rect(g,226,149+i*4,32,4,ink);
    rect(g,227,150+i*4,30,2,i%2?'#af7746':'#855430');
  }
}

export function paintFerry(g,guest,liv,ms,hands,page,pick) {
  const s=ferryBeat(page,pick,ms);
  g.clearRect(0,0,288,192);
  g.imageSmoothingEnabled=false;
  for(let i=0;i<72;i++){
    const age=(ms+i*113)%2280/2280;
    rect(g,(i*57)%287+7*age,125+(i*47)%67,1+round(10*Math.sin(age*Math.PI)),1,i%3?'#849ad159':'#fed47c87');
  }
  if(s.detail && hands) {
    fareDetail(g,hands,s,ms);
    return s.stones===2?'offer':'keep';
  }
  const y=146+round(1.3*Math.sin(ms/440));
  hull(g,y,false);
  // A bench slants towards the camera and catches moonlight on the wet edge.
  for(let i=0;i<10;i++) {
    rect(g,115+i,y-17+i,47,1,i===0?'#a7744c':i===8?'#d79454':i===9?ink:'#44272a');
  }
  const seated=s.gesture==='receive';
  if(liv && !s.moored) g.drawImage(liv,page===1 ? 160:0,160,160,160,5,y-149,160,160);
  if(!s.moored) {
    const image=poses.frames[s.gesture];
    g.save();
    g.translate(seated ? 182 : 205,y-5);
    if(image.facing===1) g.scale(-1,1);
    g.drawImage(guest,...image.frame,-64,-118,128,128);
    g.restore();
    if(s.gesture==='empty-hand'){
      rect(g,178,y-64,5,3,'#ffda8c');
      if(s.stones===2) rect(g,172,y-64,5,3,'#c2dee6');
    }
  }
  hull(g,y,true);
  for(let i=0;i<9;i++){
    const x=32+i*26;
    rect(g,x,y+30+(i%2),15,1,'#48588a');
    rect(g,x+2+Math.round(Math.sin(ms/248+i)*4),y+33+i%4,9,1,'#adb6e488');
  }
  if(s.moored) {
    mooring(g);
    if(pick===0) stone(g,236,117,false,false);
    else {
      rect(g,60,y-22,54,12,ink);
      rect(g,62,y-21,50,8,'#b39a71');
      rect(g,64,y-21,42,3,'#ffdfa1');
    }
  }
  return s.moored?'return':s.gesture;
}
