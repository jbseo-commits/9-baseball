# 카르나 · 재버팀 궤도

재받침 오른쪽 완성기에 무릎을 접으며 도끼를 내려 보내는 컷과, 뒤쪽 팔꿈치를 들고 무거운 도끼머리를 감아 거두는 컷을 추가했다. 양발의 [80,144] 기준과 고정 길이 자루를 유지한다. 제4컷 접점 [129,112], 시작 후 250ms 접촉, 접촉 자세 160ms와 전체 580ms다.

원본은 이 프로젝트의 [카르나 완성기 아틀라스](../../masteries/karna.webp)다. SHA-256 `4c2af1d21f777ddd79bb08829fb90c848e0598d06f5282b7caf7f81fa489d49f`. 원본 두 행 RGBA를 보존하고 세 번째 행에 신규 두 셀을 배치했다. 160픽셀 그리드에서 팔과 손을 그렸으며 얼굴·갑옷·도끼머리는 승인 자산을 사용했다. 44ms 재 효과의 출처는 [기존 효과 파일](../../effects-v2/karna-ash-brace-orbit/README.md)에 있다. 외부 제작 에셋과 추가 라이선스 고지 의무는 없다.

```sh
python3 assets/melee/actions-v2/karna-ash-brace-orbit/build.py assets/melee/masteries/karna.webp /tmp/karna-orbit
```

빌더는 Pillow로 투명 WebP 아틀라스와 키색 배경의 네이티브 6셀 편집본을 만든다.
