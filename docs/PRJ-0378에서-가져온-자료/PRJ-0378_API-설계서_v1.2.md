# PRJ-0378 API / 데이터 인터페이스 설계서 v1.2

## 1. 설계 결정
MVP에는 별도 HTTP REST API를 두지 않는다. Grafana Panel Plugin이 Grafana 런타임에서 전달받는 DataFrame과 패널 옵션을 입력 계약으로 사용한다. 서버 요구가 검증되지 않았으므로 인증·계정·구매자·결제 API를 설계하거나 구현 대상으로 간주하지 않는다.

## 2. 입력 계약(개념)
- DataFrame: Grafana가 패널에 전달한 프레임 컬렉션
- 시간 필드: 시간축으로 사용할 필드
- 값 필드: 수치형 관측값 필드
- 기준 필드(선택): 실제 데이터에 포함된 기준값
- panel options: 필드 선택, 임계값, 표시 옵션

실제 타입과 접근 방식은 사용 중인 Grafana SDK/API 버전의 타입 정의를 따른다. 임의의 독자 DTO로 Grafana 타입을 재정의하지 않는다.

## 3. 내부 분석 인터페이스(개념 TypeScript)
```ts
type AnalysisConfig = {
  timeField: string;
  valueField: string;
  baselineField?: string;
  threshold?: number;
};

type Candidate = {
  timestamp: number;
  observed: number;
  baseline: number;
  delta: number;
  deltaRatio?: number;
};

type AnalysisResult =
  | { status: "ready"; candidates: Candidate[] }
  | { status: "no-data" | "no-baseline" | "insufficient-samples" | "invalid-input" };
```

위 코드는 계약을 설명하는 개념 예시다. 실제 구현 시 Grafana SDK의 DataFrame/Field 타입을 사용하고, 결측·0 기준값·단위·부호·시간 정밀도 규칙을 명시한다.

## 4. 처리 흐름
1. 패널 props에서 DataFrame 및 options 수신
2. 선택 필드 존재·타입 검사
3. 기준값 유효성 검사
4. 순수 함수에서 후보 계산
5. 결과 상태와 후보를 UI에 전달
6. 원본 DataFrame은 변경하지 않음

## 5. 네트워크 및 보안
- MVP에서 플러그인 자체 HTTP 엔드포인트 없음
- 외부 LLM·분석 API 호출 없음
- 원본 쿼리·시계열·비밀정보 전송 없음
- 향후 서버가 필요해지면 목적, 인증, 권한, 보관, 삭제, 지역, 암호화, 개인정보 고지 및 Marketplace 정책을 별도 설계·심사

## 6. v1.0 API 초안 처리
v1.0의 17개 REST 엔드포인트는 MVP 구현 계약이 아니다. 계정·조직·구매·구독·결제 등 서버 중심 API는 제품 범위에서 제외한다. 향후 요구가 승인될 경우 별도 버전으로 재설계한다.
