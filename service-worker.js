// TOOLPHARMACY — Service Worker
// Mỗi lần CẬP NHẬT NỘI DUNG file index.html, hãy đổi số bản dưới đây (v1 -> v2 -> v3...)
// để trình duyệt biết xoá cache cũ và tải bản mới.
const CACHE_NAME = 'toolpharmacy-v3';

const CORE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
// SDK ngoài (Firebase) — cache thêm nếu tải được, nhưng không được làm hỏng
// việc cài đặt Service Worker nếu mạng yếu/CORS chặn (core app vẫn phải chạy offline được).
const EXTRA_URLS = [
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics-compat.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_URLS).then(() =>
        Promise.allSettled(EXTRA_URLS.map((url) => cache.add(url)))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: trả ngay bản trong cache (nhanh + chạy được khi mất mạng),
// đồng thời âm thầm tải bản mới nhất từ mạng để cập nhật cache cho lần sau.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && event.request.url.startsWith(self.location.origin)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => cached); // mất mạng -> dùng bản cache

      return cached || network;
    })
  );
});
