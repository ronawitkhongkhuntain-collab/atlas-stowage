/* ATLAS Stowage — service worker
   เน็ตมา = โหลดไฟล์ล่าสุดจากเซิร์ฟเวอร์ทุกครั้ง (แก้ไฟล์บน GitHub แล้ว ทุกเครื่องได้เวอร์ชันใหม่ทันทีที่เปิดแอป ไม่ต้องลงใหม่)
   เน็ตหลุด = ใช้ไฟล์ที่เก็บไว้ล่าสุด */
const C = 'atlas-stowage-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; /* Supabase / CDN ไม่ยุ่ง */
  e.respondWith(
    fetch(r, { cache: 'no-store' }).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(m => m || caches.match('./index.html').then(x => x || caches.match('./'))))
  );
});
