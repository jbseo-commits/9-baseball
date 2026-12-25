# 연 — 관문 NPC

성인 여성(28세), 문 안의 생존자. 상아색 목도리, 황토색 짧은 망토, 짙은 청록색 옷과 가죽 가방.
기존 `premiere/archer-portrait.png`와 `bg-gate.webp`를 팔레트·밀도 참고로 사용한 오리지널 이미지 생성 자산이다.

- `source/yeon-first.png`: 첫 생성 원본. 포즈 사이 배경 찌꺼기가 있어 게임에는 사용하지 않는다.
- `source/yeon-poses.png`: 이미지 편집 도구로 찌꺼기만 제거한 투명 배경 원본, 2172×724.
- `yeon-poses.webp`: 543×181 런타임 파생본. 최근접 축소, WebP quality 90. 원본은 빌드에 포함하지 않는다.
- `build-runtime.py`: 기계적인 해상도·파일 포맷 변환. `python assets/melee/prologue/build-runtime.py`로 재현한다.

위 네 포즈 자산은 이전 버전이다. 2026-12-08 사용자 검수에서 고정된 웅크림과 실제 퇴장 부재가 지적되어 아래 새 시트로 런타임을 교체했다.

## 문턱을 나오는 연 — 2026-12-08

- `source/yeon-exit-first.png`: 새 4×4 시트 최초 생성. 기존 연의 얼굴·복장과 관문 색감을 참고한 원본.
- `source/yeon-exit.png`: 동일 시트의 외곽 붉은 잔상을 이미지 생성 도구로 정리한 최종 원본, 1254×1254 RGBA.
- `source/postern.png`: 별도로 생성한 고딕 석조 쪽문. 열린 어두운 내부와 깨진 청록색 벽돌, 나무 문짝/인물/줄 없음. 1122×1402 RGBA.
- `yeon-exit.webp`, `yeon-exit.json`: 128×128 셀 16개. 발 기준점 `(64,118)`. 원본의 모든 셀에 같은 0.36 배율을 적용하며, 프레임별로 키를 정규화하지 않는다.
- `postern.webp`: 120×150 런타임 석조 세트.
- `build-exit.py`: 최근접 축소·발 기준 정렬·포맷 변환만 수행한다. `python assets/melee/prologue/build-exit.py`로 재현한다. 알파 128 이상의 경계는 발 기준점 측정에만 쓰며 원본 픽셀을 다시 그리거나 지우지 않는다.

16개 포즈: 대기, 낮게 받기, 걸쇠 지지, 걸쇠 놓기, 일어나기, 기립, 왼발 착지, 통과, 오른발 착지, 통과, 정지, 휴식, 물병 건네기, 빈손, 지도 펼치기, 지도 들기. 보행은 실제 다리가 다른 네 포즈를 반복하며 문턱에서 바깥으로 두 걸음 이동한다. 16개 보행 프레임이나 실사 모션 캡처라고 주장하지 않는다. 원본 생성과 잔상 정리는 imagegen으로 수행했다.

제작 지시의 핵심: 기존 연의 성인 얼굴·짧은 갈색 머리·상아 목도리·황토 망토·청록 옷·가죽 부츠를 유지한다. 4×4 고정 셀, 투명 배경, 같은 얼굴/의상/축척. 걸쇠에서 손을 떼고 몸을 펴는 연결 포즈, 양발 착지와 통과가 구별되는 오른쪽 보행, 정지 및 물병/지도 전달 동작을 그린다. 소품·대사·배경·글자·색 테두리를 추가하지 않는다. 정리 편집에서는 포즈·구도·해부학을 유지하고 외곽의 붉은 잔상만 제거한다.

`gate-stage.js`는 문 안에서 UV 사각형으로 인물을 잘라 GPU 중첩 마스크를 피한다. 문이 열린 뒤에는 완전한 프레임을 사용한다. 문짝에 달린 걸쇠와 화살은 같은 컨테이너에서 회전하고, NPC는 문턱을 넘을 때 배우 레이어로 이동한다. `yeon-motion.js`의 발 좌표와 바닥 그림자는 함께 움직인다. `rope.js`의 종줄은 배우 뒤의 정수 픽셀 곡선이며, 매듭 접점만 앞에 있다. 종쪽 고정 구간은 절단 후에도 유지된다.

