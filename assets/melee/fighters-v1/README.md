# 폐허 관문의 근딜 후보 4종

| 캐릭터 | 전투 화면에서 구별되는 형태 | 대표 공격 |
| --- | --- | --- |
| 카르나 · 잿불 도끼 | 적갈색 짧은 머리, 두꺼운 황동 견갑, 넓은 양손 도끼 | 앞발을 받치고 어깨 위에서 크게 내려친다. |
| 세라 · 납골 방패 | 은회색 단발, 짙은 남색 타바드, 넓은 방패 | 방패를 세운 채 하단에서 짧은 검을 뻗는다. |
| 이네스 · 장막의 쌍날 | 촘촘히 땋은 짧은 머리, 자주색 깃, 짧은 칼 두 자루 | 몸을 낮추고 높이가 다른 두 줄로 교차 공격한다. |
| 리브 · 가시 장병기 | 긴 밝은 땋은 머리, 올리브색 외투, 갈고리 장병기 | 긴 자루를 뒤로 당겼다가 낮은 자세에서 찌른다. |

캐릭터별로 개별 그림 9장을 사용한다. 대기, 중단 가드, 중단 피격, 대표 공격, 한 발 전진, 승리, 쓰러짐을 검수할 수 있다. 공격은 준비 → 접점 → 후속 자세를 각기 다른 그림으로 재생한다. 대기와 몇몇 상태는 한 장이며 대표 공격과 전진의 시작·끝에는 대기 자세를 다시 쓴다.

## 파일과 검수

- `<캐릭터>.png`와 `<캐릭터>.json`은 160×160 칸의 무손실 PNG 아틀라스와 manifest다. 피벗은 (80, 144), 오른쪽을 바라본다. 정방형 격자, 왼쪽 위 광원, 캐릭터별 최대 48색과 이진 알파를 사용한다.
- `<캐릭터>/*.png`는 추가 수정할 수 있는 1배 개별 프레임이다. `source/`에는 원본 시트, 생성 프롬프트, 동작 시간과 자세 등록값을 둔다.
- [캐릭터 동작 검수 화면](../../../docs/melee/art-review.html)은 Vite 개발 서버의 `/docs/melee/art-review.html`에서 실행된다. `?actor=karna`, `sera`, `ines`, `liv`로 각 캐릭터의 공격을 바로 볼 수 있다. 같은 관문 배경과 실제 플레이 스프라이트 배율을 사용한다.
- 공격 접점은 애니메이션의 키프레임이다. 새 상·중·하 방어와 패링 검수는 [9존 방어 확장](../fighters-wards-v1/README.md)에 있다. 본편 캐릭터 선택, 전신 충돌 소켓과 다중 프레임 이동 루프는 이 검수 자산의 범위 밖이다.

Chromium 모바일 가로 844×390 및 667×375에서 네 캐릭터의 모든 동작, 정지·재생, 프레임 탐색을 확인했다. 원본에서 다시 생성한 36개 개별 프레임과 아틀라스는 납품 PNG와 바이트가 일치했다. 근딜 테스트 53개와 `melee.html` 빌드도 통과했다.

## 재현

[aldegad/sprite-gen](https://github.com/aldegad/sprite-gen) 4.4.0 커밋 `42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4`의 추출 · 격자 스냅 · 공통 팔레트 함수를 사용한다. 캐릭터별 피치를 한 번 정해 아홉 자세에 적용하고, 원본에서 확인한 자세 기준점으로 배치한다.

```sh
PYTHONPATH=/path/to/sprite-gen python3 scripts/melee-fighter-sprites.py
```

소스 구성이나 등록점을 수정한 뒤 캐릭터 ID 하나를 인자로 넘겨 해당 아틀라스만 다시 만들 수 있다. 이 작업은 생성 이미지에서 연속된 자세의 그림을 추출한다. 별도의 보간 프레임을 생성하지 않는다.

## 원본과 참고

- 새 캐릭터 이미지는 이 작업에서 만든 ImageGen 원본에서 가져왔다. 승인된 검사의 `idle`, `guard_mid`, `heavy_counter`, `hurt_mid`를 화풍과 인체 비례 기준으로 썼고 검수 화면에서 기존 배경과 궁수를 재사용했다.
- 카르나의 적갈색 머리를 보존하도록 배경 제거에서 색 번짐 판정을 좁혔다. 리브의 찌르기에는 자루가 과하게 뻗어 보이던 부분을 줄인 원본을 사용했다.
- **동작 참고** — 《Darkest Dungeon II》의 헬리언과 레퍼의 힘을 싣는 준비·후속 템포를 읽었다. [Red Hook Studios](https://www.darkestdungeon.com/patch-notes/)
- **구도 참고** — 《Elden Ring》의 출발 클래스별 장비 실루엣과 방어 자세 차이를 읽었다. [Bandai Namco](https://en.bandainamcoent.eu/elden-ring/elden-ring/classes)
- **동작 참고** — 《Blasphemous 2》의 무기별 시각적 역할 분리를 참고했다. [Team17](https://www.team17.com/news/blasphemous-2-is-out-now-on-pc-and-consoles)
- **미사용** — 위 작품의 이미지, 캐릭터 디자인, 프레임 데이터와 무기 외형은 편입하지 않았다.
- **제작 도구** — `sprite_gen/frames/extract.py`를 수정 없이 호출한다. 배포 파일에 상류 도구 코드를 포함하지 않는다. [Apache-2.0 LICENSE](https://github.com/aldegad/sprite-gen/blob/42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4/LICENSE) · [NOTICE](https://github.com/aldegad/sprite-gen/blob/42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4/NOTICE)
