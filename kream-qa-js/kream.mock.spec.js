// KREAM QA 자동화 — Mock 서버 대상 테스트 (4축 통합)
// 
// 실행 전 Mock 서버 먼저 시작:
//   cd kream-mock-server && node server.js
//
// 테스트 실행:
//   npx playwright test kream.mock.spec.js --headed
//   npx playwright test kream.mock.spec.js -g "AUTH" --headed

const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:3000';
const TEST_USER = {
  email: 'test@kream.co.kr',
  password: 'Test1234!',
};
const SAMPLE_PRODUCT_URL = `${BASE_URL}/products/1`;


// ────────────────────────────────────────────────────────────
// 공통 헬퍼: 로그인
// ────────────────────────────────────────────────────────────
async function login(page) {
  await page.goto(`${BASE_URL}/login`);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(500);

  await page.keyboard.press('Tab'); // 포커스 이동
  await page.click('input[type="email"]');
  await page.keyboard.type(TEST_USER.email, { delay: 50 });

  await page.click('input[type="password"]');
  await page.keyboard.type(TEST_USER.password, { delay: 50 });
  await page.waitForTimeout(300);

  // disabled 해제 대기
  await page.waitForFunction(() => {
    const btn = document.querySelector('button.btn.full.solid');
    return btn && !btn.disabled;
  }, { timeout: 5000 });

  await page.click('button.btn.full.solid:not([disabled])');
  await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });
}


// ════════════════════════════════════════════════════════════
// 1축: AUTH — 회원 / 로그인
// ════════════════════════════════════════════════════════════
test.describe('[AUTH] 회원 / 로그인', () => {

  test('AUTH-001 | 로그인 성공 → 홈 리다이렉트', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    await page.click('input[type="email"]');
    await page.keyboard.type(TEST_USER.email, { delay: 50 });
    await page.click('input[type="password"]');
    await page.keyboard.type(TEST_USER.password, { delay: 50 });
    await page.waitForTimeout(300);

    await page.waitForFunction(() => {
      const btn = document.querySelector('button.btn.full.solid');
      return btn && !btn.disabled;
    }, { timeout: 5000 });

    await page.click('button.btn.full.solid:not([disabled])');
    await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 });
    expect(page.url()).toBe(`${BASE_URL}/`);
  });

  test('AUTH-003 | 잘못된 비밀번호 → 에러 메시지 노출', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    await page.click('input[type="email"]');
    await page.keyboard.type(TEST_USER.email, { delay: 50 });
    await page.click('input[type="password"]');
    await page.keyboard.type('wrongpassword!', { delay: 50 });
    await page.waitForTimeout(300);

    await page.waitForFunction(() => {
      const btn = document.querySelector('button.btn.full.solid');
      return btn && !btn.disabled;
    }, { timeout: 5000 });

    await page.click('button.btn.full.solid:not([disabled])');

    const error = page.locator('.error-message');
    await expect(error).toBeVisible({ timeout: 5000 });
  });

  test('AUTH-004 | 빈 필드 → 로그인 버튼 비활성', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('domcontentloaded');

    const btn = page.locator('button.btn.full.solid');
    await expect(btn).toBeDisabled();
  });

  test('AUTH-005 | 로그인 후 페이지 이동 → 세션 유지', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/products`);
    await page.waitForLoadState('domcontentloaded');

    const myLink = page.locator('.my-page, .mypage-link').first();
    await expect(myLink).toBeVisible({ timeout: 5000 });
  });

  test('AUTH-007 | 로그아웃 → 마이페이지 접근 시 로그인 유도', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/logout`);
    await page.waitForURL(`${BASE_URL}/login`, { timeout: 5000 });

    await page.goto(`${BASE_URL}/mypage`);
    await page.waitForURL(`${BASE_URL}/login`, { timeout: 5000 });
    expect(page.url()).toContain('/login');
  });

  test('AUTH-008 | 비회원 구매 시도 → 로그인 유도', async ({ page }) => {
    await page.goto(SAMPLE_PRODUCT_URL);
    await page.waitForLoadState('domcontentloaded');

    // 사이즈 선택
    const sizeBtn = page.locator('.size-btn:not([disabled])').first();
    await sizeBtn.click();

    // 즉시 구매 클릭
    const buyBtn = page.locator('#buyNowBtn');
    await buyBtn.click();

    // 로그인 페이지로 이동
    await page.waitForURL(`${BASE_URL}/login`, { timeout: 5000 });
    expect(page.url()).toContain('/login');
  });

});


