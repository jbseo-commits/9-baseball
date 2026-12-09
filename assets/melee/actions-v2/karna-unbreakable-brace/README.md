# 카르나 · 꺼지지 않는 버팀목

‘재받침’ 왼쪽 완성기 `haftBrace/guard`의 ACTION이다. 도끼 자루를 겨누며 무릎을 낮추는 자세와, 자루를 잡은 채 어깨와 골반을 들어 올리는 자세를 그렸다. 발 피벗 [80,144], 제4컷 접점 [129,112], 시작 후 250ms 접촉, 160ms 접촉 자세와 총 580ms 길이를 사용한다.

- 승인 원본은 이 저장소 `e8d257344683f658387d7890348520972c548d82`의 `assets/melee/masteries/karna.webp`다. SHA-256 `4c2af1d21f777ddd79bb08829fb90c848e0598d06f5282b7caf7f81fa489d49f`, 원본 제작 자료 ID `exec-fa679ef7-8f9f-4b18-bc0f-ef902d921862.png`.
- `build.py`가 승인 어깨 보호구, 얼굴, 발, 도끼날 픽셀을 사용하고 새 팔과 자루 각도를 160×160 네이티브 격자에 그린다. 원본은 마젠타 키의 960×160 PNG, 런타임은 640×480 무손실 WebP다.
- 승인 여덟 셀의 RGBA는 동일하다. 오른쪽 ‘재버팀 궤도’와 모션 줄이기는 승인 네 자세를 재생한다.

```sh
python assets/melee/actions-v2/karna-unbreakable-brace/build.py assets/melee/masteries/karna.webp /tmp/karna-unbreakable-brace
```
