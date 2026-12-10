# 검은 검사 · 철야 봉쇄 — Mastery VFX (`ironPoint-crush`)

칼끝 접점에 수직 강철 빗장과 교차 봉쇄 격자를 박아 넣는 완성기 VFX

- **Fighter**: `hero`
- **Mastery Key**: `ironPoint-crush`
- **Cell**: `160x160` × 6 frames (`960x160` `#ff00ff` matte sprite sheet)
- **Anchor (contact socket)**: `[150, 95]`
- **Timing (`ms`)**: `[40, 40, 42, 56, 50, 40]` (`contact` index = `3`)
- **Palette (7 colors)**: `#1a1218, #252c45, #445d84, #7ea6cf, #b8d2e6, #e2edf5, #fbf5e6`
- **Build**: `python3 render.py`
