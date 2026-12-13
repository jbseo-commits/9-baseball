# 검은 검사 · 철야 봉쇄

‘철야의 칼끝’ 오른쪽 완성기 `ironPoint/crush`용 ACTION. 승인 자세 사이에 앞발을 딛고 오른팔을 펴는 자세와, 팔꿈치를 접으며 칼끝을 내려 회수하는 자세를 그렸다. 발 피벗 [80,144], 제4컷의 날 접점 [123,74], 타격 220ms와 전체 550ms를 사용한다.

- 이 저장소 `e8d257344683f658387d7890348520972c548d82`의 `assets/melee/masteries/hero.webp`를 사용했다. SHA-256 `e82b823578c4c2c01d2ec140006b03851af869daa71f6443251f6e3f08140675`. 출처 자료 ID는 `exec-75bb5c1b-4579-42f5-afa9-5c4072dcc1ee.png`다.
- `build.py`가 승인 얼굴·스카프·장비의 픽셀을 바탕으로 새 팔·보폭·칼 각도를 160×160 정수 좌표에서 조립한다. 마젠타 키의 960×160 원본과 640×480 무손실 WebP를 내보낸다.
- 기존 여덟 셀의 RGBA는 동일하다. 왼쪽 ‘칠흑의 관통’과 모션 줄이기는 승인 네 자세를 재생한다.

```sh
python assets/melee/actions-v2/hero-vigil-lockdown/build.py assets/melee/masteries/hero.webp /tmp/hero-vigil-lockdown
```

실전 제4컷의 편집 원화는 [contact.ora](contact.ora), 합성본은 [contact.png](contact.png)다. 게임 아틀라스는 [공통 빌더](../masteries/build.py)가 합성본과 이 폴더의 접점 좌표를 읽어 생성한다.
