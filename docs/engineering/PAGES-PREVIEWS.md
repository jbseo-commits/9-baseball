# GitHub Pages 브랜치 미리보기 보존

GitHub Pages는 저장소당 사이트 하나이고 배포할 때마다 사이트 전체를 바꾼다. 예전 워크플로는 매 배포가
`main 운영본 + push한 브랜치 미리보기 하나`만 올려서, 한 브랜치를 push하면 다른 브랜치 미리보기가 모두 사라졌다.
`.github/workflows/deploy-pages.yml`은 이제 다른 브랜치 미리보기를 함께 실어 배포한다.

## 동작

| 작업(job) | 하는 일 |
| --- | --- |
| `preview` (main 제외) | push한 브랜치를 `/9-baseball/previews/<safe>/` 기준으로 빌드해 아티팩트 `pages-preview-<safe>`로 14일 보관. 같은 브랜치의 새 push가 오면 이전 빌드는 취소. |
| `site` | main 운영본 빌드(`pnpm test` 포함) → 이번 브랜치 미리보기 배치 → `scripts/pages-restore-previews.mjs`가 다른 브랜치 미리보기를 아티팩트에서 복원하고 `previews/index.html`·`previews/manifest.json` 작성. 동시에 여러 개면 가장 새 것만 남김. |
| `deploy` | Pages 배포. 한 번에 하나씩 순서대로. |

- `<safe>` = 브랜치 이름에서 영숫자·`.`·`_`·`-` 외 문자를 `-`로 바꾼 것 (`claude/melee-rebirth` → `claude-melee-rebirth`). 예전과 같은 주소.
- 복원 대상: 지금 존재하는 `ag/`·`codex/`·`claude/` 브랜치 중 최근 14일 안에 push된 것, 최신순 최대 12개, 사이트 전체 900 MiB 이내(Pages 한도 1 GB).
  브랜치를 지우면 다음 배포에서 빠진다.
- 예전 워크플로로 배포된 브랜치는 그 배포의 `github-pages` 아티팩트(1일 보관)에서 자기 미리보기 폴더만 꺼내 이어 붙인다.
- 복원은 최선 노력이다. 목록 조회·다운로드·압축 해제가 실패한 미리보기는 경고만 남기고 건너뛰며 배포는 멈추지 않는다.
- main push도 미리보기를 지우지 않는다(운영본만 새로 빌드하고 미리보기는 복원).
- 미리보기 목록: `/9-baseball/previews/` (최신순, 각 브랜치 마지막 push 시각).

## 한계

- push 이벤트는 **push한 브랜치 안의** 워크플로 파일을 쓴다. 이 변경이 main에 들어가고 각 브랜치가 main을 받아야 모든 push가 새 방식이 된다.
  그 전까지 예전 워크플로 브랜치를 push하면 사이트가 예전처럼 덮이지만, 다음 새 방식 배포가 아티팩트에서 다시 복원한다.
- 예전·새 워크플로는 동시 실행 그룹이 달라 거의 같은 시각에 배포되면 하나가 실패할 수 있다. 다음 배포가 바로잡는다.
- 미리보기 아티팩트 저장 용량: 공개 저장소라 Actions 아티팩트 저장은 무료.

## 검증

- `tests/pages-previews.test.js`: 브랜치 이름 규칙, 브랜치별 최신 아티팩트 선택, 삭제·만료·오래된 브랜치 제외, 예전 방식 배포 잇기, 개수 상한, 목록 HTML 이스케이프.
- 실제 저장소 브랜치·아티팩트 목록으로 선택 로직을 돌려 `claude/melee-rebirth` 미리보기를 예전 방식 `github-pages` 아티팩트에서 꺼내 복원(`melee.html`의 base 경로 확인).
- 합성 아티팩트로 `site`(tar)·`preview`(zip) 압축 해제와 미리보기 누락 시 오류 처리 확인.
