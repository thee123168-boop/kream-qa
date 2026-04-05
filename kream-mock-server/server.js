// KREAM Mock Server
// 실행: node server.js
// 주소: http://localhost:3000

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Mock 데이터 ──────────────────────────────────────
const MOCK_USER = {
  email: 'test@kream.co.kr',
  password: 'Test1234!',
  name: '테스트유저',
  id: 'user-001',
};

const MOCK_PRODUCTS = [
  {
    id: 1,
    name: 'Nike Air Force 1 Low White',
    brand: 'Nike',
    sizes: [
      { size: '255', buy_price: 89000, sell_price: 75000, stock: 3 },
      { size: '260', buy_price: 92000, sell_price: 78000, stock: 0 },
      { size: '265', buy_price: 95000, sell_price: 80000, stock: 5 },
      { size: '270', buy_price: 98000, sell_price: 82000, stock: 2 },
    ],
  },
];

const MOCK_ORDERS = [
  { id: 'order-001', product_name: 'Nike Air Force 1 Low White', size: '265', price: 95000, status: '검수 중', created_at: '2025-04-01', address: '서울시 강남구 테헤란로 123' },
  { id: 'order-002', product_name: 'Adidas Samba OG', size: '270', price: 120000, status: '배송 중', created_at: '2025-03-28', address: '서울시 마포구 합정동 456' },
];

const MOCK_ADDRESSES = [
  { id: 'addr-001', name: '집', address: '서울시 강남구 테헤란로 123', detail: '101호', phone: '010-1234-5678', is_default: true },
];

const sessions = {};

// ════════════════════════════════════════════════════════
// HTML 페이지
// ════════════════════════════════════════════════════════

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>KREAM Mock</title>
<style>body{font-family:sans-serif;margin:0}header{display:flex;justify-content:space-between;align-items:center;padding:16px 32px;border-bottom:1px solid #eee}.logo{font-size:24px;font-weight:900}nav a{margin-left:16px;text-decoration:none;color:#333}.hero{text-align:center;padding:60px 20px}.products{display:flex;gap:16px;flex-wrap:wrap;padding:20px 32px}.product-item{border:1px solid #eee;border-radius:8px;padding:16px;width:200px;cursor:pointer}</style>
</head><body>
<header><div class="logo">KREAM</div>
<nav><a href="/">HOME</a><a href="/products">SHOP</a><span id="authNav"></span></nav></header>
<div class="hero"><h1>KICKS RULE EVERYTHING AROUND ME</h1></div>
<div class="products"><div class="product-item" onclick="location.href='/products/1'"><div class="product-name">Nike Air Force 1 Low White</div><div>Nike</div></div></div>
<script>
  const t = localStorage.getItem('token');
  document.getElementById('authNav').innerHTML = t
    ? '<a href="/mypage" class="my-page mypage-link" style="margin-left:16px">마이페이지</a><a href="/logout" style="margin-left:16px">로그아웃</a>'
    : '<a href="/login" style="margin-left:16px">로그인</a>';
</script></body></html>`);
});

app.get('/login', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>KREAM - 로그인</title>
<style>body{font-family:sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f9f9f9}.box{background:#fff;padding:40px;border-radius:12px;width:360px;box-shadow:0 2px 12px rgba(0,0,0,.08)}.logo{text-align:center;font-size:28px;font-weight:900;margin-bottom:8px}.sub{text-align:center;font-size:12px;color:#888;margin-bottom:32px}label{display:block;font-size:13px;margin-bottom:6px;color:#555}input{width:100%;padding:12px;border:1px solid #ddd;border-radius:6px;font-size:14px;box-sizing:border-box;margin-bottom:16px}.btn{width:100%;padding:14px;border:none;border-radius:6px;font-size:15px;font-weight:700;cursor:pointer}.btn.full.solid{background:#111;color:#fff}.btn.full.solid:disabled{background:#ccc;cursor:not-allowed}.error-message{color:#e53e3e;font-size:13px;margin-top:8px;display:none}</style>
</head><body><div class="box">
<div class="logo">KREAM</div><div class="sub">KICKS RULE EVERYTHING AROUND ME</div>
<label>이메일 주소</label>
<input type="email" id="email" placeholder="예) kream@kream.co.kr" autocomplete="off" />
<label>비밀번호</label>
<input type="password" id="password" placeholder="비밀번호를 입력하세요" />
<div class="error-message" id="errorMsg">이메일 또는 비밀번호를 확인해주세요.</div>
<button type="button" class="btn full solid" id="loginBtn" disabled>로그인</button>
</div>
<script>
  const em = document.getElementById('email');
  const pw = document.getElementById('password');
  const btn = document.getElementById('loginBtn');
  const err = document.getElementById('errorMsg');
  function check(){ btn.disabled = !(em.value.length > 0 && pw.value.length > 0); }
  em.addEventListener('input', check);
  pw.addEventListener('input', check);
  btn.addEventListener('click', async () => {
    const res = await fetch('/api/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email:em.value, password:pw.value}) });
    const data = await res.json();
    if(res.ok){ localStorage.setItem('token', data.access_token); window.location.href='/'; }
    else { err.style.display='block'; }
  });
</script></body></html>`);
});

