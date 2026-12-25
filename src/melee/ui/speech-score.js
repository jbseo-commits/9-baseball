// Times in ms. Offsets are in UTF-16 for DOM Range, beats in spoken syllables.
// First number is the attack, second the space between phrases.
const rhythm = {
  hero: [91, 241], liv: [105, 281], yeon: [80, 195], archer: [72, 184],
  unseen: [111, 310], inner: [109, 300], letter: [85, 220], narrator: [90, 238],
  refuse: [63, 102], whisper: [131, 325], child: [77, 235], keeper: [100, 256],
  karna: [95, 263], sera: [106, 252], ines: [78, 218],
};
const roles = {
  '검은 검사': 'hero', 리브: 'liv', 연: 'yeon', 카르나: 'karna', 세라: 'sera', 이네스: 'ines',
  '관문의 사수': 'archer', '망루의 사수': 'archer', 사수: 'archer', '문 안의 목소리': 'unseen', 아이: 'child', 문지기: 'keeper',
  어머니: 'whisper', '문지기의 어머니': 'whisper', 행렬장: 'unseen', 나루: 'whisper',
};

// These pauses belong to the performance, not to every use of the word.
// A silence before the question, an intake before calling out, a caught breath.
const directions = [
  ['…아직 숨이 붙어 있군. 내 검은?', '아직', 165, .96],
  ['…아직 숨이 붙어 있군. 내 검은?', '내 검은', 155, .71],
  ['나루야. 불이 꺼지기 전에 돌아온다고 했어. 잊은 건 아니지?', '나루야', 0, 1.48],
  ['나루야. 불이 꺼지기 전에 돌아온다고 했어. 잊은 건 아니지?', '잊은 건', 224, 1.31],
  ['나, 여기 갇혔어. 저쪽 큰 문 안에도… 콜록.', '콜록', 99, .68],
  ['여기요! 쪽문 뒤에… 콜록.', '콜록', 96, .68],
  ['두드려 줄래?', '줄래', 93, 1.36],
  ['…내 손은 움직인다. 내가 저 종을 멈추지.', '내가', 144, .84],
  ['그런데 난… 아직 줄을 당길 수 있어.', '아직', 95, 1.25],
  ['얘야, 식기 전에 한 입이라도…', '한 입이라도', 112, 1.37],
  ['거기 서! 더 오면 나도 쏠 수밖에 없어!', '거기 서', 0, .76],
  ['거기 서! 더 오면 나도 쏠 수밖에 없어!', '나도', 175, 1.6],
  ['이렇게 작게 말해도 들리죠?', '들리죠', 180, 1.2],
  ['이렇게 작게 말해도 들리지?', '들리지', 170, 1.21],
  ['네가 살아도 되는 거야.', '살아도', 190, 1.28],
  ['이 물건은 누구의 것이었을까.', '누구의', 170, 1.2],
  ['엄마, 아직 따뜻해요.', '아직', 170, 1.26],
  ['손 치워.', '치워', 46, .65],
  ['잠깐만!', '잠', 0, .72],
  ['지금 들어가면… 못 돌아와.', '못', 92, 1.33],
  ['한 장이면 충분하다.', '충분하다', 103, .89],
  ['이제야 이 손이 내 것 같다.', '내 것', 133, 1.22],
  ['지워진 이름을 부르지 마라.', '부르지 마라', 130, 1.17],
  ['그 문양을 안다.', '안다', 93, 1.26],
  ['그래요? 그럼 더 크게 불러야겠네.', '더 크게', 85, .81],
  ['검을 내려놔. 네가 뭘 들고 있는지는 아나?', '네가', 98, 1.17],
  ['무기 아닌가?', '아닌가', 142, 1.14],
  ['그건 금지된 물건이다.', '금지된', 206, 1.38],
  ['저쪽 갈 때 하나, 올 때 하나.', '올 때', 160, 1.15],
  ['하나는 네가 맡아 둬.', '네가', 126, 1.25],
  ['왜요?', '왜', 60, 1.3],
  ['내가 먼저 돌아가 버리면 어떡해. 표가 있어야 따지지.', '표가 있어야', 190, 1.12],
  ['종이 울렸잖아. 금지된 검을 들고 어떻게 걸어오는 거지?', '어떻게', 164, .85],
  ['나도 몰라. 빗장은 내가 풀 테니', '내가', 98, .85],
  ['…손 떨리는 거, 너한테도 느껴져?', '너한테도', 154, 1.27],
  ['혼자 기다리지 않아도 되는구나.', '혼자', 0, 1.32],
];
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ko') : null;
function syllables(text) {
  if (segmenter) return Array.from(segmenter.segment(text));
  let offset = 0;
  return Array.from(text, segment => {
    const index = offset;
    offset += segment.length;
    return { segment, index };
  });
}

