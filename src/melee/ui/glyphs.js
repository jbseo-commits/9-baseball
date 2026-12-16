// 각인 문양 (가안 2026-12-16): silhouettes from game-icons.net, CC BY 3.0.
// The SVGs under assets/melee/ui-icons/ are byte-identical to game-icons/icons @ 82d9488;
// authors and source addresses are in assets/melee/ui-icons/NOTICE.txt.
const SOURCES = import.meta.glob('../../../assets/melee/ui-icons/*/*.svg', { query: '?raw', import: 'default', eager: true });

// Every game-icons SVG starts with a black square behind the white mark; only the mark is ours to draw.
const BACKDROP = 'M0 0h512v512H0z';
const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/;

const parse = (svg) => [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((d) => d !== BACKDROP && PATH_DATA.test(d));

const PATHS = Object.fromEntries(Object.entries(SOURCES).map(([file, svg]) => [
  file.replace(/^.*ui-icons\//, '').replace(/\.svg$/, ''),
  parse(svg),
]));

/** The path data of one mark, by `author/name`; empty when the file is missing. */
export const glyphPaths = (name) => PATHS[name] ?? [];
export const GLYPH_NAMES = Object.keys(PATHS).sort();

/** One mark per word a card uses for its job (depthRoles) and per older role label (ROLE_LABEL, 정밀). */
export const ROLE_GLYPH = Object.freeze({
  베기: 'lorc/broadsword',
  위험: 'lorc/heart-drop',
  뽑기: 'faithtoken/card-draw',
  기력: 'lorc/power-lightning',
  축: 'delapouite/stack',
  소모: 'carl-olsen/flame',
  방어: 'lorc/checked-shield',
  정밀: 'lorc/archery-target',
  전용기: 'lorc/sword-spin',
  강화: 'lorc/anvil',
  이동: 'lorc/sprint',
  마무리: 'lorc/sword-wound',
  회피: 'lorc/wingfoot',
});

/** The 규칙 유물 have no drawn item: each is a struck seal with its own mark. */
export const RELIC_GLYPH = Object.freeze({
  'first-edge': 'delapouite/sword-brandish',
  'light-pack': 'delapouite/light-backpack',
  'ember-keeper': 'lorc/fire-bowl',
  'deep-grain': 'delapouite/stone-stack',
  'rage-reversal': 'lorc/shield-reflect',
});

/** game-icons.net asks for "Icons made by {author}"; folder → the name its licence list gives. */
export const GLYPH_AUTHORS = Object.freeze({
  lorc: 'Lorc',
  delapouite: 'Delapouite',
  faithtoken: 'Faithtoken',
  'carl-olsen': 'Carl Olsen',
});