app.get('/logout', (req, res) => {
  res.send(`<!DOCTYPE html><html><head><meta charset="UTF-8"><script>localStorage.removeItem('token');window.location.href='/login';</script></head><body>로그아웃 중...</body></html>`);
});

app.get('/mypage', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>마이페이지</title>
<style>body{font-family:sans-serif;padding:32px}nav a{margin-right:16px;text-decoration:none;color:#333}.my-page{font-weight:700}h2{font-size:22px;font-weight:700;margin:24px 0 16px}</style>
</head><body>
<nav><a href="/">홈</a><a href="/mypage" class="my-page mypage-link">마이페이지</a><a href="/mypage/orders">주문내역</a><a href="/mypage/addresses">배송지</a><a href="/logout">로그아웃</a></nav>
<h2>마이페이지</h2>
<script>if(!localStorage.getItem('token')){ window.location.href='/login'; }</script>
</body></html>`);
});

app.get('/mypage/orders', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>주문내역</title>
<style>body{font-family:sans-serif;padding:32px}nav a{margin-right:16px;text-decoration:none;color:#333}.my-page{font-weight:700}h2{font-size:20px;font-weight:700;margin-bottom:20px}.order-item{border:1px solid #eee;border-radius:8px;padding:16px;margin-bottom:12px}.order-status{font-weight:700}</style>
</head><body>
<nav><a href="/">홈</a><a href="/mypage" class="my-page mypage-link">마이페이지</a><a href="/logout">로그아웃</a></nav>
<h2>주문 내역</h2><div id="list"></div>
<script>
  if(!localStorage.getItem('token')){ window.location.href='/login'; }
  fetch('/api/orders',{headers:{'Authorization':'Bearer '+localStorage.getItem('token')}})
  .then(r=>r.json()).then(orders=>{
    document.getElementById('list').innerHTML = orders.length
      ? orders.map(o=>'<div class="order-item"><div>'+o.product_name+' ('+o.size+')</div><div class="order-status status">'+o.status+'</div><div>'+o.price.toLocaleString()+'원</div></div>').join('')
      : '<p>주문 내역이 없습니다.</p>';
  });
</script></body></html>`);
});

