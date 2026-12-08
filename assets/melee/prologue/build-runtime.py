"""Normalize the authored atlas to the game's sprite density. Requires Pillow."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
image = Image.open(root / 'source/yeon-poses.png').convert('RGBA')
assert image.size == (2172, 724), 'Update the atlas rectangles if the source changes'
image.resize((543, 181), Image.Resampling.NEAREST).save(root / 'yeon-poses.webp', quality=90, method=6)
