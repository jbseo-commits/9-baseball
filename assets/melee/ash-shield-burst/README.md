# 연발 방패병 · 세 발의 공방

방패를 밀어 첫 발을 쏘고, 무릎을 접어 두 번째 반동을 받는다. 셋째 발사구가 열릴 때 뒷발에 체중을 싣고 방패가 위로 들린다. 준비 2장, 발사·반동 6장, 회복 2장을 160×160 도트로 그렸다. 방패 앞의 발사구는 각각 다른 길이로 열리며, 탄의 시작점은 새로 그린 총구 끝이다. 발 기준점은 [80, 144]다.

## 원본과 재생성

- 원본은 저장소 `docs/melee/enemy-roster/production/ASH-E02/atlas.webp`다. 팔레트, 포즈 밑그림, 기존 대기·피격·패배를 여기서 가져왔다. 원본 manifest의 `atlasSha256`는 같은 폴더의 `atlas.png`를 가리킨다. 이 폴더의 manifest에는 사용한 WebP와 새 아틀라스의 SHA-256을 기록했다. [기준 커밋](https://github.com/jbseo-commits/9-baseball/commit/36f598b4bf3ea8311b37846890e1443ca2dcf4a2)
- `poses.json`의 `head`, `shield`, `hips`는 각 포즈의 픽셀 이동이고 `spread`는 발 간격이다. `port`와 `fires`는 방패의 셔터, 돌출 길이, 총구 끝 등록을 지정한다. 스크립트는 정수 픽셀로 뽑아 원래 시트 아래에 배치한다. 대기·피격·패배 칸과 팔레트는 원본에서 가져온다.
- 예고 480ms, 발사 간격 170ms, 비행 210ms, 발사 후 회복 420ms를 원래 manifest에서 유지했다. 전투의 적 덱과 9존 판정은 기존 데이터를 사용한다. 검수 화면은 실제 발사구 세 곳을 사용해 5·6·8타 순서를 조립한다.

```sh
python3 scripts/melee-ash-shield-burst.py
```

## 동작과 구도 참고

- 팬텀 블레이드 제로의 칠성진 소개에서 개별 공격과 합동 공격이 교차하는 구성을 참고했다. 다음 발이 들어오는 동안 앞선 탄의 귀환이 시작된다. [공식 영상](https://www.youtube.com/watch?v=Ogm8X8SSyxs&t=42s) · [제작진 설명](https://pbz.s-game.com/en-US/news/year-of-the-snake-trailer/)
- 와호장룡 병기고 대련의 편집자 설명에서 병기마다 맞고 흘리는 방향을 다르게 읽히게 하는 점을 참고했다. 무릎으로 내려가는 단검과 오른쪽으로 뻗는 단검에 서로 다른 접촉 자세와 회수 자세를 만들었다. [영상](https://www.youtube.com/watch?v=DzkhVVFRIIg) · [편집자 인터뷰](https://editfestglobal.com/cuts-we-love-3q22/)
- 성룡 액션 분석의 행동과 반응을 같은 화면에 담는 원칙을 참고했다. 중거리 검수에서는 두 캐릭터, 발, 발사구, 칼날 사이의 공간이 모두 보인다. [Tony Zhou의 영상](https://vimeo.com/113439313)

외부 영상은 공개 링크와 제작 설명을 참고했다. 영상 픽셀과 외부 에셋의 직접 편입은 없었다. 완성 동작은 게임 화면에서 확인했다.