app.get('/mypage/addresses', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>배송지</title>
<style>body{font-family:sans-serif;padding:32px}nav a{margin-right:16px;text-decoration:none;color:#333}h2{font-size:20px;font-weight:700;margin-bottom:20px}.address-item{border:1px solid #eee;border-radius:8px;padding:16px;margin-bottom:12px}.btn-add{padding:10px 20px;background:#111;color:#fff;border:none;border-radius:6px;cursor:pointer;margin-bottom:16px}</style>
</head><body>
<nav><a href="/">홈</a><a href="/mypage" class="my-page">마이페이지</a><a href="/logout">로그아웃</a></nav>
<h2>배송지 관리</h2>
<button class="btn-add" onclick="alert('배송지 추가')">배송지 추가</button>
<div id="list"></div>
<script>
  if(!localStorage.getItem('token')){ window.location.href='/login'; }
  fetch('/api/addresses',{headers:{'Authorization':'Bearer '+localStorage.getItem('token')}})
  .then(r=>r.json()).then(addrs=>{
    document.getElementById('list').innerHTML = addrs.map(a=>'<div class="address-item address"><div>'+a.name+(a.is_default?' (기본)':'')+'</div><div>'+a.address+' '+a.detail+'</div><div>'+a.phone+'</div></div>').join('');
  });
</script></body></html>`);
});

app.get('/products', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>상품목록</title>
<style>body{font-family:sans-serif;padding:32px}nav a{margin-right:16px;text-decoration:none;color:#333}.my-page{font-weight:700}.products{display:flex;gap:16px;flex-wrap:wrap;margin-top:20px}.product-item{border:1px solid #eee;border-radius:8px;padding:16px;width:200px;cursor:pointer}</style>
</head><body>
<nav><a href="/">홈</a><a href="/mypage" class="my-page mypage-link">마이페이지</a><a href="/logout">로그아웃</a></nav>
<div class="products"><div class="product-item" onclick="location.href='/products/1'"><div class="product-name">Nike Air Force 1 Low White</div><div>Nike</div></div></div>
</body></html>`);
});

app.get('/products/:id', (req, res) => {
  const p = MOCK_PRODUCTS.find(p => p.id === parseInt(req.params.id));
  if (!p) return res.status(404).send('Not found');
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>${p.name}</title>
<style>body{font-family:sans-serif;padding:32px}nav a{margin-right:16px;text-decoration:none;color:#333}h1{font-size:22px;font-weight:700;margin-bottom:8px}.brand{color:#888;margin-bottom:16px}.size-list{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}.size-btn{padding:8px 16px;border:1px solid #ddd;border-radius:6px;cursor:pointer;background:#fff}.size-btn.selected{border-color:#111;background:#111;color:#fff}.size-btn:disabled{background:#f5f5f5;color:#ccc;cursor:not-allowed}.price{font-size:20px;font-weight:700;margin-bottom:20px}.btn-buy{padding:14px 32px;background:#111;color:#fff;border:none;border-radius:6px;font-size:15px;font-weight:700;cursor:pointer;margin-right:8px}.btn-buy:disabled{background:#ccc;cursor:not-allowed}.btn-wish{padding:14px 20px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer;font-size:20px}.btn-wish.active{color:red;border-color:red}</style>
</head><body>
<nav><a href="/">홈</a><a href="/products">상품목록</a><a href="/mypage" class="my-page">마이페이지</a></nav>
<h1 class="product-name">${p.name}</h1>
<div class="brand">${p.brand}</div>
<div class="size-list">
${p.sizes.map(s => `<button class="size-btn${s.stock===0?' soldout':''}" data-size="${s.size}" data-price="${s.buy_price}"${s.stock===0?' disabled':''} onclick="selectSize(this,${s.buy_price})">${s.size}</button>`).join('')}
</div>
<div class="price" id="priceDisplay">사이즈를 선택하세요</div>
<div style="display:flex;gap:8px;align-items:center">
  <button class="btn-buy" id="buyNowBtn" disabled onclick="buyNow()">즉시 구매</button>
  <button class="btn-wish like heart" id="wishBtn" onclick="toggleWish(this)">🤍</button>
</div>
<script>
  let sel=null;
  function selectSize(btn,price){
    document.querySelectorAll('.size-btn').forEach(b=>b.classList.remove('selected'));
    btn.classList.add('selected'); sel=btn.dataset.size;
    document.getElementById('priceDisplay').textContent=price.toLocaleString()+'원';
    document.getElementById('buyNowBtn').disabled=false;
  }
  function buyNow(){
    if(!localStorage.getItem('token')){ window.location.href='/login'; return; }
    window.location.href='/order?product=${p.id}&size='+sel;
  }
  function toggleWish(btn){
    if(!localStorage.getItem('token')){ window.location.href='/login'; return; }
    btn.classList.toggle('active');
    btn.textContent=btn.classList.contains('active')?'❤️':'🤍';
  }
</script></body></html>`);
});

app.get('/order', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>주문확인</title>
<style>body{font-family:sans-serif;padding:32px}h2{font-size:20px;font-weight:700;margin-bottom:20px}.order-info{border:1px solid #eee;border-radius:8px;padding:20px;margin-bottom:20px}.btn{padding:14px 32px;background:#111;color:#fff;border:none;border-radius:6px;font-size:15px;cursor:pointer}</style>
</head><body>
<h2>주문 확인</h2>
<div class="order-info">
  <div class="product-name" id="pname">Nike Air Force 1 Low White</div>
  <div id="sinfo"></div><div class="price" id="price">95,000원</div>
  <div id="addr">배송지: 서울시 강남구 테헤란로 123</div>
</div>
<button class="btn" onclick="location.href='/order/complete'">결제하기</button>
<script>
  if(!localStorage.getItem('token')){ window.location.href='/login'; }
  const p=new URLSearchParams(window.location.search);
  document.getElementById('sinfo').textContent='사이즈: '+(p.get('size')||'-');
</script></body></html>`);
});

