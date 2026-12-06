"""Shared native registration for authored nine-ward sheets."""

from PIL import Image
from sprite_gen.frames.extract import (
    apply_palette,
    component_group_image,
    connected_components,
    grid_snap_downscale,
    remove_chroma_background,
)

CELL, PIVOT = 160, (80, 144)


def read_palette(atlas):
    colors = sorted(p[:3] for _, p in atlas.getcolors(atlas.width * atlas.height) if p[3])
    if not 0 < len(colors) <= 48:
        raise ValueError(f"Expected an existing palette with at most 48 colors, got {len(colors)}")
    return colors


def isolate_nine(original):
    keyed = remove_chroma_background(
        original, (255, 0, 255), 52, 100, 40,
        unmix_reach=2, spill_require_hue=True, spill_max_fraction=0,
    )
    components = sorted(
        (c for c in connected_components(keyed) if c["area"] >= 2500),
        key=lambda c: c["bbox"][1],
    )
    if len(components) != 9:
        raise ValueError(f"Expected nine separate poses, found {len(components)}")
    return [
        component_group_image(keyed, [component], padding=0)
        for start in range(0, 9, 3)
        for component in sorted(components[start:start + 3], key=lambda c: c["bbox"][0])
    ]


def register_cell(figure, palette, foot, pitch, front_foot):
    frame = grid_snap_downscale(figure, pitch, detail_bias=True)
    apply_palette(frame, palette)
    left, top, right, bottom = frame.getbbox()
    x = front_foot - round(foot / pitch)
    y = PIVOT[1] + 1 - bottom
    if x + left < 3 or x + right > CELL - 3 or y + top < 3:
        raise ValueError(f"Ward clips at ({x}, {y})")
    cell = Image.new("RGBA", (CELL, CELL))
    cell.paste(frame, (x, y))
    if set(cell.getchannel("A").tobytes()) != {0, 255} or cell.getbbox()[3] != PIVOT[1] + 1:
        raise ValueError("Ward has invalid alpha or floor")
    return cell


def extract_cells(original, palette, front_feet, pitch, front_foot):
    return [
        register_cell(figure, palette, foot, pitch, front_foot)
        for figure, foot in zip(isolate_nine(original), front_feet, strict=True)
    ]
