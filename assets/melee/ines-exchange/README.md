# 이네스의 연속 방어와 반격

3막 ASH-E02의 중단 패링 → 하단 정밀 패링 → 중단 가드를 기준으로 제작했다. 가드 이동 6종과 밀착 반격 3종에 33개의 160×160 중간 프레임이 있다. 5~8타 연사에서는 하단·우측에서 돌아오는 방향을 별도로 그렸다. 개별 키에 골반, 상체, 양팔, 앞발의 이동과 칼의 각도를 지정했다. 두 칼의 길이를 유지하며 하단에서 반격할 때 보조 단검이 낮은 가드에 남는다.

## 원본과 재현

- 몸과 팔레트는 저장소에서 승인된 `../fighters-wards-v1/ines.png`의 가드 4·7·5를 사용한다. 출처는 [기존 로스터 커밋](https://github.com/jbseo-commits/9-baseball/commit/a1fd27b1)과 [원본·권리 기록](../fighters-wards-v1/README.md)이다.
- `poses.json`은 수정 가능한 동작 원본이다. 각 `body` 배열은 정수 도트 좌표이며 정수리는 0, 얼굴은 1, 목은 2, 왼 어깨의 망토는 3, 어깨·팔꿈치·손은 4–6과 7–9, 골반과 다리는 10–20이다. 각 프레임의 `angles`는 두 칼의 방향을 화면 좌표계의 도 단위로 정한다. 실제 길이는 고정하고 그린 끝을 manifest에 기록한다.
- `ines.webp`는 기존 480×960 영역을 픽셀 단위로 보존하고 그 아래와 오른쪽 열에 새 프레임을 담는다. 800×1920 규격으로 모바일 텍스처 높이를 유지했다. `ines.json`에는 프레임, 표시 범위, 9존 몸 기준점과 양 칼의 그립·끝이 있다. 발 기준은 기존 [80, 144]다.
- 영상은 자세와 박자를 참고하는 데 사용했다. [와호장룡 대련](https://www.youtube.com/watch?v=DzkhVVFRIIg) · [칠성진 게임플레이](https://www.youtube.com/watch?v=Ogm8X8SSyxs&t=42s) · [횡스크롤 전투 예시](https://www.youtube.com/watch?v=MW1t1Tmy8_E&t=102s)

Pillow, NumPy, SciPy가 설치된 환경에서 저장소 루트 기준으로 재생성한다.

```sh
python3 scripts/melee-ines-exchange.py
```