## 생성 지시

Production 2D pixel NPC pose atlas. Distinct original Yeon, age 28 adult woman; ivory scarf, muted ochre short rain cloak, dark teal practical clothes, cropped dark brown hair, expressive adult face, leather boots and satchel, no weapon. Four poses in one row: standing alert facing left; crouching and reaching left to accept water; bracing both palms against a wooden bar not drawn; extending a folded map to the left. Chunky crisp pixel clusters, dark outline and four tone values. Stable face, costume and feet baseline, transparent gutters. No scene, ground, labels or watermarks.

## 정리 편집 지시

Preserve the four character poses, positions, sizes, costume and colors. Remove only stray horizontal gray-brown bands and rectangular smears between or behind the second and third figures. Keep the outstretched hands intact, all non-character pixels transparent, no added elements or text.

원본 생성 및 정리는 imagegen으로 수행했다. 실사 모션 캡처나 외부 캐릭터 스프라이트를 사용하지 않았다.

## 공유 아트의 무손실 캐시

긴 Pages 프리뷰 경로까지 60MiB 예산을 지키기 위해 기존 premiere 인물·카드 PNG의 무손실 WebP 파생본을 기존 `assets/runtime-opt` 해시 캐시에 등록한다. `python assets/melee/prologue/optimize-shared-art.py`로 재현한다. RGBA 픽셀 차이가 없음을 검사하며, 원본·화면 크기·일러스트는 바꾸지 않는다.

## 큰 문과 수레

- `node scripts/melee-gate-objects.mjs`로 `gate-passage.png`와 `gate-passage.json`을 함께 재현한다. 픽셀 좌표·면·금속의 찍힘·천 주름·인물 포즈는 모두 스크립트 원본에 있다. 별도 외부 도안이나 폰트를 가져오지 않았다. PNG 좌표는 왼쪽 위에서 시작하는 [x, y, 폭, 높이]다.
- 지역은 기존 `assets/melee/bg-gate.webp`, 검은 검사와 리브는 `assets/melee/travel/{hero,liv}.png`의 정지·경계 포즈, 연은 위의 `yeon-exit.webp`다. 현재 저장소의 소스를 그대로 참조한다. 원본은 수정하지 않았다.
- 문짝·돌기둥·등은 위 스크립트, 수레·바퀴 6칸·할머니 4칸·손주 걸음 6칸·안뜰은 `gate-cart.png`(`docs/melee/pixel-redraw/cart`)다. `src/melee/art/gate-passage.js`에서 416×192로 연출한다. 바퀴의 각도와 걸음을 굴러간 거리에 맞춘다. 사람은 저장소의 연 원화를 바탕으로 한다. 첫 장면에는 문틈 안 수레만 보인다. 쌍종을 넘기면 주인공이 보는 쪽으로 카메라가 바뀐다.
- 시스템 동작 줄이기 설정에서는 각각 손이 멈춘 순간과 문턱을 넘어 인사하는 순간을 유지한다. 장면 기록을 다시 읽어도 전투·전리품·귀환록에는 쓰지 않는다.

## 관문에서 빵을 놓친 두 손

- `bread-at-gate.png`와 동명의 좌표 파일은 이 저장소에서 그린 도트다. `node scripts/melee-bread-at-gate.mjs`를 실행하면 같은 크기와 배치로 다시 만든다. 화면을 확대한 뒤 보정하는 단계는 없다. 팔·손 4장씩과 빵 한 개, 청동 종, 돌계단, 사수의 난간, 장갑을 쥐는 손 7장을 넣었다.
- `src/melee/art/opening-story.js`가 860ms에 양손을 정지시키고 1440ms에 빵을 계단에 닿게 한다. 사수의 조준과 발사는 기존 궁수 원화와 피벗, 사격 위치를 읽는다. 얼굴이나 장비가 정해지기 전의 마지막 컷에는 장갑만 보인다.
- 같은 장면에서 쓰는 메뉴 표식과 금속 테두리, 돌계단은 `node scripts/melee-threshold-ui.mjs`로 `assets/melee/ui-fx/gate/`에 만든다. 자체 제작분에는 외부 그림, 로고, 글꼴, 타 작품의 스프라이트가 들어가지 않는다. 기존 배경과 캐릭터, 게임의 글꼴과 소리의 권리 표기는 각 자산 문서를 따른다.

