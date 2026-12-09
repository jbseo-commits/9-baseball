# Motion v2 전체 로스터 검수본

제작 순서는 흑검사, 이네스, 카르나, 리브, 세라, 보스, 엘리트, 일반이다. 각 적 등급에서는 로스터의 BELL → KITE → REEL → KILN → SCRIPT → GLASS → ROOT → ASH → TIDE → NAIL 순서를 따른다.

`roster.py`는 플레이 원화를 캐릭터별 ZIP으로 등록한다. 적은 기존 예고·방출·회복의 셀, 시간, 목표 부위와 방출 소켓을 가져온다. 보스는 페이즈 전환과 2상 시트, 다중 패턴은 추가 방출을 포함한다. 연속 발사가 긴 클립은 원본 재생을 보존하고 최대 6장의 키포즈도 기록한다. 잿불 방패개체 ASH-E02는 현행 3연사 아틀라스를 사용한다.

아틀라스와 분리 PNG는 논리 160×160 도트를 정확히 2배 최근접 확대한다. 좌표는 확대 전 기준이며 발 피벗은 `[80,144]`다. 대기와 접촉 장의 독립 레이어가 있는 경우 manifest에 위치·애니메이션 소켓을 남긴다. 적 투사체는 현행 탄체 실루엣을 쓰고 배우 팔레트의 최근접색으로 변환해 별도 PNG에 저장한다. 재생 시간은 키포즈 검수용이다. 등록된 원화와 부족한 키포즈·가림 복원은 개체별 README와 전체 현황에 기록한다.

## 재생성

로컬의 Pixelcore v0.2.0과 Pillow를 사용한다. 코드에서 PixelBuf의 도트 격자에 분리 경계를 그린다. [Pixelcore 공식 리비전](https://github.com/xikhar/pixelcore/tree/d6ed15e496217985402e6ef0f6c37bb6d35d7b42) · [도구 MIT 라이선스](https://github.com/xikhar/pixelcore/blob/d6ed15e496217985402e6ef0f6c37bb6d35d7b42/LICENSE)

```sh
python scripts/art/melee-motion-v2/roster.py /tmp/melee-motion-v2-review
python scripts/art/melee-motion-v2/check_roster.py /tmp/melee-motion-v2-review
```

검사기는 ZIP과 GIF 섹션, 정확한 확대, 알파·팔레트, 기준 좌표, 정지 레이어 재합성과 방출 소켓을 대조한다. 가림 복원과 전투 크기 가독성은 개체별 육안 검수에서 기록한다. 플레이판 연결과 배포는 개체별 현황에서 집계한다.
