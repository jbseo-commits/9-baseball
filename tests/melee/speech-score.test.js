import { expect, it } from 'vitest';
import { replyGap, speechScore } from '../../src/melee/ui/speech-score.js';
import { FIRES } from '../../src/melee/campaign/fire-stories.js';
import { gatePassage } from '../../src/melee/campaign/gate-passage.js';
import { STORY_START, storyScene } from '../../src/melee/campaign/gate-story.js';
import { egoOpening } from '../../src/melee/campaign/ego-gate.js';

function gap(line, word, who) {
  const beats = speechScore(line, who);
  const i = beats.findIndex(b => b.start === line.indexOf(word));
  return beats[i].at - beats[i-1].at;
}

it('keeps broken-down Hangul, combined glyphs, quotes and trailing punctuation intact', () => {
  const text = '“빗물, é… 🗡️!”';
  expect(speechScore(text, 'inner').map(b => text.slice(b.start,b.end)))
    .toEqual(['“빗', '물, ', 'é… ', '🗡️!”']);
  expect(speechScore('   ', '연')).toEqual([]);
});

it('lets a word, comma, full stop, question and faltering voice breathe for different lengths', () => {
  const gaps = [' ', ', ', '. ', '? ', '… '].map(x => gap('한' + x + '번', '번', '검은 검사'));
  expect(gaps.every((ms,i) => !i || ms > gaps[i-1])).toBe(true);
  const duration = who => speechScore('오늘은 길이 참 멀었어.', who).at(-1).at;
  expect(duration('리브')).toBeGreaterThan(duration('검은 검사'));
  expect(duration('연')).toBeLessThan(duration('검은 검사'));
});

it('replies to an outcry sooner than to a question or a trailing whisper', () => {
  expect(replyGap('“거기 서!”')).toBeLessThan(replyGap('알았어.'));
  expect(replyGap('알았어.')).toBeLessThan(replyGap('“나루야?”'));
  expect(replyGap('“나루야?”')).toBeLessThan(replyGap('“얘야…”'));
});

it('directs the two waking questions and the hesitation before the sentry shoots', () => {
  const [,hero] = egoOpening(STORY_START, 'hero').lines[1];
  const [,liv] = storyScene(STORY_START, 'liv').lines.find(([who]) => who === 'fighter');
  expect(gap(hero, '아직', 'hero')).toBeGreaterThan(420);
  expect(gap(hero, '내 검은', 'hero')).toBeGreaterThan(320);
  expect(gap(liv, '잊은 건', 'liv')).toBeGreaterThan(450);
  expect(gap('“거기 서! 더 오면 나도 쏠 수밖에 없어!”', '나도', 'archer')).toBeGreaterThan(190);
});

it('locks the three knocks to the door sound even in a long sentence', () => {
  for (const fighter of ['hero','liv']) {
    const [,text] = gatePassage({ fighter, response:'knock' })[0].lines[0];
    for (const line of [text, '들려? ' + text + '기다려. '.repeat(40)]) {
      const knocks = speechScore(line, '연').filter(beat => beat.knock);
      expect(knocks.map(b => b.at - knocks[0].at)).toEqual([0,220,850]);
    }
  }
});

it('keeps even long combat interjections within the fast turn window', () => {
  const text = '혼자 기다리지 않아도 되는구나.';
  const live = speechScore(text, 'liv', true);
  expect(live.at(-1).at).toBeLessThanOrEqual(450);
  expect(live.at(-1).end).toBe(text.length);
  expect(live.map(b => b.start)).toEqual(speechScore(text, 'liv').map(b => b.start));
});

it('scores every camp question and both replies without dropping or repeating syllables', () => {
  for (const [fighter, stories] of Object.entries(FIRES)) {
    for (const story of stories) {
      for (const [who,text] of [[story.voice,story.question], ...story.answers.map(a => [fighter,a.line])]) {
        const beats = speechScore(text, who);
        expect(beats.map(b => text.slice(b.start, b.end)).join('')).toBe(text);
        expect(beats.every((b,i) => !i || b.at > beats[i-1].at)).toBe(true);
        expect(beats.at(-1).at).toBeLessThanOrEqual(4600);
      }
    }
  }
});