### 등잔과 문턱

- `node scripts/melee-road-lamp.mjs`는 `road-lamp.png`와 같은 이름의 좌표 JSON을 쓴다. 유리 3단계, 불꽃 4장, 철제 틀, 검사와 리브의 매듭을 원래 크기에서 그린다. 2막의 빈 심지와 3막의 점화는 같은 틀을 쓴다. 인벤토리 아이템이 아니다.
- `node scripts/melee-bridge-stage.mjs`가 `thresholds.png`에 192×36 바닥 세 장을 새로 그린다. `thresholds.json`의 좌표는 `docs/melee/enemy-roster/production/{BELL,KILN,ASH}-B01/manifest.json`의 idle·tell 네 칸에서 읽는다. 원본 승인 아틀라스의 발은 (80,144), 연출용 캔버스의 발은 (96,144)다. 기존 적의 그림을 복제해 저장하지 않는다.
- 두 제작 파일 모두 원본 도형과 팔레트를 포함한다. 외부 이미지, 라이선스나 표기 의무를 추가하지 않았다. 가마의 숨과 수레 쌍종 소리도 `src/melee/audio.js`에서 직접 합성한다.

### 첫 종이 멎은 뒤

- `first-touch.png`와 `first-touch.json`은 이 저장소에서 그린 원본이다. `node scripts/melee-first-touch.mjs`로 같은 파일을 만든다. 장갑과 맨손, 엄지는 각각 4장이다. 배·노·부두는 따로 움직인다. 리브와 뭍에서 손을 내미는 인물은 각 5자세다. 마지막 역방향 구도에는 스카프와 땋은 머리의 뒷모습을 따로 그렸다.
- `src/melee/art/first-touch.js`에서 256×180의 정수 좌표로 합성한다. 빵과 손은 도입의 `bread-at-gate`를 다시 쓴다. 배경은 기존 `bg-causeway.webp`, `bg-gate-sunset.webp`다. 연은 `yeon-exit.webp`의 피벗과 쪽문에서 걸을 때의 네 프레임을 쓰고, 선 너머에서 멈춘 뒤 빈손을 내민다. 인물 얼굴이나 전투 아틀라스를 바꾸지 않았다.
- 접촉 검사는 `tests/melee/first-touch.test.js`에 있다. 불투명 픽셀을 기준으로 양손과 빵, 선착장의 두 사람을 확인한다. 정지 장면에서는 네 동작 모두 손을 맞잡거나 상대에게 건넨 뒤의 프레임을 고른다. 추가 외부 이미지나 별도 표기 의무는 없다.

### 모닥불 앞에 무릎을 꿇은 연

- 기존 쪽문 연출의 연(`yeon-exit.webp`)을 인물 기준으로 삼아 이 저장소에서 새로 그렸다. 밤색 짧은 머리, 황토색 어깨 덮개, 상아색 목도리와 작은 가죽 가방을 잇는다. 이전 원본을 확대하거나 잘라서 시트에 복제하지 않았다.
- `node scripts/melee-yeon-by-fire.mjs`로 PNG와 JSON을 함께 만든다. 112×96의 다섯 줄에 각 여섯 장이다. 이마에 손 대기, 물기 닦을 천 내밀기, 손바닥 펴기, 등잔 들기, 지도 펼치기 순서다. 발 기준은 (42,92)다. 테두리와 손끝도 원래 격자에서 그렸다. 신규 제3자 자료와 추가 표기 의무는 없다.
- 피사체는 480×270 화면의 발 높이 224에 둔다. 움직임 줄이기 설정에서는 마지막 자세를 바로 표시한다. 검은 검사와 리브는 각각 기존 `travel` 시트의 무릎을 꿇은 마지막 칸을 그대로 쓴다. 결과 화면에서 손을 내미는 연과 본래 귀환록의 연은 동시에 나오지 않는다.

## 활을 보는 사람, 문을 보는 사람

