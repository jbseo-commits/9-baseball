# 에고 전투의 거부 표정

지시를 실제로 쳐내는 순간에만 틈이 열린다. 전투마다 각 이유의 첫 거부는 전장 가운데에 920ms, 그 뒤에는 인물 쪽에 640ms 동안 보인다. 같은 이유로 거부할 때마다 두 그림이 번갈아 나온다. 지시를 취소하거나 한 턴 안에 같은 지시를 다시 내려도 표정을 더 소비하지 않는다. 전투를 재시작하면 처음으로 돌아간다.

| 인물과 지시 | 이유 | 첫 표정 | 두 번째 표정 |
| --- | --- | --- | --- |
| 검은 검사 · 굳혀 | 오만 | `hero-scorn.webp` 턱을 들고 흘겨본다 | `hero-scorn-echo.webp` 눈을 감고 웃는다 |
| 검은 검사 · 버텨 | 자존심 | `hero-pride.webp` 맞은 뒤 정면을 쏘아본다 | `hero-pride-echo.webp` 옆으로 시선을 벼린다 |
| 리브 · 몰아쳐 | 두려움 | `liv-fear.webp` 눈이 젖고 입술이 벌어진다 | `liv-fear-echo.webp` 눈을 질끈 감고 눈물을 흘린다 |
| 리브 · 버텨 | 자존심 | `liv-pride.webp` 밀착한 적을 노려본다 | `liv-pride-echo.webp` 돌아가야 한다는 다급함이 드러난다 |

- 판정은 기존 `src/melee/engine/ego.js`가 맡는다. 전투에서 이미 한 말은 다시 하지 않는다. 밀착한 리브가 귀환을 서두르며 ‘버텨’를 거부하면 기존 `homeward` 대사를 사용한다. 이미 들었다면 얼굴만 보인다.
- `src/melee/ui/EgoRefusal.jsx`는 지시를 고민하는 동안 해당 그림 한 장을 요청한다. 로딩과 연출은 입력이나 카드 배치를 지연시키지 않는다. 지시를 바꾸거나 전투가 시작되면 걷힌다.
- `refusal-rift.js`는 400×198 논리 픽셀에 40ms 간격으로 검은 틈, 끊어진 실, 가시와 눈빛을 그린다. 동작 줄이기는 7번째 컷으로 고정한다. 그림을 교체할 때 눈빛 좌표도 다시 확인한다.
- `src/melee/audio.js`에서 검사의 쇳소리, 리브의 들숨과 두 번째 심장 소리, 가시가 뻗는 고음을 합성한다. 같은 이유의 반복에는 짧은 파열음만 난다.

## 원화와 재현

이 저장소의 `assets/melee/portraits/hero-face.webp`, `liv-face.webp` @ 47c49b8을 인물 기준으로 OpenAI 이미지 생성 도구로 각각 새로 제작했다. 검사의 오만과 리브의 두려움을 먼저 그리고, 각자의 첫 그림을 인물 기준과 함께 자존심 표정에 참조했다. 반복 표정은 인물 기준과 같은 이유의 첫 그림을 함께 참조했다. 외부 게임의 그림과 음원은 사용하지 않았다.

별도 원본 묶음의 `source/`에 동명 PNG와 생성 지시문을, `reference/`에 원래 선택창 얼굴을 보존한다. `SHA256SUMS`로 묶음 안의 원본을 확인한다. 원본 폴더를 SOURCE로 지정한 뒤 저장소 루트에서 아래 명령으로 변환한다.

```sh
for src in "$SOURCE"/*-*.png; do
  name=$(basename "$src" .png)
  convert "$src" -quality 86 -define webp:method=5 "assets/melee/ego-refusal/$name.webp"
done
```

## 검수 경로

- `melee.html?ego=1&fight=BELL-B01&fighter=hero&seed=2`에서 '굳혀'를 한 번 누른다. 1턴 '손 치워.', 2턴 '한 장이면 충분하다.'의 눈매와 크기가 다르다. 같은 전투의 seed 7에서는 1턴 '굳혀', 피격 후 '버텨'로 바꿔 자존심과 그 뒤의 묵묵한 재거부를 확인한다.
- 리브는 일치율 0, 체력 80% 미만, 중거리 또는 원거리에서 '몰아쳐'로 확인한다. 직전 합에 맞고 밀착한 상태에서 체력이 50%를 넘으면 같은 일치율에서 '버텨'로 자존심을 확인할 수 있다. 건강한 리브의 첫 지시 수업은 '따름'이다.
- `QA_ONLY=boss node scripts/qa-melee-accord.mjs`로 두 턴의 선택과 가로·세로 배치, 실제 캔버스 픽셀을 검사한다. 표정 교차와 음향 회귀는 `tests/melee/battle-desk.test.jsx`와 `tests/melee/sound-scene-audio.test.js`에서 다룬다.

## 보관용 구판

97370db의 `hero.webp`와 `liv.webp`는 첫 거부에 한 번만 보이던 눈 클로즈업이다. 원본 보존을 위해 남겨 두며 현재 빌드가 불러오는 표정 목록에서 제외한다. 제작 기준은 위의 선택창 얼굴이며 리브는 구판 검사 그림의 구도도 참조했다. 변환 옵션은 `-quality 92 -define webp:method=6`이었다.

| 파일 | 생성 원본 PNG의 SHA-256 |
| --- | --- |
| hero.webp | `568887af60a5bb54889285bcb1b9650c7df26112515eee612018af51d0882370` |
| liv.webp | `b9651febbcde3115df3cdf42776059053d64c3c38ee4e7fad51bbc037363f12f` |
