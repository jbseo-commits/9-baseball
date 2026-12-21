# 에고 전투의 첫 거부

검사가 지시를 뿌리치면 얼굴에 감긴 실이 끊긴다. 리브가 겁에 질리면 가시가 시야를 조이고 두 번째 심장 소리에 눈이 한 번 더 빛난다. 이번 전투에서 처음 손을 쳐내는 순간에만 얼굴을 보여 준다. 다음 거부에서는 금이 간 지시와 짧은 파열음이 남고, 아직 듣지 못한 이유가 있으면 말풍선으로 듣는다.

## 원화와 재생

| 파일 | 인물 기준 | 생성 원본 PNG의 SHA-256 |
| --- | --- | --- |
| hero.webp | `assets/melee/portraits/hero-face.webp` @ 47c49b8 | `568887af60a5bb54889285bcb1b9650c7df26112515eee612018af51d0882370` |
| liv.webp | `assets/melee/portraits/liv-face.webp` @ 47c49b8 | `b9651febbcde3115df3cdf42776059053d64c3c38ee4e7fad51bbc037363f12f` |

두 장 모두 이 프로젝트의 초상화를 기준으로 OpenAI 이미지 생성 도구로 새로 제작했다. 리브는 검사의 완성 컷을 구도 참조로도 사용했다. 외부 게임의 그림이나 음원은 포함하지 않았다. 각 1942×809 PNG 원본과 생성 지시문은 별도 원본 묶음에 보존한다. 변환은 저장소 루트에서 아래와 같이 한다.

```sh
for fighter in hero liv; do
  convert "$SOURCE/$fighter.png" -quality 92 -define webp:method=6 "assets/melee/ego-refusal/$fighter.webp"
done
```

- `src/melee/ui/refusal-rift.js`에서 400×198 논리 픽셀 위에 40ms씩 23단계로 틈을 열고 닫는다. 얼굴을 교체하면 양쪽 눈 위치와 섬광 기준점도 맞춘다.
- `EgoRefusal.jsx`와 `ego-refusal.css`는 이미지를 전투 시작 때 한 장만 읽는다. 동작 줄이기에서는 7번째 정지 컷을 사용한다. 입력을 잠그거나 다음 카드 배치를 기다리게 하지 않는다.
- `src/melee/audio.js`의 Web Audio 합성음은 종소리의 부분음을 비틀고 검사의 쇳소리와 리브의 짧은 들숨을 별도로 만든다. `defiance`에서만 배경음과 환경음을 잠시 낮춘다.

## 검수 경로

- `melee.html?ego=1&fight=BELL-B01&fighter=hero&seed=2`에서 '굳혀'를 한 번 누른다. 1턴에는 '손 치워.', 2턴에는 '한 장이면 충분하다.'가 나오며 지시를 덮어쓰면 이전 연출이 사라진다.
- 리브는 일치율이 0일 때 체력 80% 미만, 중거리 또는 원거리에서 '몰아쳐'로 확인한다. 밀착하면 이 조건이 성립하지 않는다. 건강한 리브의 첫 지시 수업은 '따름'이다.
- `QA_ONLY=boss node scripts/qa-melee-accord.mjs`로 실제 연속 두 턴과 가로·세로 배치를 검사한다. 전투와 소리 회귀는 `tests/melee/battle-desk.test.jsx`와 `tests/melee/sound-scene-audio.test.js`를 사용한다.
