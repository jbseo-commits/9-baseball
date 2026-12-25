import React from 'react';
import { ARCHER_ART, CELL } from '../art/assets.js';
import hero from '../../../assets/melee/travel/hero.png';
import { openingSheet } from '../art/opening-story.js';
import atlas from '../../../assets/melee/prologue/bread-at-gate.json';
import { usePaintedCut } from './painted-cut.js';
import { speechScore, replyGap } from './speech-score.js';

export const towerCall = 640;
export function towerMarks(prose) {
  let next = towerCall;
  const marks = prose.split('\n').map((line,i) => {
    const start = next;
    next += speechScore(line, i ? '검은 검사' : '망루의 사수').at(-1).at + replyGap(line);
    return start;
  });
  return { answer:marks[1], warning:next };
}

// The bow is never loosed in this memory. The tip of the upright blade
// catches the sentry's eye, then the bow comes down to cover it.
function tower(g, sentry, stones, t, sword, {answer,warning}) {
  const raised = t >= answer - 120;
  const aim = t >= warning - 130;
  const pose = aim ? 'archer-draw-low' : t < 390 ? 'archer-idle' : 'archer-nock';
  const f = ARCHER_ART.frameAt(ARCHER_ART.clip(pose), (t - (aim ? warning - 130 : 0))/1000);
  g.clearRect(0,0,300,204);
  g.imageSmoothingEnabled = false;
  // A parapet higher than the road makes the downward aim legible.
  if (stones) {
    g.drawImage(stones,...atlas.wall,164,133,180,72);
    for (const x of [-12,78,168,258]) g.drawImage(stones,...atlas.step,x,180,90,10);
  }
  g.fillStyle='#080915';
  g.fillRect(0,189,300,15);
  g.fillStyle='#120f1acd';
  g.fillRect(44,179,86,4);
  g.fillRect(185,131,83,4);
  g.drawImage(sentry,f.x,f.y,CELL,CELL,146,-11,160,160);
  if (sword) g.drawImage(sword,raised ? 160 : 0,160,160,160,1,36,160,160);
  // Catch travels once, from guard to point, on the upward glance.
  const catchAt = (t-answer)/355;
  if (catchAt >= 0 && catchAt < 1 && sword) {
    const y = Math.round(91 - catchAt*62);
    g.fillStyle='#fff8c5';
    g.fillRect(98,y,2,5);
    g.fillRect(94,y+2,10,1);
  }
  for (let i=0;i<26;i++) {
    const k = (t+i*703)%4160/4160;
    g.fillStyle = i%3 ? '#ffb05a9b' : '#ffecaa';
    g.fillRect(Math.round(305-k*320),Math.round(43+i*73%161 - k*31+Math.sin(12*k+i)*5),i%3+1,1);
  }
  return aim ? 'warning' : raised ? 'answer' : 'challenge';
}

export function Watchtower({ prose, onSound }) {
  const marks = towerMarks(prose);
  const ref = usePaintedCut({
    source:ARCHER_ART.url, plate:openingSheet, foreground:hero, followVoice:true,
    end:marks.warning+2320, poster:marks.warning+460, onSound,
    sounds:[[390,'nock'],[marks.answer-120,'swordLift'],[marks.warning-130,'draw']],
    paint:(...args) => tower(...args,marks),
  });
  return <canvas className="tower-duel" width="300" height="204" ref={ref} />;
}
