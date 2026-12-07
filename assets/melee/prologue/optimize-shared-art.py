"""Lossless cache of the existing character/card PNGs; originals and displayed pixels stay unchanged."""
from pathlib import Path
from PIL import Image
import hashlib, json

root = Path(__file__).resolve().parents[3]
cache = root / 'assets/runtime-opt'
manifest_path = cache / 'manifest.json'
manifest = json.loads(manifest_path.read_text())
savings = 0
for src in sorted((root / 'assets/melee/premiere').glob('*.png')):
    sha = hashlib.sha1(src.read_bytes()).hexdigest()
    target = cache / f'{sha[:12]}-{src.stem}.webp'
    original = Image.open(src).convert('RGBA')
    original.save(target, lossless=True, method=6, exact=True)
    decoded = Image.open(target).convert('RGBA')
    assert original.tobytes() == decoded.tobytes(), f'RGBA mismatch: {src}'
    assert target.stat().st_size < src.stat().st_size
    manifest[sha] = dict(file=target.name, src=str(src.relative_to(root / 'assets')), size=list(original.size))
    savings += src.stat().st_size - target.stat().st_size
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
print(f'Lossless cache saves {savings:,} bytes; all originals retained')
