// KREAM QA 자동화 — JavaScript Playwright (4축 통합)
// 실행: npx playwright test kream.spec.js -g "AUTH" --headed

const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://kream.co.kr';
const TEST_USER = {
  email: '123thee@naver.com',   // ← 본인 계정으로 교체
  password: 'ehdrb155498#',          // ← 본인 비밀번호로 교체
};
const SAMPLE_PRODUCT_URL = `${BASE_URL}/products/1`; // ← 실제 상품 ID로 교체


// ────────────────────────────────────────────────────────────
// 봇 감지 속성 제거 헬퍼
// ────────────────────────────────────────────────────────────
async function removeWebdriver(page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
    Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3] });
    Object.defineProperty(navigator, 'languages', { get: () => ['ko-KR', 'ko'] });
    window.chrome = { runtime: {} };
  });
}


// ────────────────────────────────────────────────────────────
// Vue.js 입력 감지용 타이핑 헬퍼
// fill() 대신 실제 키보드처럼 한 글자씩 입력
// ────────────────────────────────────────────────────────────
async function typeInto(page, selector, text) {
  await page.click(selector);
  await page.waitForTimeout(200);
  // 기존 내용 전체 선택 후 삭제
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(100);
  // 한 글자씩 타이핑 (Vue 이벤트 정상 감지됨)
  await page.keyboard.type(text, { delay: 50 });
  await page.waitForTimeout(300);
}


// ────────────────────────────────────────────────────────────
// 공통 헬퍼: 로그인
// ────────────────────────────────────────────────────────────
async function login(page) {
  await removeWebdriver(page);
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  await typeInto(page, 'input[type="email"]', TEST_USER.email);
  await typeInto(page, 'input[type="password"]', TEST_USER.password);

  // 버튼 disabled 해제 대기 후 클릭
  await page.waitForFunction(() => {
    const btn = document.querySelector('button.btn.full.solid');
    return btn && !btn.disabled;
  }, { timeout: 8000 });

  await page.click('button.btn.full.solid:not([disabled])');
  await page.waitForURL(`${BASE_URL}/`, { timeout: 15000 });
}