app.get('/order/complete', (req, res) => {
  res.send(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>주문완료</title>
<style>body{font-family:sans-serif;text-align:center;padding:60px}h2{font-size:24px;font-weight:700}.num{color:#888;margin:8px 0 24px}.btn{padding:12px 28px;background:#111;color:#fff;border:none;border-radius:6px;cursor:pointer}</style>
</head><body>
<h2>🎉 주문이 완료됐습니다!</h2>
<div class="num">주문번호: ORD-20250403-001</div>
<div>결제금액: 95,000원</div><div>상품명: Nike Air Force 1 Low White (265)</div>
<div>배송지: 서울시 강남구 테헤란로 123</div><br>
<button class="btn" onclick="location.href='/mypage/orders'">주문내역 보기</button>
</body></html>`);
});

// ════════════════════════════════════════════════════════
// API
// ════════════════════════════════════════════════════════
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (email === MOCK_USER.email && password === MOCK_USER.password) {
    const token = 'mock-token-' + Date.now();
    sessions[token] = { email, userId: MOCK_USER.id };
    return res.json({ access_token: token, user: { email, name: MOCK_USER.name } });
  }
  res.status(401).json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' });
});

app.get('/api/users/me', (req, res) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (!token || !sessions[token]) return res.status(401).json({ error: 'Unauthorized' });
  res.json({ email: MOCK_USER.email, name: MOCK_USER.name });
});

app.get('/api/orders', (req, res) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (!token || !sessions[token]) return res.status(401).json({ error: 'Unauthorized' });
  res.json(MOCK_ORDERS);
});

app.patch('/api/admin/orders/:id/status', (req, res) => {
  const order = MOCK_ORDERS.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Not found' });
  order.status = req.body.status;
  res.json({ success: true, order });
});

app.get('/api/addresses', (req, res) => {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (!token || !sessions[token]) return res.status(401).json({ error: 'Unauthorized' });
  res.json(MOCK_ADDRESSES);
});

app.get('/api/products/:id', (req, res) => {
  const product = MOCK_PRODUCTS.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ error: 'Not found' });
  res.json(product);
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log('✅ KREAM Mock Server 실행 중: http://localhost:' + PORT);
  console.log('   테스트 계정: ' + MOCK_USER.email + ' / ' + MOCK_USER.password);
});