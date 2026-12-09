# 검은 검사 · 칠흑의 관통

철야의 칼끝 왼쪽 완성기에 앞발을 디디고 칼끝을 맞추는 연결 자세와, 팔꿈치를 당겨 사벨을 거두는 연결 자세를 그렸다. 발의 기준점은 [80,144]이며, 160×160 픽셀 셀의 [150,95]에 있는 승인 접촉 자세를 재사용한다. 접촉 220ms, 접촉 자세 140ms, 전체 550ms다. 팔과 장갑은 그리드 위에서 그렸고 얼굴과 사벨은 승인 아틀라스의 픽셀을 썼다.

원본은 이 프로젝트의 [검은 검사 완성기 아틀라스](../../masteries/hero.webp)다. 그 파일의 SHA-256은 `e82b823578c4c2c01d2ec140006b03851af869daa71f6443251f6e3f08140675`다. 원본 두 행을 RGBA 그대로 담고 세 번째 행에 새 두 셀을 넣었다. 기존 접점 이펙트의 출처와 재현 자료는 [효과 파일](../../effects-v2/hero-pitch-black-pierce/README.md)에 있다. 외부 제작 에셋과 추가 고지 의무는 없다.

```sh
python3 assets/melee/actions-v2/hero-pitch-black-pierce/build.py assets/melee/masteries/hero.webp /tmp/hero-pierce
```

빌더는 Pillow로 투명 아틀라스와 분홍색 배경의 6셀 편집본을 출력한다.
