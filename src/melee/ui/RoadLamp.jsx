import { Speech } from './Speech.jsx';
import { StoryVoice } from './StoryVoice.jsx';
import React from 'react';
import { fighterPortrait } from '../art/premiere.js';
import { catchAt, lampHeight, lampSheet, lampWidth, paintRoadLamp } from '../art/road-lamp.js';
import { usePaintedCut } from './painted-cut.js';
import './road-lamp.css';

export function Lamp({ road, onSound }) {
  const surface = usePaintedCut({
    source: lampSheet, end: 3900, poster: 3900, onSound,
    paint: (g, image, _, time) => paintRoadLamp(g, image, road, time),
    sounds: road.lit ? [[catchAt,'glass']] : [[450,'rope']],
  });
  return <div aria-hidden="true" className="road-hanger">
    <canvas ref={surface} width={lampWidth} height={lampHeight} />
  </div>;
}

export function RoadStory({ cut, reading }) {
  const { road, goal } = cut;
  return <>
    <header>
      <p className="world-cut-kicker">{cut.kicker}</p>
      <h2 id="world-stop-title" className="story-heading">{cut.title}</h2>
    </header>
    {reading ? <div className="road-margins">
      {cut.lines.map(line => <p key={line}>{line}</p>)}
      <h3>{goal.goal}</h3>
      <p>{goal.why}</p>
      <p className="road-letter"><b>{goal.voice[0]}</b> <Speech who="letter">“{goal.voice[1]}”</Speech></p>
      {cut.note && <aside><h3>지도 귀퉁이에</h3><p>{cut.note}</p></aside>}
    </div> : <>
      <p className="world-cut-line road-observation" style={{ '--i': 0 }}>{road.detail}</p>
      <p className="world-cut-line road-letter" style={{ '--i': 1 }}>
        <b>연의 메모</b> <Speech who="letter" live delay={730}>{road.message}</Speech>
      </p>
      <div className="world-cut-line road-dialogue" style={{ '--i': 2 }}>
        <img alt="" src={fighterPortrait(road.fighter, 'face')} />
        <StoryVoice who={road.speaker} side="left" delay={1280}>“{road.voice}”</StoryVoice>
      </div>
    </>}
  </>;
}
