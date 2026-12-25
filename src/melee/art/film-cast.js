// 메뉴에 서는 인물 (덱 선택, 보상, 성장, 연습). 전투와 같은 영상의 장을 docs/melee/pixel-redraw/film-cards/menu.py가 모아 둔다.
import book from '../../../assets/melee/film-cards/cast.json';

const sheets = import.meta.glob('../../../assets/melee/film-cards/*.webp', { eager: true, query: '?url', import: 'default' });
const url = name => sheets[`../../../assets/melee/film-cards/${name}.webp`];

const cellOf = ({ cell, columns, rows }, slot) => ({ slot, cell, columns, rows, x: slot % columns * cell, y: Math.floor(slot / columns) * cell });
const grid = ({ cell, columns, rows }) => ({ cell, columns, rows });

/** 전용기와 완성기의 대표 장. 완성기는 'scarfBreak-breach'처럼 부른다. */
export function filmPicture(fighter, kind) {
  const cast = book[fighter], play = cast?.plays[kind];
  return play ? { url: url(fighter), ...cellOf(cast, play.poses.at(-1)) } : null;
}

/** 카드가 하는 일을 보여 주는 네 장. 제 동작이 없는 카드는 막는 모양이나 역할로 고른다. */
export function filmPlay(fighter, card, mode) {
  const cast = book[fighter];
  const { kind, shape, role } = card;
  const name = mode ? `${kind}-${mode}`
    : cast.plays[kind] ? kind
      : role === 'cover' ? { row: 'row', cross: 'cross' }[shape] ?? 'point'
        : card.strike ? 'quickCut'
          : { move: 'move', finisher: 'finisher', evade: 'evade' }[role] ?? (card.counterBonus ? 'ready' : 'mod');
  const { poses, tip } = cast.plays[name] ?? cast.plays[kind];
  return { url: url(fighter), ...grid(cast), poses: poses.map(slot => cellOf(cast, slot)), tip };
}

/** 덱 선택의 시연 한 번: 화살을 쳐 내고 전용기로 잇는다. */
export function filmShow(fighter, kind) {
  const show = book[fighter]?.shows[kind];
  return show ? { ...show, fighter, kind, url: url(`${fighter}-${kind}`) } : null;
}
