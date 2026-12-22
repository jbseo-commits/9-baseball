"""Build the dialogue subset from the same pinned OFL source as the title."""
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
pages = ('world-lore gate-passage gate-memories road-lamp road-voices hearth journey '
         'return-stories return-traces fire-stories fire-talk').split()
corpus = ''.join((root / 'src/melee/campaign' / (name + '.js')).read_text() for name in pages)
# A rematch may use any enemy's name in its heading.
roster = loads((root / 'docs/melee/enemy-roster/roster.json').read_text())
corpus += ''.join(foe['name'] for foe in roster['enemies'])
glyphs = ' ,.!?…·“”‘’0123456789' + ''.join(sorted({c for c in corpus if '가' <= c <= '힣'}))
target = root / 'assets/melee/premiere/fonts/story-voices.woff'
with TemporaryDirectory() as folder:
    text = Path(folder) / 'dialogue.txt'
    text.write_text(glyphs)
    run(['pyftsubset', str(font), f'--text-file={text}', '--flavor=woff',
         '--name-IDs=*', '--name-languages=*', f'--output-file={target}'], check=True)
print(len(glyphs), target.stat().st_size)
