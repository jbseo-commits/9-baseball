import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { PixelBuf } = await import(pathToFileURL(resolve(process.argv[2], 'assets/engine/gfx/pixelbuf.js')));
const references = Object.fromEntries(Object.entries(JSON.parse(readFileSync(0, 'utf8')))
  .map(([key, value]) => [key, Buffer.from(value, 'base64')]));
const size = 160;
const color = { ink: 0x231c25, soot: 0x432d2d, clay: 0x694d3a, terra: 0x79583e,
  copper: 0x936a49, edge: 0xba8c5e, light: 0xe0b47e, seam: 0x554038 };

function plane() {
  const pixels = new PixelBuf(size, size);
  pixels.brush({occ: 255, ztest: false});
  return pixels;
}

function place(to, rgba, contour, hinge, shift, angle) {
  const mask = plane();
  mask.poly(contour, color.ink);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const [hx, hy] = hinge, [dx, dy] = shift;
  for (let y = 0; y < 144; y++) for (let x = 0; x < size; x++) {
    const u = x - hx - dx, v = y - hy - dy;
    const sx = Math.round(hx + cos * u + sin * v), sy = Math.round(hy - sin * u + cos * v);
    if (sx < 0 || sx >= size || sy < 0 || sy >= size || !mask.has(sx, sy)) continue;
    const i = (sy * size + sx) * 4;
    if (rgba[i + 3]) to.put(x, y, rgba[i] * 65536 + rgba[i + 1] * 256 + rgba[i + 2]);
  }
}

const upright = {
  shell: [[42,70],[44,64],[56,56],[69,53],[85,48],[89,36],[87,32],[87,28],[115,27],[120,31],
    [117,39],[117,46],[122,54],[125,70],[124,78],[134,77],[141,80],[139,91],[145,101],
    [145,113],[142,121],[122,125],[112,128],[94,125],[73,120],[64,109],[43,104]],
  jaw: [[15,110],[21,104],[31,97],[41,92],[50,91],[67,96],[78,104],[76,116],[70,122],
    [57,128],[44,125],[35,127],[27,124],[17,120]],
  paw: [[69,112],[78,105],[88,108],[92,115],[97,127],[97,142],[76,143],[75,138],[70,133]],
  boot: [[114,113],[126,112],[139,116],[141,124],[142,139],[139,143],[122,143],[118,139],[117,131]],
  upperDoor: [[42,74],[46,66],[54,62],[63,62],[72,67],[76,73],[76,87],[71,91],[44,91],[41,86]],
  lowerDoor: [[92,104],[96,100],[103,98],[111,99],[117,104],[120,111],[120,120],[116,123],[95,123],[92,119]],
};
const folded = {
  shell: [[42,92],[45,87],[54,77],[71,72],[87,72],[94,67],[96,59],[100,56],[114,59],[126,66],
    [130,74],[126,82],[127,91],[134,95],[139,100],[143,109],[142,120],[137,128],[120,131],
    [103,127],[78,125],[58,115],[42,107]],
  jaw: [[14,115],[26,108],[42,101],[56,103],[70,106],[75,115],[70,123],[60,128],[48,127],
    [40,129],[29,126],[20,125],[14,122]],
  paw: [[57,118],[68,112],[81,113],[94,121],[105,124],[116,130],[118,141],[98,143],[68,142],
    [57,139],[51,132]],
  boot: [[121,116],[131,112],[139,115],[143,122],[144,139],[142,143],[126,143],[122,140],[120,131]],
};

function belly(body, x, y, flat) {
  const points = [[x-28,y-10],[x-18,y-23],[x+21,y-24],[x+41,y-14],[x+45,y+4],[x+34,y+14],
    [x-7,y+14],[x-24,y+9]];
  body.poly(points, color.ink);
  body.poly([[x-25,y-10],[x-16,y-20],[x+19,y-21],[x+39,y-12],[x+41,y+3],[x+32,y+12],
    [x-6,y+12],[x-21,y+7]], color.soot);
  const rib = flat ? 4 : 9;
  for (const step of [-16, 0, 16]) {
    const p = x+step;
    body.poly([[p-6,y-12],[p+7,y-16],[p+13,y-9],[p+13,y+4],[p+4,y+8],[p-7,y+6]], color.clay);
    body.line(p-4,y-12,p+6,y-14,color.copper,2);
    body.line(p-5,y+rib,p+10,y+rib-4,color.terra,2);
    body.put(p+3,y-13,color.edge);
  }
}

