# 관문에서 모닥불까지

검은 검사와 리브의 원정 장면용 원화다. 7장 모두 1672×941이며 얼굴과 손짓을 보여 주는 삽화로 쓴다. 기존 동작 시트와 별도다. 전투 판정, 전투 스프라이트의 발 기준점과 팔레트는 그대로다.

| 파일 | 표시 조건 | 화면에서 읽어야 하는 행동 |
| --- | --- | --- |
| gate.webp | 두 사람 공통, 1막 큰 문 해방 | 수레가 문턱을 넘고 할머니가 연에게 손을 흔든다 |
| hero-wake.webp | 검은 검사 패배 후 귀환 2장 | 검을 지팡이 삼아 빗속에서 고개를 든다 |
| liv-wake.webp | 리브 패배 후 귀환 2장 | 장병기의 자루에 기대 숨을 고른다 |
| hero-fire.webp | 검은 검사 모닥불 palm | 연이 검을 쥐던 손을 감싼다 |
| liv-fire.webp | 리브 모닥불 palm | 연이 손목의 줄을 풀어 준다 |
| hero-brow.webp | 검은 검사 모닥불 brow | 연이 이마를 짚는다 |
| liv-cloth.webp | 리브 모닥불 cloth | 연이 접은 천을 내민다 |

지도와 등잔은 각 소품이 움직이는 기존 장면을 쓴다. 첫 두 완주 뒤 관문에서 눈을 뜨는 장면도 같은 기상 원화로 연결한다. 포기 화면에는 기상 원화를 요청하지 않는다. 동작 줄이기를 켜면 그림이 준비되는 대로 보여 준다. 이미지 요청에 실패하면 원래 동작과 대화가 유지된다.

## 제작 기록

이 저장소의 기존 인물 시트, 전장과 이번에 제작한 원화를 참조한 OpenAI 이미지 생성 결과다. 별도로 들여온 게임 그래픽이나 외부 인물 자료는 없다. 저장소의 LICENSE 및 NOTICE.md 고지를 따른다.

- 기준 저장소는 https://github.com/jbseo-commits/9-baseball 이며 기준 커밋은 d10f430f3d042209edefc1c10c9d18e74f127559 이다.
- 인물과 무대의 기준은 assets/melee 아래의 portraits/hero-face.webp, portraits/liv-face.webp, prologue/yeon-exit.webp, prologue/gate-passage.png, bg-gate.webp 및 이번 모닥불 원화다.
- prompts.json은 그림별 생성 지시문이다. 동일한 지시문을 사용해도 생성 결과는 달라진다. 생성 직후의 원본 PNG는 별도 납품 파일 melee-after-bell-originals.zip에 들어 있다. SHA256SUMS는 그 원본 기준이다.
- 배포용 그림은 원본 크기를 유지한 WebP다. 그림을 416×192 무대에 다시 그리거나 흐림 보정을 하지 않는다. 원본을 푼 폴더에서 아래 명령으로 인코딩한다.

```sh
sha256sum -c SHA256SUMS
for f in *.png
do
  convert "$f" -quality 94 -define webp:method=6 "${f%.png}.webp"
done
```

기존 관문 동작의 연은 원본 1254×1254 시트에서 직접 읽는다. 저장소 루트에서 다음 명령으로 재현한다.

```sh
convert assets/melee/prologue/source/yeon-exit.png -quality 96 -define webp:method=6 assets/melee/prologue/yeon-detail.webp
```

기존 prologue/build-exit.py가 정한 4×4 셀과 발 위치를 유지한다. 관문에 쓰이는 stand, stop, rest, bottle, empty-hand는 원본 셀에서 유효한 마지막 행의 다음 좌표가 모두 307이다. 0.36배 계약에서 발까지 111, 가로 중심까지 56, 최종 폭과 높이는 113이다. 고해상도 연을 가져오지 못하면 기존 512×512 시트로 돌아간다.
