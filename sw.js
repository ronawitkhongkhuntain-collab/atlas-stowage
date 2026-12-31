/* ATLAS Stowage — service worker (v2)
   เน็ตมา = โหลดไฟล์ล่าสุดจากเซิร์ฟเวอร์ทุกครั้ง
   เน็ตหลุด/ช้า = ใช้ "ไฟล์ล่าสุด" ที่เก็บไว้เท่านั้น (เก็บหน้าแอพไว้ชุดเดียว ไม่มีเวอร์ชันเก่าค้าง)
   v2: เดิมเก็บหน้าแอพแยกตามลิงก์ (?key=1, ?_=… ฯลฯ) ทำให้ตอนเน็ตหลุดบางครั้งได้หน้าเวอร์ชันเก่ามาก (เมนู 3D/อากาศ แปลนแบบเก่า)
       → ตอนนี้ทุกลิงก์ของหน้าแอพ ใช้ไฟล์เดียวกัน = ตัวล่าสุดเสมอ และล้างแคชเก่าทิ้งทั้งหมด */
const C = 'atlas-stowage-v2';
const PAGE = new URL('./index.html', self.registration.scope).href;
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const isPage = (r, u) => r.mode === 'navigate' || r.destination === 'document' || /\/(index\.html)?$/.test(u.pathname);
const withTimeout = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v) }, x => { clearTimeout(t); no(x) }) });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; /* Supabase / CDN ไม่ยุ่ง */
  if (isPage(r, u)) {
    e.respondWith(
      withTimeout(fetch(r, { cache: 'no-store' }), 12000).then(res => {
        if (res && res.ok && /text\/html/i.test(res.headers.get('content-type') || '')) { const cp = res.clone(); caches.open(C).then(c => c.put(PAGE, cp)).catch(() => {}); }
        return res;
      }).catch(() => caches.open(C).then(c => c.match(PAGE)).then(m => m || fetch(r)))
    );
    return;
  }
  const key = u.origin + u.pathname; /* ไฟล์อื่น เก็บตามชื่อไฟล์ (ไม่สน ?…) */
  e.respondWith(
    fetch(r, { cache: 'no-store' }).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(key, cp)).catch(() => {}); }
      return res;
    }).catch(() => caches.open(C).then(c => c.match(key)).then(m => m || Response.error()))
  );
});
