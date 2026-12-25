# PRJ-0377 SIGNALBOARD 파워BI 비주얼 — 제품 방향 v1.0

작성: 2026-12-25 · 상태: 시안 승인, 1단계 개발 · PRJ-0378(Grafana)에서 전환

## 무엇을 만드나

파워BI 보고서에 끼우는 차트. 시계열 값이 **사용자가 정한 기준을 언제부터 몇 분간, 얼마나 벗어났는지**를 차트·문장·목록으로 보여 준다. 데이터는 보고서 밖으로 보내지 않는다.

## 기본 기능과 다른 점

| | 파워BI 기본 이상 탐지 | SIGNALBOARD |
|---|---|---|
| 기준값 | 자동 계산, 민감도만 조절 | 사용자가 정함. 시간대별로 다르게 가능 |
| 결과 | 벗어난 점 표시 | 구간의 시작·끝·지속 시간 목록과 요약 문장 |
| 차트 | 선 그래프 한 계열 | 12종 |
| 색 | 파워BI 서식 | 테마 7종, 색약 배려 포함 |

제외한 후보: 간트 차트(2026년 10월 파워BI 기본 기능으로 추가됨, 미리보기), SPC 관리도(평점이 높은 무료 제품이 있음).

## 확인한 판매 조건 (2026-12-25)

| 항목 | 내용 | 출처 |
|---|---|---|
| 판매 방식 | 사용자당 월 또는 연 구독 | [1] |
| 수수료 | 3%, 등록비 없음 | [1][2] |
| 지급 | 매달, 합계 50달러부터 | [2] |
| 판매자 국가 | 한국 포함 | [3] |
| 한국 고객 | 신용카드 구매만 가능 | [4] |
| 계정 | 회사 계정, 법적 상호·주소, 세금 정보 검증 | [5][6] |
| 고객 지원 | 판매자가 직접 | [2] |
| 인증(선택) | 외부 서비스 접속 금지, 공개된 오픈소스만 사용 | [7] |

## 아직 모르는 것

- 사업자등록 없이 개인으로 판매할 수 있는지 (필요하다고 보고 준비)
- 살 사람이 있는지, 적정 가격
- 파워BI가 한 번에 넘겨주는 데이터 개수로 충분한지
- (정함 2026-12-26) 제품 이름 SIGNALBOARD, 모든 기능 무료로 시작

## 가져온 자료

`PRJ-0378에서-가져온-자료/` 폴더. Grafana 전용 내용은 파워BI에 맞게 바꿔 써야 한다.

| 자료 | 쓰는 방법 |
|---|---|
| `화면/SIGNALBOARD-승인용-시안.html` | 차트 12종·테마 7종의 기준 시안. 겉 틀은 파워BI로 바꾼다 |
| `화면/pc.png` 외 | 실제 Grafana에서 돌아간 1단계 화면 |
| 기능정의서·디자인시스템 v1.2 | 구간 판정, 상태 구분, 색 사용 원칙을 이어 쓴다 |
| API·UI·제품기획·개발인계 문서 | Grafana 전용. 참고만 한다 |
| `코드/core/receive.ts` | 시간·측정값·기준값 정리 규칙. 입력 부분만 파워BI 형식으로 바꾼다 |
| `코드/view/SignalView.tsx` | 그래프와 표 화면 |

기존 `막대공방` 설계서 4종은 판매자용 관리 화면 설계라, 팔 제품의 설계로는 쓰지 않고 참고만 한다.

## 진행 순서

파워BI 화면에 맞춘 시안 → 브리핑과 승인 → 개발. 승인 전에는 개발하지 않는다.

## 출처

1. https://learn.microsoft.com/en-us/partner-center/marketplace-offers/marketplace-commercial-transaction-capabilities-and-considerations
2. https://learn.microsoft.com/en-us/partner-center/marketplace-offers/marketplace-faq-publisher-guide
3. https://learn.microsoft.com/en-us/partner-center/marketplace-offers/supported-countries-regions
4. https://learn.microsoft.com/en-us/partner-center/marketplace-offers/marketplace-geo-availability-currencies
5. https://learn.microsoft.com/en-us/partner-center/marketplace-offers/open-a-developer-account
6. https://learn.microsoft.com/en-us/partner-center/marketplace-offers/transacting-commercial-marketplace
7. https://learn.microsoft.com/en-us/power-bi/developer/visuals/power-bi-custom-visuals-certified
8. 기본 이상 탐지: https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-anomaly-detection
