"""Encode or check pixel-identical WebP derivatives of the approved runtime atlases."""

import argparse
from pathlib import Path

from PIL import Image, ImageChops


def check_pixels(source, target):
    with Image.open(target) as encoded:
        assert encoded.size == source.size, f'{target}: dimensions differ'
        difference = ImageChops.difference(source, encoded.convert('RGBA'))
    red, green, blue, alpha = difference.split()
    visible = source.getchannel('A').point(lambda value: 255 if value else 0)
    assert not alpha.getbbox(), f'{target}: alpha differs'
    assert all(not ImageChops.multiply(channel, visible).getbbox() for channel in (red, green, blue)), (
        f'{target}: visible pixels differ'
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify existing derivatives without writing them.')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    files = sorted(root.glob('*/atlas.png'))
    assert len(files) == 80, f'expected 80 source atlases, found {len(files)}'
    before = after = 0
    for path in files:
        with Image.open(path) as original:
            source = original.convert('RGBA')
        target = path.with_suffix('.webp')
        if not args.check:
            source.save(target, 'WEBP', lossless=True, quality=100, method=6)
        check_pixels(source, target)
        before += path.stat().st_size
        after += target.stat().st_size
    assert after < before, 'runtime derivatives must reduce the total size'
    print(f'{len(files)} atlases have identical visible pixels and alpha ({after:,} B from {before:,} B)')


if __name__ == '__main__':
    main()
