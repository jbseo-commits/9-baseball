# pixelfx (vendored)

출처: https://github.com/patch-gg/pixelfx · 커밋 a84159688af3ca37a4be05a0d422b94451b2e24e (2026-10-31) · MIT (LICENSE).
가져온 것: `src/core/*`, `src/fx/impacts/{_lib,bullet-impact,crit-hit,hit-spark,blunt-hit,impact-frame}.js` 등 원본 그대로. 수정하지 않는다(색·크기는 호출 옵션으로).
사용처: `src/duel/shot-pixelfx.js` (사격 모드), `src/duel/contact-pixelfx.js` (일반 타격 접점 임팩트·홈런 impact-frame 컷).

## 근딜 환생 미리보기 추가분

출처 커밋 5294518ce7c72e48b6100a744596e0acf57f2826 (2026-11-12). 위 기존 파일(core·impacts·ui)은 이 커밋과 바이트 단위로 같음을 확인했다.
추가한 원본 그대로의 파일:

- `fx/impacts/{parry,ricochet,heavy-landing}.js`
- `fx/melee/{_lib,double-slash,heavy-cleave,thrust}.js`
- `fx/lightning/{_lib,charge-up}.js`, `fx/arcane/{_lib,spell-charge}.js`
- `fx/projectiles/{_lib,arrow}.js`, `fx/weather/{_lib,fog}.js`

사용처: `src/melee/stage/fx.js` (패링 섬광·가드 불꽃·도탄·피격·결정타 참격·충전·화살·데미지 숫자·안개 레시피),
`src/melee/stage/pixel-layer.js` (색/빛 버퍼를 Pixi 텍스처 두 장으로 올림), `src/melee/stage/stage.js` (임팩트 프레임 전체 화면 컷).

원 저장소 NOTICE: `src/core/sim.js`와 impacts 효과는 Sprite Fusion의 오픈소스 픽셀 VFX
(https://www.spritefusion.com/pixel-art-vfx, Copyright (c) 2026 Hugo Duprez, MIT)를, `src/core/act.js`는
Hollow Crown(https://github.com/rehan-remade/hollow-crown, Copyright (c) 2026 rehan-remade, MIT)을 각색했다.
원 저장소의 Patch Pixel 폰트(gallery/fonts)는 MIT가 아니며 가져오지 않았다.
