# 신규 적 로스터와 초기 스프라이트 후보

[현재 원거리 적 재작화 집계와 전투 GIF](production/README.ko.md) · [잿빛 국경 원정](../EXPEDITION.ko.md)

| 설계 | 초기 스프라이트 후보 | 초기 화풍 검수 통과 | 플레이판 적용 |
| ---: | ---: | ---: | ---: |
| 80 | 80 | 0 | 80 |

[로스터 시트](ROSTER.ko.md) · [전체 구조화 데이터](roster.json) · [출처와 재사용](SOURCES.ko.md) · [제작 범위](SCOPE.md) · [전 계열 GIF와 모바일 검수](SERIES.ko.md)

**전투 전제.** 신규 적 80종은 모두 원거리 딜러다. 주인공 검사만 근접 공격으로 피해를 준다. 원거리 투사체와 파동은 가드·패링, 미리 표식이 고정된 지면 공격은 이동으로 대응한다. 적이 가까운 거리에서 준비를 줄이는 경우에도 발사와 피해 접촉을 구분한다.

폐허 관문을 첫 구역으로 사용했다. 가안인 나머지 아홉 구역에는 원거리 무기와 투사 마법을 생업, 지형, 재료, 생물의 움직임으로 나눠 배치했다. 각 계열의 일반 적 4종이 개별 신호를 가르치고, 엘리트 3종은 거리나 박자를 바꾸며, 보스 1종은 두 방식을 연결한다. 기존 검사·궁수·석궁수·마법사는 집계에서 제외했다.

## 첫 배치

| 적 | 예고 → 방출 → 회복 | 자료 |
| --- | --- | --- |
| 쌍종의 관문지기 | 망치가 윗종으로 올라감 → 가슴 향해 종설 조각 분리 → 망치를 내림. 덧문이 열리고 차체가 낮아지면 지면 고리 예고 → 두 다리 쪽 파동 → 종구를 듦. | [GIF](batch-01/BELL-B01/playback.gif) · [명세](batch-01/BELL-B01/manifest.json) |
| 비탈 연수사 | 뒷날개를 젖히고 후퇴 선회 → 팔걸이에서 오른 어깨로 추침이 떨어짐 → 접힌 날개를 폄. | [GIF](batch-01/KITE-E01/playback.gif) · [명세](batch-01/KITE-E01/manifest.json) |
| 무게추 회수관 | 왼팔로 스풀 케이블을 펴서 고정 → 왼팔 높이로 갈고리를 쏘고 오른팔 방향으로 다시 감음 → 등 스풀에 갈고리를 회수함. | [GIF](batch-01/REEL-E01/playback.gif) · [명세](batch-01/REEL-E01/manifest.json) |
| 옹기등 도약수 | 턱을 내리고 뒷다리를 누름 → 오른 다리 높이로 도기 구슬이 도약함 → 앞발을 폄. | [GIF](batch-01/KILN-N01/playback.gif) · [명세](batch-01/KILN-N01/manifest.json) |
| 접지 서기 | 인장을 들고 왼 다리 쪽 사각 이음새를 고정 → 도장을 내려 지면 압력을 냄 → 인장을 다시 듦. | [GIF](batch-01/SCRIPT-N01/playback.gif) · [명세](batch-01/SCRIPT-N01/manifest.json) |
| 격자광 채집꾼 | 어깨의 셔터와 반사판을 머리 높이에 정렬 → 눈에 보이는 삼각 파편 분리 → 반사판을 허리 쪽으로 내림. | [GIF](batch-01/GLASS-N01/playback.gif) · [명세](batch-01/GLASS-N01/manifest.json) |

[같은 스케일의 대기·예고 실루엣](batch-01/silhouettes.png) · [844×390에서 텍스트를 가린 전투 예고](batch-01/mobile-tells.png) · [가드·회피와 피격 접촉 비교](batch-01/mobile-contact.png) · [브라우저 검수 기록](batch-01/browser-checks.json)

## 판정

- **기술 검사.** 대표 6종의 대기, 예고, 방출, 회복, 피격, 패배와 보스의 자세·장비·조준 전환을 검수 무대에서 재생했다. 검사와 같은 160도트·최근접 스케일, 발 피벗, 접촉 포즈의 9부위 소켓을 썼다. 아틀라스 알파, 팔레트, 셀 경계, 프레임 존재, 방출 위치, GIF 용량을 검사한다.
- **화풍 검수.** 후속 74종의 공용 관절과 도형 음영에서 인체, 손과 무기, 옷 주름의 덩어리가 단순해졌다. 승인본과 같은 포즈별 원화 방식으로 밀랍 봉인병 1종을 다시 만들었다. 기존 후보와 같은 무대에서 예고·사격을 비교할 수 있다. [화풍 비교](style-study/README.ko.md)
- **화면 비교.** 대표 배치는 844×390에서 이름과 설명을 숨기고 선택한 포즈와 충돌을 캡처했다. 667×375, 390×844, 1440×900도 별도 샘플을 확인했다. 세로는 레터박스 가시성만 확인했다. 밀착의 쌍종 수레에는 돌출부 때문에 검수 전용 월드 12도트 여유를 두었다.
- **플레이 범위.** 별도 검수 페이지에서 기존 `MeleeStage`에 아트를 재생한 검수 화면이다. 공격과 회피는 계획에서 선택했다는 가정의 연출 예시다. 새 적의 카드 입력·대미지 판정·스테이지 출현·실기기 조작은 검증 범위에 들어 있지 않다.

기존 테스트 251개 파일·1,757개 테스트, 야구 smoke report, 기존 `melee.html` 가로 전투 화면 진입과 한 번의 입력, 프로덕션 두 빌드와 배포 용량 검사(55.0/60MiB)를 확인했다. 원본 브랜치 대비 변경 파일은 이 검수 폴더 안에 있다.

## 전 계열

각 계열의 원본과 GIF를 순차 제작했다. 아틀라스 80장, 프레임 명세 80개, GIF 80개 및 각 계열의 모바일 장면을 [제작 목록](SERIES.ko.md)에서 확인할 수 있다. 자세·장비·조준이 바뀌는 보스는 두 모드의 동작을 명세에 저장했다. 80캐릭터의 대기와 예고 실루엣을 같은 도트 그리드에 놓은 [대조 이미지](series/silhouettes-tell.png)도 포함했다.

## 재현

저장소 루트에서 기존 개발 의존성, Python/Pillow, Chromium과 playwright-core를 사용한다.

```sh
PYTHONDONTWRITEBYTECODE=1 python docs/melee/enemy-roster/source/build.py
pnpm exec vite --host 127.0.0.1 --port 4176 --strictPort
```

로컬 매체 검수 경로는 `/docs/melee/enemy-roster/review.html`이다. 적·거리·결과를 선택하거나 타임라인을 이동할 수 있다. Vite를 실행한 상태에서 캡처와 검증을 수행한다. playwright-core가 저장소 밖에 있다면 `MELEE_PLAYWRIGHT`에 설치 경로를 지정한다. 기본 Chromium 경로를 바꾸려면 `MELEE_CHROMIUM`을 지정한다.

```sh
node docs/melee/enemy-roster/source/capture.cjs http://127.0.0.1:4176/docs/melee/enemy-roster/review.html /tmp/melee-captures
python docs/melee/enemy-roster/source/record.py /tmp/melee-captures
python docs/melee/enemy-roster/source/verify.py
```
