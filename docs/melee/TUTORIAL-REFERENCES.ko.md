# 처음 두 합에서 무엇을 배워야 하는가

에고 첫 플레이에서 “매 카드마다 눌러야 한다”는 오해가 생겼다. 첫 번째 목표는 **한 번 결정하고 손을 떼는 것**이다. 실전의 첫 판단은 ‘맡긴다’다. 조짐을 자기가 아는 버릇과 연결할 수 있을 때 개입한다. 직접 배치에서는 반대로 내 카드가 몸의 어느 칸에 놓였는지 스스로 확인해야 한다.

## 설계 자료

| 직접 확인한 자료 | 적용할 관찰 |
| --- | --- |
| [Roblox Creator Docs · Onboarding](https://github.com/Roblox/creator-docs/blob/ee698cc691486d4f20a726559c1bcf5b1940e3ef/content/en-us/production/game-design/onboarding.md) | 처음엔 꼭 필요한 조작부터, 끝에는 다음 목표를 준다. 카드를 직접 놓는지, 전사가 놓는지 먼저 구별한다. |
| [Roblox · Funnel events](https://github.com/Roblox/creator-docs/blob/ee698cc691486d4f20a726559c1bcf5b1940e3ef/content/en-us/production/analytics/funnel-events.md) | 처음부터 원정까지 단계별로 중단 지점을 살핀다. 이번에는 로컬 테스트에서 관찰하고 이용자 로그는 전송하지 않는다. |
| [Cloverwood Studio · Onboarding, tutorials and objective clarity](https://github.com/cloverwoodstudio/codex-game-dev-library/blob/8571f9f6908d773dfe25f9a85be6e2db6d5504c4/guides/design/onboarding-tutorials.md) | 시범, 안전한 실습, 결과 확인, 앞에서 익힌 행동의 결합 순으로 구성한다. |
| [Game-Anything · Teach by doing](https://github.com/HKUDS/Game-Anything/blob/bbae0f1e1d4c1fdb67d4365a8f23475aff572d6d/modes/guided/skills/ga-ux-flow/references/onboarding.md#teach-by-doing) | 조작을 발견하는 문제와 조작의 결과를 알아차리는 문제를 분리한다. |
| [The Battle for Wesnoth · 첫 시나리오의 check_undo](https://github.com/wesnoth/wesnoth/blob/a9a40567cd237ca0ce6f1842ebb06d9a6b23da76/data/campaigns/Heir_To_The_Throne_Classic/scenarios/00_Tutorial_part_1.cfg#L244-L355) | 목표를 벗어났을 때 되돌리는 법을 보여 준다. 이미 맞은 자리라면 같은 카드를 다시 누르게 하지 않는다. |
| [Mindustry · Onset 명령과 모바일 안내](https://github.com/Anuken/Mindustry/blob/19a0f40d44514f4802a8b79770456e7e32e34da0/core/assets/bundles/bundle.properties#L2439-L2445) | 지금 건드릴 대상과 그 행동의 효과를 한 쌍으로 보여 준다. 작은 화면에서는 실제 몸과 손패를 비워 둔다. |

## 튜토리얼을 호평한 Steam 이용자 리뷰 50건

[Steam-Reviews 공개 표본](https://github.com/GabrielVasconcel/Steam-Reviews/tree/ad73018daeeb4e153e64aeadf61afbd0e5f91a8e)에서 아래 네 파일의 추천 리뷰를 검색했다. tutorial·tutorials 주변 긍정 표현을 후보로 추려 원문 문맥을 읽고, “좋은 튜토리얼이 부족하다”와 외부 공략 칭찬, 같은 내용의 중복은 제외했다. 게임마다 서로 다른 긍정 문장 두 건을 고른 **정성 사례집**이다. 평가 순위, 이용자 전체의 합의, 최신판 평가나 25편 직접 플레이 결과를 뜻하지 않는다. 특히 2·4·9·12번은 남은 난점도 함께 언급한다. 오른쪽 열은 이 게임을 위해 내린 설계 판단이다.

번호의 앞은 파일 번호 [1](https://github.com/GabrielVasconcel/Steam-Reviews/blob/ad73018daeeb4e153e64aeadf61afbd0e5f91a8e/SteamReviews_parte_1.csv.gz) · [4](https://github.com/GabrielVasconcel/Steam-Reviews/blob/ad73018daeeb4e153e64aeadf61afbd0e5f91a8e/SteamReviews_parte_4.csv.gz) · [8](https://github.com/GabrielVasconcel/Steam-Reviews/blob/ad73018daeeb4e153e64aeadf61afbd0e5f91a8e/SteamReviews_parte_8.csv.gz) · [11](https://github.com/GabrielVasconcel/Steam-Reviews/blob/ad73018daeeb4e153e64aeadf61afbd0e5f91a8e/SteamReviews_parte_11.csv.gz)이고 뒤는 압축 해제 후 물리 행이다. 원본의 CR CR LF를 보존해 Python gzip.open의 텍스트 모드에서 newline=''와 enumerate(..., 1)을 쓴다. 예를 들어 4-984497은 4번 파일의 984497번째 줄이다. 원문·리뷰 데이터·게임 자산은 빌드에 넣지 않았다.

| # | 게임 | 확인 행 두 곳 | 호평과 한계 | 관문에서의 적용 |
|---|---|---|---|---|
| 1 | Skullgirls 2nd Encore | 4-984497, 4-984531 | 조작의 쓰임과 연속기까지 가르친다 | 정밀 받기 뒤에 돌파가 왜 필요한지 보여 준다. |
| 2 | Guilty Gear Xrd -Revelator- | 11-860907, 11-860955 | 격투 입문 설명이 뛰어나도 진입 장벽은 남는다 | 지시를 거부한 결과도 배움으로 남긴다. |
| 3 | Dead or Alive 5 Last Round | 8-30643, 8-30507 | 개별 인물의 기술을 익히기에 좋다 | 검사와 리브는 첫 방어 모양과 첫 조짐이 다르다. |
| 4 | Injustice Gods Among Us UE | 4-691555, 4-691745 | 빠른 입문에 도움, 일부 정밀 입력은 부담 | 첫 합은 생각할 시간을 주고 다음 합에 재입력을 요구하지 않는다. |
| 5 | Mount & Blade Warband | 11-553647, 11-593663 | 전투를 익히는 데 유용하다 | 움직임을 실전 전투로 보여 주고 실패한 합부터 재시도한다. |
| 6 | Magic Duels | 8-157877, 8-158011 | 플레이 중 새 용어를 익힌다 | 각 합에 필요한 카드부터 안내한다. |
| 7 | Shadowverse | 11-326435, 11-324643 | 이야기와 함께 진행하는 입문 | 말풍선과 거부 이유가 기억의 단서로 이어진다. |
| 8 | Sentinels of the Multiverse | 8-793991, 8-794049 | 원작 카드 게임을 몰라도 배울 수 있다 | 화면 속 칸과 카드 상태를 그대로 짚는다. |
| 9 | Spellweaver | 11-6093, 11-6489 | 기본은 쉽고 세부 조건은 놓치기 쉽다 | 피해가 없어도 왜 실패했는지 예약과 부위를 구분한다. |
| 10 | Chaos Reborn | 8-226749, 8-226831 | 조작하며 차근차근 규칙을 익힌다 | 한 장, 패링과 전진, 연사, 마무리 순으로 결합한다. |
| 11 | FTL Faster Than Light | 1-889575, 1-892057 | 복잡한 구조에서 기초를 빠르게 익힌다 | 지금 필요한 행동 한 가지에만 표식을 둔다. |
| 12 | Tharsis | 8-389089, 8-389965 | 기초를 배운 뒤에도 실패 경험이 필요하다 | 같은 조건에 다른 지시를 시도하고 직전 결과와 비교한다. |
| 13 | Blood Bowl 2 | 4-131655, 4-131951 | 이야기 속에서 규칙을 하나씩 더한다 | 한 합을 넘기면 다음 장면에서 방금 성공한 원리를 확인한다. |
| 14 | Total War SHOGUN 2 | 8-922475, 8-918215 | 시리즈를 처음 접해도 이해하기 쉽다 | 예고된 위치 수와 실제 발사 수를 구분한다. |
| 15 | Sins of a Solar Empire Rebellion | 1-246671, 1-248747 | 조작을 다시 살펴볼 수 있다 | 조작 도움과 패링 시범을 언제든 재호출한다. |
| 16 | Banished | 4-791849, 4-791979 | 초반 학습 부담을 줄인다 | 추천이 맞으면 다른 칸을 다시 짚을 필요가 없다고 알린다. |
| 17 | Big Pharma | 8-961777, 8-961901 | 직접 해 보며 익히고 빠르게 훑을 수도 있다 | 자세한 과제는 접고 실행 가능한 행동을 앞에 둔다. |
| 18 | Game Dev Tycoon | 4-443853, 4-446071 | 기본을 배우면 금방 선택을 시작한다 | 연습을 마치면 원정 덱 선택권이 누구에게 있는지 밝힌다. |
| 19 | Transport Fever | 11-261589, 11-262209 | 실제 임무에서 익히기 좋다 | 지킬 대상과 칸의 위치를 연결한다. |
| 20 | Endless Space Definitive Edition | 1-492157, 1-494171 | 더 깊게 파고들 여지를 준다 | 다음 원정에서 기억의 단서를 확인할 곳을 남긴다. |
| 21 | MechWarrior Online | 8-898027, 8-897779 | 간결한 훈련장이 유용하다 | 같은 두 합을 따로 다시 연습한다. |
| 22 | Guns of Icarus Online | 1-595087, 1-595403 | 본 게임 전 역할을 익히는 데 도움 | 전사의 카드 배치와 플레이어의 지시를 구분한다. |
| 23 | Star Wars Empire at War Gold Pack | 8-454527, 8-454593 | 목표가 명확하고 연습 과정이 즐겁다 | 조짐, 대응 지시, 반응을 한 흐름으로 보여 준다. |
| 24 | Spelunky | 4-429753, 4-432743 | 첫 도전의 도입이 좋다 | 재도전에서 지난 설정을 폐기하고 실패한 합만 되돌린다. |
| 25 | hackmud | 11-431249, 11-431303 | 이야기의 주제와 학습이 어울린다 | 사수와 문 뒤 사람, 기다리는 배를 전사의 말과 연결한다. |

## 사람에게 확인할 질문

1. 에고에서 한 번 누른 뒤 두 번째 화살이 오면 어떻게 해야 할까? 누르지 않아도 진행하고 필요할 때만 변경하면 된다.
2. 거부와 일치율 상승이 동시에 일어난 까닭은? 거부했어도 피해 없이 넘기면 일치율이 조금 오른다.
3. 직접 배치에서 한 장을 놓은 뒤 노리는 칸이 달라지면? 선택이 남아 있을 때 몸의 다른 칸을 짚는다. 같은 카드를 다시 누르면 회수한다.

첫 계정으로 5명이 도움 없이 세 행동을 해 보는 것이 다음 검증이다. 화면 자동화는 입력·전투 결과와 표시의 일치까지만 검사한다.