// ════════════════════════════════════════════════════════════
// 1축: AUTH — 회원 / 로그인
// ════════════════════════════════════════════════════════════
test.describe('[AUTH] 회원 / 로그인', () => {

  test('AUTH-001 | 로그인 성공 → 홈 리다이렉트', async ({ page }) => {
    await removeWebdriver(page);
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    await typeInto(page, 'input[type="email"]', TEST_USER.email);
    await typeInto(page, 'input[type="password"]', TEST_USER.password);

    await page.waitForFunction(() => {
      const btn = document.querySelector('button.btn.full.solid');
      return btn && !btn.disabled;
    }, { timeout: 8000 });

    await page.click('button.btn.full.solid:not([disabled])');
    await page.waitForURL(`${BASE_URL}/`, { timeout: 15000 });
    expect(page.url()).toBe(`${BASE_URL}/`);
  });

  test('AUTH-003 | 잘못된 비밀번호 → 에러 메시지 노출', async ({ page }) => {
    await removeWebdriver(page);
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    await typeInto(page, 'input[type="email"]', TEST_USER.email);
    await typeInto(page, 'input[type="password"]', 'wrong_password_999!');

    await page.waitForFunction(() => {
      const btn = document.querySelector('button.btn.full.solid');
      return btn && !btn.disabled;
    }, { timeout: 8000 });

    await page.click('button.btn.full.solid:not([disabled])');

    const error = page.locator('[class*="error"], [class*="alert"], [class*="message"]').first();
    await expect(error).toBeVisible({ timeout: 5000 });
  });

  test('AUTH-005 | 로그인 후 페이지 이동 → 세션 유지', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/products`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    const myLink = page.locator('a[href*="mypage"], [class*="my-page"], [class*="profile"]').first();
    await expect(myLink).toBeVisible({ timeout: 5000 });
  });

  test('AUTH-007 | 로그아웃 → 마이페이지 접근 시 로그인 유도', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/logout`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    await page.goto(`${BASE_URL}/mypage`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    expect(page.url()).toMatch(/login/);
  });

  test('AUTH-008 | 비회원 구매 시도 → 로그인 유도', async ({ page }) => {
    await removeWebdriver(page);
    await page.goto(SAMPLE_PRODUCT_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    const buyBtn = page.locator('button:has-text("구매"), button:has-text("즉시 구매")').first();
    if (await buyBtn.count() === 0) test.skip();

    await buyBtn.click();
    await page.waitForTimeout(1500);

    const loginModal = page.locator('[class*="login"], [class*="modal"]');
    const isRedirected = page.url().includes('/login');
    expect(await loginModal.count() > 0 || isRedirected).toBeTruthy();
  });

});


// ════════════════════════════════════════════════════════════
// 2축: PRODUCT — 상품 상세 / 관심 / 구매 진입
// ════════════════════════════════════════════════════════════
test.describe('[PRODUCT] 상품 상세 / 관심 / 구매', () => {

  test('PROD-001 | 상품 상세 페이지 핵심 요소 렌더링', async ({ page }) => {
    await removeWebdriver(page);
    await page.goto(SAMPLE_PRODUCT_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    const name = page.locator('h1, .product-name, [class*="product-title"]').first();
    await expect(name).toBeVisible({ timeout: 5000 });

    const buyBtn = page.locator('button:has-text("구매"), button:has-text("즉시 구매")').first();
    await expect(buyBtn).toBeVisible({ timeout: 5000 });
  });

  test('PROD-002 | 사이즈 선택 → 가격 렌더링 유지', async ({ page }) => {
    await removeWebdriver(page);
    await page.goto(SAMPLE_PRODUCT_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    const sizeButtons = page.locator('[class*="size"]:not([disabled])');
    if (await sizeButtons.count() < 1) test.skip();

    await sizeButtons.nth(0).click();
    await page.waitForTimeout(800);

    const price = page.locator('[class*="price"]').first();
    await expect(price).toBeVisible({ timeout: 3000 });
  });

  test('PROD-003 | 관심 상품 등록/해제 토글 (로그인 필요)', async ({ page }) => {
    await login(page);
    await page.goto(SAMPLE_PRODUCT_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    const heartBtn = page.locator('button[class*="like"], button[class*="wish"], [class*="heart"]').first();
    if (await heartBtn.count() === 0) test.skip();

    const classBefore = await heartBtn.getAttribute('class');
    await heartBtn.click();
    await page.waitForTimeout(1000);
    const classAfter = await heartBtn.getAttribute('class');

    expect(classBefore).not.toEqual(classAfter);
  });

  test('PROD-007 | 사이즈 미선택 → 구매 불가 처리', async ({ page }) => {
    await login(page);
    await page.goto(SAMPLE_PRODUCT_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    const buyBtn = page.locator('button:has-text("즉시 구매"), button:has-text("구매하기")').first();
    if (await buyBtn.count() === 0) test.skip();

    await buyBtn.click();
    await page.waitForTimeout(1000);

    const isDisabled = await buyBtn.getAttribute('disabled') !== null;
    const alertVisible = await page.locator(':has-text("사이즈"), [class*="toast"], [class*="alert"]').count() > 0;
    expect(isDisabled || alertVisible).toBeTruthy();
  });

  test('PROD-005 | 즉시 구매 → 결제 페이지 진입', async ({ page }) => {
    await login(page);
    await page.goto(SAMPLE_PRODUCT_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    const sizeBtn = page.locator('[class*="size"]:not([disabled])').first();
    if (await sizeBtn.count() === 0) test.skip();

    await sizeBtn.click();
    await page.waitForTimeout(500);

    const buyBtn = page.locator('button:has-text("즉시 구매")').first();
    await buyBtn.click();
    await page.waitForLoadState('domcontentloaded');

    expect(page.url()).toMatch(/order|payment|checkout/);
  });

});


// ════════════════════════════════════════════════════════════
// 3축: ORDER — 주문 / 결제
// ════════════════════════════════════════════════════════════
test.describe('[ORDER] 주문 / 결제', () => {

  test('ORD-011 | 마이페이지 주문 내역 접근', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/mypage/orders`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const orderList = page.locator('[class*="order"], [class*="trade"]');
    const emptyMsg = page.locator(':has-text("내역이 없"), :has-text("거래 없")');
    expect(await orderList.count() > 0 || await emptyMsg.count() > 0).toBeTruthy();
  });

  test('ORD-012 | 주문 상태 값이 유효한 값인지 확인', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/mypage/orders`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const validStatuses = [
      '결제 완료', '입찰 중', '검수 중', '검수 완료',
      '배송 중', '배송 완료', '거래 완료', '취소', '반송'
    ];

    const statusEls = page.locator('[class*="status"], [class*="state"]');
    const count = await statusEls.count();
    if (count === 0) test.skip();

    for (let i = 0; i < Math.min(count, 5); i++) {
      const text = (await statusEls.nth(i).innerText()).trim();
      if (text) {
        const isValid = validStatuses.some(s => text.includes(s));
        expect(isValid, `유효하지 않은 상태값: "${text}"`).toBeTruthy();
      }
    }
  });

  test('ORD-001 | 배송지 관리 페이지 접근', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/mypage/addresses`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const addBtn = page.locator('button:has-text("추가"), button:has-text("등록")').first();
    const addressList = page.locator('[class*="address"]');
    const emptyMsg = page.locator(':has-text("배송지")');

    expect(
      await addBtn.count() > 0 ||
      await addressList.count() > 0 ||
      await emptyMsg.count() > 0
    ).toBeTruthy();
  });

});


// ════════════════════════════════════════════════════════════
// 4축: BACKOFFICE — 백오피스 (내부 URL로 교체 필요)
// ════════════════════════════════════════════════════════════
const BO_URL = 'https://kream.co.kr/admin'; // ← 실제 백오피스 URL로 교체
const BO_USER = {
  email: 'admin_test@kream.co.kr',
  password: 'admin_test_password',
};

async function adminLogin(page) {
  await removeWebdriver(page);
  await page.goto(`${BO_URL}/login`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  await typeInto(page, 'input[type="email"]', BO_USER.email);
  await typeInto(page, 'input[type="password"]', BO_USER.password);
  await page.waitForFunction(() => {
    const btn = document.querySelector('button.btn.full.solid');
    return btn && !btn.disabled;
  }, { timeout: 8000 });
  await page.click('button.btn.full.solid:not([disabled])');
  await page.waitForLoadState('domcontentloaded');
}

test.describe('[BACKOFFICE] 백오피스 주문/검수 관리', () => {

  test('BO-001 | 백오피스 주문 목록 페이지 접근', async ({ page }) => {
    await adminLogin(page);
    await page.goto(`${BO_URL}/orders`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const table = page.locator('table, [class*="order-list"]').first();
    await expect(table).toBeVisible({ timeout: 5000 });
  });

  test('BO-004 | 주문 상세에서 상태 변경 컨트롤 노출', async ({ page }) => {
    await adminLogin(page);
    await page.goto(`${BO_URL}/orders`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const firstRow = page.locator('table tbody tr, [class*="order-row"]').first();
    if (await firstRow.count() === 0) test.skip();

    await firstRow.click();
    await page.waitForLoadState('domcontentloaded');

    const statusControl = page.locator(
      'select[name*="status"], button:has-text("상태 변경"), [class*="status"]'
    ).first();
    await expect(statusControl).toBeVisible({ timeout: 5000 });
  });

  test('BO-008 | 회원 목록 페이지 접근 및 검색', async ({ page }) => {
    await adminLogin(page);
    await page.goto(`${BO_URL}/users`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const searchInput = page.locator('input[placeholder*="검색"], input[type="search"]').first();
    if (await searchInput.count() === 0) test.skip();

    await searchInput.fill('test@');
    await searchInput.press('Enter');
    await page.waitForTimeout(1500);

    const results = page.locator('table tbody tr, [class*="user-item"]');
    const emptyMsg = page.locator(':has-text("결과 없음"), :has-text("검색 결과가 없")');
    expect(await results.count() > 0 || await emptyMsg.count() > 0).toBeTruthy();
  });

});