// An interruption, an answer and a silence are different beats.
export function replyGap(text) {
  const last = text.replace(/[”’」\s]+$/, '').at(-1);
  return ({ '!':135, '?':306, '…':470 })[last] ?? 205;
}

// Keep punctuation on the preceding breath. A closing quote takes no extra
// beat. The gap before a reply belongs to the next speaker.
export function speechScore(text, voice, live = false) {
  const role = roles[voice] ?? voice;
  const [step, rest] = rhythm[role] ?? rhythm.narrator;
  const accents = [];
  for (const [line, phrase, pause, pace] of directions) {
    const offset = text.indexOf(line);
    if (offset >= 0) {
      const first = offset + line.indexOf(phrase);
      accents.push({ first, limit:first+phrase.length, pause, pace });
    }
  }
  const beats = [];
  let at = 0, word = 0, pause = 0, knocks;
  for (const { segment, index } of syllables(text)) {
    const end = index + segment.length;
    if (/^[\s”’」.,!?。？！、…·]$/.test(segment) && beats.length) {
      beats.at(-1).end = end;
      if (segment === '…') pause = Math.max(pause, rest * 1.65);
      else if (/[.?!。？！\n]/.test(segment)) pause = Math.max(pause, rest + (segment === '?' ? 49 : 0));
      else if (/[,、·]/.test(segment)) pause = Math.max(pause, rest * .64);
      else if (segment === ' ') pause = Math.max(pause, step * .41);
      word = 0;
      continue;
    }
    if (/^[“‘「\s]$/.test(segment)) continue;
    const accent = accents.find(a => index >= a.first && index < a.limit);
    const emphatic = accent?.first === index || /[!?]/.test(text[end] ?? '');
    at += pause + (accent?.first === index ? accent.pause : 0);
    if (text.startsWith('똑, 똑… 똑.', index)) knocks = { index, at };
    // Match the two close knocks and the reply from audio.js, including
    // when they occur halfway through a longer sentence.
    const knock = segment === '똑' && knocks && index - knocks.index <= 6;
    if (knock) at = knocks.at + [0,220,850][(index - knocks.index) / 3];
    beats.push({ start:beats.at(-1)?.end ?? 0, end, at, strong:!!(knock || emphatic), knock:!!knock });
    const length = accent?.pace ?? 1;
    at += step * length * (word === 0 ? 1.12 : word > 2 ? .89 : 1) * (emphatic ? 1.22 : 1);
    word++;
    pause = segment === '…' ? rest * 1.42 : 0;
  }
  if (beats.length) beats.at(-1).end = text.length;
  // Never postpone a card, dismissal or auto-turn. At combat speed the
  // complete line is already readable and the light travels over it.
  // Keep the door sound in time even if a very long reply follows.
  const fixed = !live && knocks ? knocks.at + 850 : 0;
  const factor = Math.min(1, Math.max(1, (live ? 450 : 4600) - fixed) / Math.max(1, (beats.at(-1)?.at ?? 0) - fixed));
  for (const beat of beats) beat.at = Math.round(beat.at <= fixed ? beat.at : fixed + (beat.at - fixed) * factor);
  return beats;
}
