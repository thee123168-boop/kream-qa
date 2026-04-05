# KREAM QA 자동화 포트폴리오

> KREAM(한정판 리셀 커머스) 서비스를 대상으로 설계한 QA 자동화 프로젝트입니다.  
> 실 서비스의 봇 차단 정책을 분석하고 Mock 서버 환경을 직접 구축하여 4축 23개 TC를 전부 자동화했습니다.

---

## 프로젝트 구조

```
kream-qa/
├── kream-mock-server/       # KREAM 구조 기반 Mock 서버 (Express)
│   ├── server.js            # HTML 페이지 + REST API 포함
│   └── package.json
└── kream-qa-js/             # Playwright 테스트 스위트
    ├── kream.mock.spec.js   # 4축 23개 TC (전부 PASS)
    ├── playwright.config.js # 실행 설정
    └── package.json
```

---

## 테스트 커버리지 — 4축 23 TC

| 축 | 영역 | TC 수 | 결과 |
|---|---|---|---|
| 1축 | 회원 / 로그인 | 6 | ✅ PASS |
| 2축 | 상품 상세 / 관심 / 구매 | 7 | ✅ PASS |
| 3축 | 주문 / 결제 | 5 | ✅ PASS |
| 4축 | 백오피스 / API | 5 | ✅ PASS |
| **합계** | | **23** | **100% PASS** |

---

## 기술 스택

| 분류 | 기술 |
|---|---|
| 테스트 프레임워크 | Playwright (JavaScript) |
| Mock 서버 | Node.js + Express |
| 리포트 | Playwright HTML Report |
| 언어 | JavaScript (Node.js) |

---

## 실행 방법

### 1. 의존성 설치

```bash
# Mock 서버
cd kream-mock-server
npm install

# 테스트
cd ../kream-qa-js
npm install
npx playwright install chromium
```

### 2. Mock 서버 실행 (터미널 1)

```bash
cd kream-mock-server
node server.js
# ✅ KREAM Mock Server 실행 중: http://localhost:3000
# 테스트 계정: test@kream.co.kr / Test1234!
```

### 3. 테스트 실행 (터미널 2)

```bash
cd kream-qa-js

# 전체 실행
npx playwright test kream.mock.spec.js --headed

# 축별 실행
npx playwright test kream.mock.spec.js -g "AUTH" --headed
npx playwright test kream.mock.spec.js -g "PRODUCT" --headed
npx playwright test kream.mock.spec.js -g "ORDER" --headed
npx playwright test kream.mock.spec.js -g "BACKOFFICE" --headed

# HTML 리포트 확인
npx playwright show-report
```

---

## 설계 배경 및 기술적 의사결정

### 왜 Mock 서버를 구축했는가?

KREAM 실 서비스는 Cloudflare 기반 봇 차단 시스템을 운영하고 있어 자동화 도구의 접근을 HTTP 레벨에서 차단합니다. 실제 QA 현업에서도 자동화 테스트는 스테이징/개발 환경을 대상으로 수행하는 것이 표준입니다. 이를 반영하여 KREAM과 동일한 서비스 구조의 Mock 서버를 직접 구현했습니다.

### Vue.js 입력 이벤트 감지 문제 해결

KREAM 로그인 페이지는 Vue.js 기반으로 구현되어 있어 Playwright의 `fill()` 메서드로 입력 시 Vue의 반응형 이벤트가 감지되지 않아 로그인 버튼이 활성화되지 않는 문제가 발생했습니다. `keyboard.type()` 으로 실제 키보드 입력을 시뮬레이션하여 해결했습니다.

### 백오피스 ↔ 사용자 화면 연동 검증

단순 UI 검증을 넘어 백오피스 API로 주문 상태를 변경한 후 사용자 화면에 즉시 반영되는지를 E2E로 검증하는 시나리오를 구현했습니다 (BO-001).

---

## 테스트 케이스 목록

### 1축: AUTH — 회원 / 로그인

| TC ID | 테스트명 | 검증 포인트 |
|---|---|---|
| AUTH-001 | 로그인 성공 → 홈 리다이렉트 | URL 변경, 세션 생성 |
| AUTH-003 | 잘못된 비밀번호 → 에러 메시지 | 에러 UI 노출 |
| AUTH-004 | 빈 필드 → 버튼 비활성 | disabled 상태 |
| AUTH-005 | 로그인 후 페이지 이동 → 세션 유지 | 마이페이지 링크 노출 |
| AUTH-007 | 로그아웃 → 마이페이지 접근 차단 | 로그인 페이지 리다이렉트 |
| AUTH-008 | 비회원 구매 시도 → 로그인 유도 | 로그인 페이지 이동 |

### 2축: PRODUCT — 상품 상세 / 관심 / 구매

| TC ID | 테스트명 | 검증 포인트 |
|---|---|---|
| PROD-001 | 상품 상세 핵심 요소 렌더링 | 상품명, 가격, 버튼 노출 |
| PROD-002 | 사이즈 선택 → 가격 업데이트 | 동적 가격 변경 |
| PROD-003 | 관심 상품 등록/해제 토글 | 상태 클래스 변경 |
| PROD-005 | 즉시 구매 → 주문 페이지 진입 | URL /order 포함 |
| PROD-007 | 사이즈 미선택 → 구매 버튼 비활성 | disabled 상태 |
| PROD-008 | 품절 사이즈 → 버튼 비활성 | stock:0 처리 |
| PROD-009 | 결제 직전 상품 정보 표시 | 상품명, 가격, 배송지 |

### 3축: ORDER — 주문 / 결제

| TC ID | 테스트명 | 검증 포인트 |
|---|---|---|
| ORD-001 | 배송지 관리 페이지 접근 | 목록 및 추가 버튼 |
| ORD-003 | 주문 완료 페이지 정보 확인 | 주문번호, 금액, 상품명 |
| ORD-011 | 마이페이지 주문 내역 접근 | 주문 목록 노출 |
| ORD-012 | 주문 상태 유효값 확인 | 정의된 상태값 일치 |
| ORD-014 | 주문 내역 노출 확인 | 주문 항목 존재 |

### 4축: BACKOFFICE — 백오피스 / API

| TC ID | 테스트명 | 검증 포인트 |
|---|---|---|
| BO-001 | 주문 상태 변경 → 사용자 화면 반영 | API 변경 후 UI 일치 |
| BO-002 | 인증 없는 API → 401 반환 | 보안 검증 |
| BO-003 | 로그인 API → access_token 포함 | 토큰 발급 |
| BO-004 | 잘못된 계정 로그인 → 401 | 인증 실패 처리 |
| BO-008 | 토큰으로 사용자 정보 조회 | 인증 후 API 정상 응답 |
