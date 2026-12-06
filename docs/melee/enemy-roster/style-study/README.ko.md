# 밀랍 봉인병 화풍 비교

[844×390 전투 비교](mobile-comparison.png)는 위에 기존 후보, 아래에 재작화 샘플을 놓았다. [전투 재생 GIF](playback.gif)에서 검사와 같은 배율로 대기, 예고, 방출, 회복, 피격, 패배가 이어진다. [12포즈 원래 크기](keyposes.png) · [아틀라스](atlas.png) · [명세](manifest.json) · [브라우저 기록](browser-checks.json)

- 기존 승인 로스터와 같은 포즈별 원화 방식으로 투구, 손가락, 무릎, 갑옷의 명암을 다시 그렸다. [주요 자세 원본](keyposes-source.png) · [연결 자세 원본](transitions-source.png)
- 빈손이 봉랍판 위로 올라가고 앞 무릎에 체중이 실린다. 손가락이 펴지면서 날카로운 봉랍 파편이 손끝에서 분리되며, 고정된 판은 쥔 손에 남는다. 파편은 검사의 오른팔 칸(5)까지 날아간다. 발사 시각과 접촉 간격은 기존 샘플과 같다. 비교 샘플의 궤적은 조준 높이가 바로 읽히는 직선으로 바꿨다.
- 844×390 브라우저에서 세 거리의 가드, 패링, 피격과 여섯 동작을 재생했다. 모바일 실기기 및 화풍 승인은 대기 상태다. 샘플은 `SCRIPT-N02`의 대체 후보 1종으로 저장했다.

원화는 기존 네 승인 외형을 참고해 이 작업에서 생성했다. 투명 성분 분리와 도트 격자 변환은 공식 GitHub `aldegad/sprite-gen` 4.4.0의 `sprite_gen/frames/extract.py`를 호출했다. 고정 리비전 `42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4`, Apache-2.0이며 상류 코드는 수정 없이 실행 환경에서 읽었다. 패링·가드·피격에는 레포에 있는 MIT `pixelfx`를 호출했다. [sprite-gen 라이선스](https://github.com/aldegad/sprite-gen/blob/42a5a497358b1647b2ac6d5b1a80d3dffdcaacf4/LICENSE) · [pixelfx 안내](../../../../src/vendor/pixelfx/NOTICE.md)

## 재현

레포 루트에서 검수용 Vite를 실행하고 `SPRITE_GEN_ROOT`를 위 리비전의 체크아웃 경로에 둔다. 비교 경로는 `/docs/melee/enemy-roster/review.html?id=SCRIPT-N02&style=seal`이다. 같은 주소에서 `style=seal`을 뺀 화면은 기존 후보를 재생한다.

```sh
PYTHONPATH="$SPRITE_GEN_ROOT" python docs/melee/enemy-roster/style-study/pack.py
node docs/melee/enemy-roster/style-study/capture.cjs /tmp/melee-style-capture
PYTHONPATH="$SPRITE_GEN_ROOT" python docs/melee/enemy-roster/style-study/record.py /tmp/melee-style-capture
```