- `node scripts/melee-string-at-gate.mjs`로 `string-at-gate.png`와 좌표표를 함께 만든다. 240×76, 가로 여섯 칸, 총 다섯 줄에 41색을 썼다. 전용 저해상도 격자에 그렸고 가장자리는 완전 투명 또는 불투명이다.
- 첫째 줄은 왼쪽을 향한 사수의 화살이다. 당긴 시위와 함께 촉이 오른쪽으로 25픽셀 움직인다. 화살을 발사하지 않는다. 둘째 줄에서는 닫힌 쪽문에 놋쇠 고리가 움직이고 셋째 줄에서는 종줄에 남은 여유가 사라진다. 이때 문을 열거나 줄을 끊지 않는다.
- 넷째 줄은 검사에게 문소리를 물었을 때 보이는 장갑이다. `audio.js`의 세 노크에 맞춰 0·220·850ms에 손을 앞으로 내민다. 마지막 줄은 리브가 뒤를 돌아본 빈 배다. 움직임을 줄이면 시위와 줄은 당겨진 뒤, 장갑은 문에 닿은 자세를 보인다.
- `node scripts/melee-voice-grip.mjs`로 `voice-grip.png`를 만든다. 80×48, 여섯 칸 두 줄이다. 같은 손이 첫 경고와 전투 중의 목소리, 세 번째 귀환에 나온다. 손가락이 오므라져도 무기 끝은 (77,19)에 남는다. 검사의 붉은 매듭과 리브의 감은 끈을 따로 그렸다.
- 그림과 재현 자료는 이 저장소에서 제작한 원본이다. 외부 이미지·폰트·윤곽 추출을 사용하지 않았다. 기존 전장과 인물 초상은 원래 경로를 유지한다. 새로 동봉할 외부 라이선스나 표기 의무는 없다. `tests/melee/order-sight.test.js`에서 시위, 화살대, 끝쇠의 위치와 팔레트를 검사한다.

## 문 너머에서, 배 뒤에서

- 검은 검사의 기억 「쪽문 너머」는 `listening-door.png`다. 문, 고리, 벽은 3D 밑그림 위에 도트로 정리했고 인물은 `portraits/hero-face.webp`를 줄여 문틈의 빛으로 명암을 다시 잡았다. 제작 원본은 `docs/melee/pixel-redraw/door`에 있다. 외부 원본, 텍스처, 신규 표기 의무는 없다.
- 고리 다섯 장이 0, 220, 850밀리초에 튀어 두 번, 쉬고, 한 번의 소리와 맞는다. 동작을 줄이면 고리가 멈춘 그림이다.
- `src/melee/art/listening-door.js`가 대화 영역 위 실제 남은 높이에서 구도를 정한다. `tests/melee/listening-place.test.js`가 빛, 옆얼굴, 고리의 자리를 검사한다. 큰 그림 파일이 로드되지 않으면 같은 물건을 보여 주는 작은 장면으로 돌아간다.

## 관문을 올려다본 자리와 젖은 돌 — 2026-12-21

- `node scripts/melee-bell-vault.mjs`로 `vault-*.png` 다섯 장을 그린다. `scripts/lib/melee-pixels.mjs`의 정수 격자를 사용한 자체 제작물이다. 기존 `bg-gate.webp`의 유리와 불빛 위치를 참고했다. 다른 원본의 픽셀, 외부 자료나 새 라이선스 조건은 없다.
- 위쪽 유리창과 아래쪽 반사면은 384×332, 정면에서 본 금 간 종은 120×100, 양쪽 문설주는 138×270이다. 오직 종의 외곽만 투명하다. 종구 안 추에 묶인 붉은 끈은 정지 상태다.
- `gate-watch.css`는 직접 배치 연습의 실제 16:9 화면 밖으로만 문설주나 바닥을 연장한다. 중앙의 카메라, 투사체와 입력 판정에 쓰는 월드 좌표는 그림 파일 크기에 의존하지 않는다.

## 사수가 물러서지 못한 까닭