function mortar(weapon, body, aperture, referenceCenter, tilt, spread, fractures, upper) {
  const [x,y] = aperture, [u,v] = referenceCenter;
  const inset = upper ? 0 : 2;
  body.poly([[x-15+inset,y-1],[x-10,y-9+inset],[x-4,y-12+inset],[x+5,y-10+inset],
    [x+10,y-5],[x+11,y+9],[x-15+inset,y+10]],color.ink);
  body.poly([[x-13+inset,y-1],[x-8,y-7+inset],[x-4,y-10+inset],[x+4,y-8+inset],
    [x+8,y-4],[x+9,y+7],[x-13+inset,y+8]],color.soot);
  body.line(x-12+inset,y+8,x+9,y+7,color.clay,2);
  const offset = [x-u-spread+4,y-v-(upper ? Math.round(spread/4) : 0)];
  place(weapon,references.upright,upper ? upright.upperDoor : upright.lowerDoor,referenceCenter,
    offset,tilt-(spread-4)*(upper ? 0.025 : -0.015));
  weapon.line(x-spread+4,y+4,x+3,y+5,color.ink,4);
  weapon.line(x-spread+6,y+3,x+2,y+4,color.terra,2);
  const grip = [x+3,y+5];
  if (fractures) {
    const a = x-spread;
    weapon.line(a-6,y-11,a-3,y-7,color.ink,2);
    weapon.line(a-3,y-7,a+2,y-9,color.ink,2);
    weapon.line(a+2,y-9,a+4,y-6,color.ink,2);
    weapon.put(a+2,y-7,color.light);
  }
  return {grip,tip:[x-spread+3,y-2]};
}

function runners(weapon, x, y, reach, bent) {
  const end = x - reach;
  const target = y + (bent ? 2 : 0);
  weapon.poly([[end-6,target-3],[end+8,target-6],[x+9,y-5],[x+19,y-3],[x+18,y+2],
    [end+7,target+4],[end-5,target+2]], color.ink);
  weapon.line(end-3,target-1,x+17,y-2,color.clay,4);
  weapon.line(end-2,target-3,x+10,y-4,color.copper,2);
  for (const [u, v] of [[end+3,target+2],[end+15,target+2],[x+14,y+1]]) {
    weapon.ellipse(u,v,3,3,color.ink);
    weapon.ellipse(u,v-1,2,2,color.terra);
    weapon.put(u-1,v-2,color.edge);
  }
  return [end-3,target-2];
}

const poses = {
  'door-kick': { shell:[4,-4,-0.09], jaw:[2,0,0.02], paw:[0,0,-0.04], rear:[0,0,0],
    gates:[12,6], reach:32, orientation:'both-mortar-collars-spring-back'},
  'draw-charge': { shell:[1,2,-0.04], jaw:[-2,0,-0.04], paw:[0,0,0], rear:[0,0,0],
    gates:[14,5], reach:44, orientation:'upper-feed-door-rolls-outward'},
  'seat-charge': { shell:[-3,0,0.055], jaw:[0,0,0.02], paw:[0,0,0.02], rear:[0,0,0],
    gates:[9,12], reach:27, orientation:'low-door-draws-a-charge-inward'},
  'rear-shift': { shell:[7,-6,0.11], jaw:[9,-3,0.02], paw:[8,-5,-0.16], rear:[2,0,-0.09],
    gates:[5,4], reach:29, orientation:'front-claw-rises-as-rear-plates-take-the-load'},
  'rear-set': { shell:[7,-1,-0.065], jaw:[10,1,0.06], paw:[12,0,0.13], rear:[4,0,0.085],
    gates:[5,4], reach:23, orientation:'front-settles-under-the-retracted-kiln'},
  'chimney-flinch': { shell:[8,-5,0.15], jaw:[1,0,0.055], paw:[0,0,0], rear:[1,0,-0.05],
    gates:[10,4], reach:29, hit:[105,44], orientation:'chimney-rolls-away-above-the-front-claw'},
  'armor-flinch': { shell:[5,6,-0.09], jaw:[2,3,-0.075], paw:[-3,0,0.11], rear:[-1,0,0.03],
    gates:[8,10], reach:41, hit:[105,91], orientation:'belly-ribs-compress-beneath-the-lower-chamber'},
  'claw-flinch': { shell:[-4,5,0.08], jaw:[-1,0,0.03], paw:[-11,0,-0.18], rear:[3,0,0.05],
    gates:[6,5], reach:52, hit:[77,130], orientation:'front-claw-splayed-beneath-the-barrel'},
  'stove-wobble': { shell:[4,8,-0.15], jaw:[6,3,0.095], paw:[1,0,0.12], rear:[2,-4,-0.1],
    gates:[11,12], reach:38, hit:[88,116], orientation:'the-two-mortars-tip-over-the-shifted-belly'},
  'shivered-hinge': { shell:[-1,5,0.12], jaw:[5,1,0.07], paw:[-3,0,-0.11], rear:[2,0,0.05],
    gates:[16,6], reach:49, hit:[66,78], broken:true, orientation:'upper-door-cracks-at-the-hinge'},
  'shivered-rest': { shell:[4,2,0.033], jaw:[1,0,0.025], paw:[-1,0,-0.035], rear:[3,0,0.035],
    gates:[13,5], reach:32, broken:true, orientation:'the-cracked-door-stays-ajar'},
};

