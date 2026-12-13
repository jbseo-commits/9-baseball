# 이네스 · 쌍칼 잔흔

장막 아래 오른쪽 완성기에 뒤쪽 단검을 허리 뒤로 빼고 앞 칼을 거의 수직으로 세우는 컷과, 양팔 높이를 갈라 두 단검을 펴는 컷을 추가했다. 제4컷에서 앞 단검을 뻗어 적 방패에 닿는다. 160×160과 발 기준 [80,144], 접점 [144,83], 접촉 90ms, 유지 120ms, 전체 510ms. 승인 회수 자세와 뒤따르는 중거리 후퇴를 유지했다.

원본은 이 프로젝트의 [이네스 완성기 아틀라스](../../masteries/ines.webp)다. SHA-256 `1fe389521c0dd011ab26e6e334d68fe56485a6b9a8d8ec7bcca8e6d2221cb6ee`. 얼굴·장비는 승인 픽셀을 사용하고 팔·손목을 160픽셀 그리드에서 다시 그렸다. 두 행의 RGBA를 유지하고 세 번째 행에 새 두 셀을 담았다. 40ms 칼 준비 효과는 [기존 효과 자료](../../effects-v2/ines-twin-scars/README.md)에 있다. 외부 제작 에셋과 추가 라이선스 고지 의무는 없다.

```sh
python3 assets/melee/actions-v2/ines-twin-blade-scars/build.py assets/melee/masteries/ines.webp /tmp/ines-twin-blade-scars
```

Pillow 빌더는 투명 WebP와 키색 배경의 네이티브 6셀 편집본을 출력한다.

실전 제4컷의 편집 원화는 [contact.ora](contact.ora), 합성본은 [contact.png](contact.png)다. 게임 아틀라스는 [공통 빌더](../masteries/build.py)가 합성본과 이 폴더의 접점 좌표를 읽어 생성한다.