- `node scripts/melee-gate-fasteners.mjs`가 쪽문, 빗장, 돌 위의 흰 선, 물병, 사슬로 건 받침, 종, 추, 쇠테, 묶은 끈, 쇠고리 기둥, 화살 한 발을 `gate-iron.png`와 `gate-iron.json`으로 그린다. 148×156에 11개다. 이 저장소에서 정수 격자에 직접 만든 원본이다. 외부 파일과 새 표기 의무는 없다.
- `stage/prologue/fasteners.js`의 접점은 기존 `archer.png`의 44칸에서 각각 앞발 위쪽의 불투명 픽셀을 읽어 정했다. 발이 움직여도 줄 끝이 따라간다. 끊어진 뒤에는 남은 줄이 마지막 접점에서 떨어진다. 문에 박힌 화살과 비행 중인 화살은 같은 화살촉 픽셀을 기준으로 둔다.
- `vault-bell.png`는 종줄이 당겨지는 순간에만 같은 종을 더 가까이서 본다. 작은 종과 큰 종을 함께 그리지 않는다. 움직임 줄이기와 연출 생략에서는 줄과 발목을 한 화면에서 본다. 긴 화면의 윗부분은 종탑의 유리 장미창이다.

## 두 손으로 읽는 스무 걸음

- `gate-traces-night.png`와 `gate-traces-dusk.png`가 화살촉과 벽의 근접 장면이다. 640×440 두 장과 횃불 네 장이 들어 있고 좌표는 `gate-traces.json` 하나를 함께 쓴다. 덱빌딩의 관문은 비 오는 밤, 에고의 관문은 노을이다. 손은 그리지 않고 화살과 벽의 흔적만 보여 준다.
- 제작 원본은 `docs/melee/pixel-redraw/cards`의 `scene.py`, `dot.py`, `pack_gate.py`다. 하늘은 게임의 `bg-gate.webp`, `bg-gate-sunset.webp`에서 등배로 잘랐다. `evidence`는 말풍선이 덮으면 안 되는 자리다.
- 이 저장소의 관문과 공개 인물 설정에 맞춰 직접 저작했다. 외부 라이브러리의 견본이나 제3자 이미지가 없고 추가 표기는 필요 없다. 종줄 부속은 관문 모듈과 함께, 조사 그림은 별도로 내려받는다. 후자가 없어도 같은 대사와 선택이 남는다.

## 연의 눈앞을 스친 화살

- `node scripts/melee-yeon-at-door.mjs`로 `yeon-at-door.png`와 같은 이름의 JSON을 재현한다. 1444×654 안에 문 하나와 표정·손·화살대·나뭇조각 각 8칸을 따로 둔다. `scripts/lib/melee-yeon-at-door.mjs`에서 몸과 손을 고칠 수 있다. `yeon-exit.webp`와 `yeon-by-fire.png`의 인물을 참고해 직접 그렸다. 외부 이미지를 편입하지 않아 추가 표기 의무는 없다.
- 문 위의 (34, 43)을 네 배 격자로 옮긴 뒤 화면 원점 보정 (−4, −84)을 더해 촉을 (132, 88)에 고정했다. 활시위가 풀리는 2.30초부터 나무가 깨지는 2.58초까지 연출 시계 한 개를 쓴다. 날아가는 화살과 문에 박힌 화살은 서로 교대한다.
- `QA_DOOR_REENTRY=1 BASE_URL=http://127.0.0.1:4176/ node scripts/qa-melee-traces.mjs`로 빌드한 프리뷰에서 그림을 받는 도중 나갔다 돌아오는 상황을 재현한다. 기존 요청 하나를 이어받고 실제 화면에 얼굴의 밝은 픽셀이 나오는지 검사한다. 별도로 `QA_MISSING=1`을 쓰면 그림을 받지 못한 상황에서 첫 전투까지 확인할 수 있다.

## 리브의 마지막 배

- `last-boat.png`와 `last-boat.json`은 리브의 기억 장면이다. 짝이 되는 검은 검사의 장면은 `listening-door.png`다.
- 만드는 방법과 원본은 `docs/melee/pixel-redraw/README.md`에 있다. 새 외부 이미지나 표기 의무는 없다.

## 첫 종의 대답

- `bell-answer.png`와 `bell-answer.json`은 세 번째 귀환에서 첫 종을 두드리는 장면이다. 흔들리는 종 다섯 장과 두 사람의 팔이 들어 있다. `flank`는 무기가 닿는 종의 옆면, `tip`은 무기 끝이다. 만드는 방법은 `docs/melee/pixel-redraw/bell/README.md`에 있다. 외부 이미지를 편입하지 않아 추가 표기 의무는 없다.
