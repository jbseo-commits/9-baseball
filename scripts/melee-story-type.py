"""Build the dialogue and gate heading subsets from the same pinned OFL source as the title.

Run again whenever a line gains a new syllable: tests/melee/story-fonts.test.js names the missing ones."""
from hashlib import sha256
from json import loads
from pathlib import Path
from subprocess import run
from sys import argv
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
font = Path(argv[1])
if sha256(font.read_bytes()).hexdigest() != '7f90ab20250911560212cc5819c7b205f9c6644bb96b65095d89fcae096bbf58':
    raise SystemExit('Expected SongMyung-Regular.ttf from google/fonts@06834ea1')
campaign = root / 'src/melee/campaign'
# Every page read in this face, and the headings painted over the gate.
faces = {
    'story-voices': ('world-lore gate-passage gate-memories road-lamp road-voices hearth journey '
                     'return-stories return-traces fire-stories fire-talk').split(),
    'gate-captions': 'gate-story gate-fighter-stories ego-gate'.split(),
}
roster = loads((root / 'docs/melee/enemy-roster/roster.json').read_text())
for face, pages in faces.items():
    corpus = ''.join((campaign / (name + '.js')).read_text() for name in pages)
    # A rematch may use any enemy's name in its heading.
    if face == 'story-voices':
        corpus += ''.join(foe['name'] for foe in roster['enemies'])
    glyphs = ' ,.!?…·“”‘’0123456789二十步' + ''.join(sorted({c for c in corpus if '가' <= c <= '힣'}))
    target = root / 'assets/melee/premiere/fonts' / (face + '.woff')
    with TemporaryDirectory() as folder:
        text = Path(folder) / 'dialogue.txt'
        text.write_text(glyphs)
        run(['pyftsubset', str(font), f'--text-file={text}', '--flavor=woff',
             '--name-IDs=*', '--name-languages=*', f'--output-file={target}'], check=True)
    print(face, len(glyphs), target.stat().st_size)