function render(name, pose, phase) {
  const flat = phase === 2, shape = flat ? folded : upright, reference = references[flat ? 'folded' : 'upright'];
  const body = plane(), weapon = plane(), lowerDoor = plane(), composed = plane();
  const [dx,dy] = pose.shell;
  const anchor = flat ? [97,112] : [92,109];
  const shiftPart = (part, pivot, motion) => place(body, reference, shape[part], pivot, motion.slice(0,2), motion[2]);
  belly(body,85+dx,Math.min(129, (flat ? 125 : 119)+dy),flat);
  shiftPart('shell',anchor,pose.shell);
  shiftPart('jaw',flat ? [61,118] : [63,115],pose.jaw);
  shiftPart('paw',flat ? [72,141] : [83,141],pose.paw);
  shiftPart('boot',flat ? [135,141] : [130,141],pose.rear);
  const center = (x,y) => {
    const cos = Math.cos(pose.shell[2]), sin = Math.sin(pose.shell[2]);
    return [Math.round(anchor[0]+dx+cos*(x-anchor[0])-sin*(y-anchor[1])),
      Math.round(anchor[1]+dy+sin*(x-anchor[0])+cos*(y-anchor[1]))];
  };
  const high = center(60,76), low = center(flat ? 109 : 105,flat ? 119 : 109);
  let grip, tip, offhand;
  const images = {body,weapon};
  if (flat) {
    const mount = [low[0]-29,Math.min(137,Math.max(132,low[1]+17))];
    tip = runners(weapon,...mount,pose.reach,pose.broken);
    grip = [mount[0]+9,mount[1]-3];
    body.ellipse(...grip,4,4,color.terra);
  } else {
    ({grip,tip}=mortar(weapon,body,high,[60,76],pose.shell[2],pose.gates[0],pose.broken,true));
    offhand = {...mortar(lowerDoor,body,low,[105,109],pose.shell[2],pose.gates[1],false,false),
      kind:'side-door',layer:'front'};
    images.offhand=lowerDoor;
  }
  for (let y=0;y<144;y++) for (let x=0;x<size;x++) {
    for (const layer of Object.values(images)) {
      const i=(y*size+x)*4, rgba=layer.albedo;
      if (rgba[i+3]) composed.put(x,y,rgba[i]*65536+rgba[i+1]*256+rgba[i+2]);
    }
  }
  const hit = pose.hit && center(pose.hit[0], flat && pose.hit[1]<110 ? pose.hit[1]+22 : pose.hit[1]);
  return {name,pixels:Object.fromEntries(Object.entries({...images,composed})
    .map(([part,pixels])=>[part,Buffer.from(pixels.albedo).toString('base64')])),
    rig:{phase,grip,tip,hit,offhand,orientation:pose.orientation,weapon_order:'front',loose_layers:{}}};
}

process.stdout.write(JSON.stringify(Object.entries(poses).flatMap(([name,pose])=>
  [render(name,pose,1),render(`phase2-${name}`,pose,2)])));
