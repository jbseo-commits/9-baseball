import { Speech, finishSpeech } from './Speech.jsx';
import React from 'react';
import { fighterPortrait } from '../art/premiere.js';
import './story-voice.css';

// The person in the picture isn't always the one speaking. In particular the
// kiln mother answers without words, and the voices from the shore stay unseen.
const cast = { '검은 검사': 'hero', 리브: 'liv', 연: 'yeon' };

export function StoryVoice({ who, children, className = '', portrait = false, side, delay = 0, kind, ...props }) {
  const actor = cast[who];
  const from = side ?? (actor === 'hero' || actor === 'liv' ? 'left' : 'right');
  const type = kind ?? (/의 (전갈|쪽지|메모)$/.test(who) ? 'letter' : actor || 'unseen');
  return <blockquote className={'story-voice ' + className} data-tone={type} data-side={from}
    onClick={e => { if (finishSpeech(e.currentTarget.querySelector('[data-speech]'))) e.stopPropagation(); }}
    style={{ '--voice-delay': delay + 'ms' }} {...props}>
    {portrait && actor && (actor === 'yeon'
      ? <i className="voice-face voice-yeon" aria-hidden="true" />
      : <img className="voice-face" alt="" src={fighterPortrait(actor, 'face')} />)}
    <span className="voice-ink">{who && <b>{who}</b>}
      <Speech who={type === 'letter' ? type : who} delay={delay}>{children}</Speech></span>
  </blockquote>;
}

// In scripted exchanges each quote is a separate turn. Do not infer an
// identity from punctuation in unassigned diary entries or found letters.
export function Dialogue({ text, speakers, delay = 0 }) {
  let turn = 0;
  return text.split(/(“[^”]+”)/).map((part, i) => {
    if (!part.trim()) return null;
    const speaker = i % 2 ? speakers?.[turn++] : null;
    return speaker
      ? <StoryVoice key={i} who={speaker} className="spoken-turn" delay={delay}>{part}</StoryVoice>
      : <p key={i}><Speech who="stage">{part.trim()}</Speech></p>;
  });
}

// Keep a single accessible sentence, including the spaces. Only the light on
// the type moves. A tap, keyboard navigation or reduced motion never has to wait.
export function Resonance({ children, speakers = [] }) {
  let turn = 0;
  return children.split(/(똑, 똑… 똑\.|종소리\.|끼익\.|“[^”]+”)/).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part === '똑, 똑… 똑.') return <Speech key={i} who="yeon" className="story-knock">{part}</Speech>;
    if (part.startsWith('“')) return <Speech key={i} who={speakers[turn++] ?? 'inner'} className="story-echo">{part}</Speech>;
    return <span key={i} className="story-echo">{part}</span>;
  });
}