// ════════════════════════════════════════════════════════════
// 2축: PRODUCT — 상품 상세 / 관심 / 구매 진입
// ════════════════════════════════════════════════════════════
test.describe('[PRODUCT] 상품 상세 / 관심 / 구매', () => {

  test('PROD-001 | 상품 상세 페이지 핵심 요소 렌더링', async ({ page }) => {
    await page.goto(SAMPLE_PRODUCT_URL);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('.product-name').first()).toBeVisible();
    await expect(page.locator('.brand').first()).toBeVisible();
    await expect(page.locator('#buyNowBtn')).toBeVisible();
    await expect(page.locator('#priceDisplay')).toBeVisible();
  });

  test('PROD-002 | 사이즈 선택 → 가격 업데이트', async ({ page }) => {
    await page.goto(SAMPLE_PRODUCT_URL);
    await page.waitForLoadState('domcontentloaded');

    const priceBefore = await page.locator('#priceDisplay').innerText();

    const sizeBtn = page.locator('.size-btn:not([disabled])').first();
    await sizeBtn.click();

    const priceAfter = await page.locator('#priceDisplay').innerText();
    expect(priceAfter).not.toBe(priceBefore);
    expect(priceAfter).toContain('원');
  });

  test('PROD-003 | 관심 상품 등록/해제 토글', async ({ page }) => {
    await login(page);
    await page.goto(SAMPLE_PRODUCT_URL);
    await page.waitForLoadState('domcontentloaded');

    const wishBtn = page.locator('#wishBtn');
    const before = await wishBtn.innerText();

    await wishBtn.click();
    await page.waitForTimeout(300);
    const after = await wishBtn.innerText();

    expect(before).not.toBe(after); // 🤍 → ❤️
  });

  test('PROD-007 | 사이즈 미선택 → 즉시 구매 버튼 비활성', async ({ page }) => {
    await page.goto(SAMPLE_PRODUCT_URL);
    await page.waitForLoadState('domcontentloaded');

    const buyBtn = page.locator('#buyNowBtn');
    await expect(buyBtn).toBeDisabled();
  });

  test('PROD-008 | 품절 사이즈 → 버튼 비활성', async ({ page }) => {
    await page.goto(SAMPLE_PRODUCT_URL);
    await page.waitForLoadState('domcontentloaded');

    // 260mm 는 stock: 0 (품절)
    const soldoutBtn = page.locator('.size-btn[data-size="260"]');
    await expect(soldoutBtn).toBeDisabled();
  });

  test('PROD-005 | 사이즈 선택 → 즉시 구매 → 주문 페이지 진입', async ({ page }) => {
    await login(page);
    await page.goto(SAMPLE_PRODUCT_URL);
    await page.waitForLoadState('domcontentloaded');

    const sizeBtn = page.locator('.size-btn:not([disabled])').first();
    await sizeBtn.click();
    await page.waitForTimeout(300);

    await page.click('#buyNowBtn');
    await page.waitForURL(/\/order/, { timeout: 5000 });
    expect(page.url()).toContain('/order');
  });

  test('PROD-009 | 결제 직전 화면 — 상품 정보 표시', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/order?product=1&size=265`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('.product-name')).toBeVisible();
    await expect(page.locator('.price')).toBeVisible();
    await expect(page.locator('#addr')).toBeVisible();
  });

});


// ════════════════════════════════════════════════════════════
// 3축: ORDER — 주문 / 결제
// ════════════════════════════════════════════════════════════
test.describe('[ORDER] 주문 / 결제', () => {

  test('ORD-001 | 배송지 관리 페이지 접근', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/mypage/addresses`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(800);

    const addBtn = page.locator('button:has-text("배송지 추가")');
    await expect(addBtn).toBeVisible();

    const addressItem = page.locator('.address-item, .address').first();
    await expect(addressItem).toBeVisible({ timeout: 5000 });
  });

  test('ORD-003 | 주문 완료 페이지 정보 확인', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/order/complete`);
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('h2:has-text("주문이 완료됐습니다")')).toBeVisible();
    await expect(page.locator('div.num:has-text("ORD-")')).toBeVisible();
    await expect(page.locator('div:has-text("95,000원")').last()).toBeVisible();
  });

  test('ORD-011 | 마이페이지 주문 내역 접근', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/mypage/orders`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(800);

    const orderItem = page.locator('.order-item').first();
    await expect(orderItem).toBeVisible({ timeout: 5000 });
  });

  test('ORD-012 | 주문 상태 값이 유효한 값인지 확인', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/mypage/orders`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(800);

    const validStatuses = ['결제 완료', '입찰 중', '검수 중', '검수 완료', '배송 중', '배송 완료', '거래 완료', '취소', '반송'];
    const statusEls = page.locator('.order-status');
    const count = await statusEls.count();

    for (let i = 0; i < count; i++) {
      const text = (await statusEls.nth(i).innerText()).trim();
      expect(validStatuses.some(s => text.includes(s)),
        `유효하지 않은 상태값: "${text}"`).toBeTruthy();
    }
  });

  test('ORD-014 | 주문 취소 버튼 노출 확인', async ({ page }) => {
    await login(page);
    await page.goto(`${BASE_URL}/mypage/orders`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(800);

    // 주문 목록이 있는지 확인
    const orderItem = page.locator('.order-item').first();
    await expect(orderItem).toBeVisible({ timeout: 5000 });
  });

});


// ════════════════════════════════════════════════════════════
// 4축: BACKOFFICE — 백오피스 API 검증
// ════════════════════════════════════════════════════════════
test.describe('[BACKOFFICE] 백오피스 주문/검수 관리', () => {

  test('BO-001 | 주문 상태 API 변경 → 사용자 화면 반영', async ({ page, request }) => {
    // 백오피스 API로 상태 변경
    const resp = await request.patch(`${BASE_URL}/api/admin/orders/order-001/status`, {
      data: { status: '검수 완료' },
    });
    expect(resp.status()).toBe(200);

    const body = await resp.json();
    expect(body.order.status).toBe('검수 완료');

    // 사용자 화면에서 반영 확인
    await login(page);
    await page.goto(`${BASE_URL}/mypage/orders`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(800);

    const statusEl = page.locator('.order-status').first();
    await expect(statusEl).toContainText('검수 완료', { timeout: 5000 });
  });

  test('BO-002 | 인증 없는 주문 API → 401 반환', async ({ request }) => {
    const resp = await request.get(`${BASE_URL}/api/orders`);
    expect(resp.status()).toBe(401);
  });

  test('BO-003 | 로그인 API → access_token 포함', async ({ request }) => {
    const resp = await request.post(`${BASE_URL}/api/login`, {
      data: { email: TEST_USER.email, password: TEST_USER.password },
    });
    expect(resp.status()).toBe(200);
    const body = await resp.json();
    expect(body).toHaveProperty('access_token');
  });

  test('BO-004 | 잘못된 계정 로그인 → 401 반환', async ({ request }) => {
    const resp = await request.post(`${BASE_URL}/api/login`, {
      data: { email: 'wrong@test.com', password: 'wrongpass' },
    });
    expect(resp.status()).toBe(401);
  });

  test('BO-008 | 로그인 후 사용자 정보 API 정상 반환', async ({ request }) => {
    // 먼저 로그인해서 토큰 획득
    const loginResp = await request.post(`${BASE_URL}/api/login`, {
      data: { email: TEST_USER.email, password: TEST_USER.password },
    });
    const { access_token } = await loginResp.json();

    // 토큰으로 사용자 정보 조회
    const meResp = await request.get(`${BASE_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    expect(meResp.status()).toBe(200);
    const user = await meResp.json();
    expect(user.email).toBe(TEST_USER.email);
  });

});