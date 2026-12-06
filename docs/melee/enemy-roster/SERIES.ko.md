# 전 계열 에셋

에셋은 등급별 합계 보스 10, 엘리트 30, 일반 40이다. [로스터의 개체별 GIF](ROSTER.ko.md) 옆에서 각 아틀라스와 명세를 열 수 있다. 계산에 쓰는 발 기준점은 모두 (80,144), 한 칸은 160×160도트다. 필수 상태는 대기, 예고, 방출, 회복, 피격, 패배다. 보스는 전환과 두 번째 모드의 포즈가 추가된다.

대표 6종 GIF는 폐허 관문 장면을 844×390에서 녹화했다. 계열 배치의 개체별 GIF는 아틀라스와 같은 1× 도트로 재생된다. 같은 애니메이션을 검수 페이지에서 기존 검사와 재생하고, 모든 적의 방출·접촉·피격 포즈를 844×390에서 확인했다. 아래 모음에는 이름과 설명이 없다.

| 배치 | 수 | 전투 무대 이미지 |
| --- | ---: | --- |
| 01 대표 배치 | 6 | [예고](batch-01/mobile-tells.png) · [가드·피격](batch-01/mobile-contact.png) |
| 02 종루 잔해단 | 7 | [예고·방출·접촉](batch-02-BELL/mobile-keyposes.webp) · [844×390 예고](batch-02-BELL/mobile-844x390.webp) |
| 03 비탈 연수단 | 7 | [예고·방출·접촉](batch-03-KITE/mobile-keyposes.webp) · [844×390 예고](batch-03-KITE/mobile-844x390.webp) |
| 04 회수 공방 | 7 | [예고·방출·접촉](batch-04-REEL/mobile-keyposes.webp) · [844×390 예고](batch-04-REEL/mobile-844x390.webp) |
| 05 가마등 생물 | 7 | [예고·방출·접촉](batch-05-KILN/mobile-keyposes.webp) · [844×390 예고](batch-05-KILN/mobile-844x390.webp) |
| 06 접지 필경대 | 7 | [예고·방출·접촉](batch-06-SCRIPT/mobile-keyposes.webp) · [844×390 예고](batch-06-SCRIPT/mobile-844x390.webp) |
| 07 굴절 채굴조 | 7 | [예고·방출·접촉](batch-07-GLASS/mobile-keyposes.webp) · [844×390 예고](batch-07-GLASS/mobile-844x390.webp) |
| 08 검은뿌리 군락 | 8 | [예고·방출·접촉](batch-08-ROOT/mobile-keyposes.webp) · [844×390 예고](batch-08-ROOT/mobile-844x390.webp) |
| 09 재등 행렬 | 8 | [예고·방출·접촉](batch-09-ASH/mobile-keyposes.webp) · [844×390 예고](batch-09-ASH/mobile-844x390.webp) |
| 10 염조 경비 | 8 | [예고·방출·접촉](batch-10-TIDE/mobile-keyposes.webp) · [844×390 예고](batch-10-TIDE/mobile-844x390.webp) |
| 11 못장수 연맹 | 8 | [예고·방출·접촉](batch-11-NAIL/mobile-keyposes.webp) · [844×390 예고](batch-11-NAIL/mobile-844x390.webp) |

[같은 배율의 대기 실루엣 80종](series/silhouettes-idle.png) · [같은 배율의 예고 실루엣 80종](series/silhouettes-tell.png) · [기술 검사 결과](series/verification.json)

실루엣 대조에서 가깝게 겹친 예고 조합은 재작화했다. 닻 회수꾼은 앞으로 접힌 허리와 긴 발, 도장 집행자는 아래까지 내려오는 의복과 사각 인장, 두 바닥 기계는 서로 다른 다리와 장비 배치를 갖는다. 발사 동작 중 분리된 탄은 손이나 발사구에 남지 않도록 장전 단계와 구분했다. 향로 방패병과 씨앗 방패수는 170ms 간격의 3연속 방출 뒤 장비를 정리한다.

기술 검사는 제작·패킹·재생의 일관성을 확인한다. 기준 검사와 대조했을 때 아직 복식 명암과 관절 동작이 단순한 후보가 있어 화풍 판정은 보류했다. 실기기 판독과 등록된 적의 전투 판정은 별도 검수가 필요하다.

원거리 전용 검사는 80종의 명세와 로스터의 공격 매체를 대조한다. 기존 몸체 전진 타격 경로 6개를 투사체 경로로 바꾸고 해당 계열의 기록을 다시 촬영했다. 아트 재작화 샘플의 증거는 [밀랍 봉인병 비교](style-study/README.ko.md)에 있다.

## 제작 재현

대표 배치 명령은 [README](README.ko.md)에 있다. 한 계열을 재생성할 때는 검사 화면이 실행되는 동안 아래 명령을 사용한다. `BELL`은 로스터의 계열 ID다.

```sh
PYTHONDONTWRITEBYTECODE=1 python docs/melee/enemy-roster/source/series.py BELL
node docs/melee/enemy-roster/source/series-capture.cjs BELL /tmp/melee-bell 4176
PYTHONDONTWRITEBYTECODE=1 python docs/melee/enemy-roster/source/series-record.py BELL /tmp/melee-bell
PYTHONDONTWRITEBYTECODE=1 python docs/melee/enemy-roster/source/series-verify.py --family BELL
```

전 계열의 파일과 모바일 기록이 준비되면 `python docs/melee/enemy-roster/source/series-verify.py --write`로 일괄 검증 결과와 실루엣을 갱신한다. 프레임·시간·발 기준점·방출 위치와 모바일 캡처의 원본 SHA가 다르면 실패한다. 이 작업은 설치된 Pillow, Chromium, Playwright와 프로젝트의 기존 Vite를 사용한다.
