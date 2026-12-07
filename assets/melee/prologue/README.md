# 연 — 관문 NPC

성인 여성(28세), 문 안의 생존자. 상아색 목도리, 황토색 짧은 망토, 짙은 청록색 옷과 가죽 가방.
기존 `premiere/archer-portrait.png`와 `bg-gate.webp`를 팔레트·밀도 참고로 사용한 오리지널 이미지 생성 자산이다.

- `source/yeon-first.png`: 첫 생성 원본. 포즈 사이 배경 찌꺼기가 있어 게임에는 사용하지 않는다.
- `source/yeon-poses.png`: 이미지 편집 도구로 찌꺼기만 제거한 투명 배경 원본, 2172×724.
- `yeon-poses.webp`: 543×181 런타임 파생본. 최근접 축소, WebP quality 90. 원본은 빌드에 포함하지 않는다.
- `build-runtime.py`: 기계적인 해상도·파일 포맷 변환. `python assets/melee/prologue/build-runtime.py`로 재현한다.

서로 다른 네 포즈는 대기, 물병을 받기 위한 낮은 손, 걸쇠를 버티는 두 팔, 지도 전달이다. 네 개의 키포즈이며 연속 보행 애니메이션이라고 부르지 않는다. 인물은 문 안에 머물고 문짝·물병·종줄·카메라가 별도로 움직인다. UV 사각형은 `src/melee/stage/prologue/gate-stage.js`에 있다.

## 생성 지시

Production 2D pixel NPC pose atlas. Distinct original Yeon, age 28 adult woman; ivory scarf, muted ochre short rain cloak, dark teal practical clothes, cropped dark brown hair, expressive adult face, leather boots and satchel, no weapon. Four poses in one row: standing alert facing left; crouching and reaching left to accept water; bracing both palms against a wooden bar not drawn; extending a folded map to the left. Chunky crisp pixel clusters, dark outline and four tone values. Stable face, costume and feet baseline, transparent gutters. No scene, ground, labels or watermarks.

## 정리 편집 지시

Preserve the four character poses, positions, sizes, costume and colors. Remove only stray horizontal gray-brown bands and rectangular smears between or behind the second and third figures. Keep the outstretched hands intact, all non-character pixels transparent, no added elements or text.

원본 생성 및 정리는 imagegen으로 수행했다. 실사 모션 캡처나 외부 캐릭터 스프라이트를 사용하지 않았다.

## 공유 아트의 무손실 캐시

긴 Pages 프리뷰 경로까지 60MiB 예산을 지키기 위해 기존 premiere 인물·카드 PNG의 무손실 WebP 파생본을 기존 `assets/runtime-opt` 해시 캐시에 등록한다. `python assets/melee/prologue/optimize-shared-art.py`로 재현한다. RGBA 픽셀 차이가 없음을 검사하며, 원본·화면 크기·일러스트는 바꾸지 않는다.
