/**
 * J&K Bank Banking Associate Preparation Platform
 * Service Worker - Offline Caching Engine
 * Release V5.1.0 (Guided Study Edition)
 *
 * Cache list = the exact 62-file runtime whitelist shipped in the APK.
 * Note: inside the Android WebView (file:// protocol) service workers never
 * register; this file serves hosted-PWA deployments of the same content.
 */

const CACHE_NAME = 'jkb-clerk-prep-v5.1.0';
const ASSETS_TO_CACHE = [
  './index.html',
  './manifest.json',
  './sw.js',
  './css/styles.css',
  './js/app.js',
  './js/storage.js',
  './js/daily_study_engine.js',
  './js/exam_engine.js',
  './js/speed_drill_engine.js',
  './js/study_material_engine.js',
  './js/test_data.js',
  './data/daily_lessons_data.js',
  './data/daily_study_curriculum.js',
  './data/formula_book_data.js',
  './data/textbook_english_data.js',
  './data/study_plans_data.js',
  './data/youtube_resources_data.js',
  './data/study_material/study_material_catalog.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/study_material_v3/eng_01.js',
  './data/study_material_v3/eng_02.js',
  './data/study_material_v3/eng_03.js',
  './data/study_material_v3/eng_04.js',
  './data/study_material_v3/eng_05.js',
  './data/study_material_v3/eng_06.js',
  './data/study_material_v3/eng_07.js',
  './data/study_material_v3/eng_08.js',
  './data/study_material_v3/eng_09.js',
  './data/study_material_v3/eng_10.js',
  './data/study_material_v3/eng_11.js',
  './data/study_material_v3/eng_12.js',
  './data/study_material_v3/quant_01.js',
  './data/study_material_v3/quant_02.js',
  './data/study_material_v3/quant_03.js',
  './data/study_material_v3/quant_04.js',
  './data/study_material_v3/quant_05.js',
  './data/study_material_v3/quant_06.js',
  './data/study_material_v3/quant_07.js',
  './data/study_material_v3/quant_08.js',
  './data/study_material_v3/quant_09.js',
  './data/study_material_v3/quant_10.js',
  './data/study_material_v3/quant_11.js',
  './data/study_material_v3/quant_12.js',
  './data/study_material_v3/quant_13.js',
  './data/study_material_v3/quant_14.js',
  './data/study_material_v3/quant_15.js',
  './data/study_material_v3/quant_16.js',
  './data/study_material_v3/reas_01.js',
  './data/study_material_v3/reas_02.js',
  './data/study_material_v3/reas_03.js',
  './data/study_material_v3/reas_04.js',
  './data/study_material_v3/reas_05.js',
  './data/study_material_v3/reas_06.js',
  './data/study_material_v3/reas_07.js',
  './data/study_material_v3/reas_08.js',
  './data/study_material_v3/reas_09.js',
  './data/study_material_v3/reas_10.js',
  './data/study_material_v3/reas_11.js',
  './data/study_material_v3/reas_12.js',
  './data/study_material_v3/reas_13.js',
  './data/study_material_v3/reas_14.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(
        keyList.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      }).catch(() => {
        if ((event.request.headers.get('accept') || '').includes('text/html')) {
          return caches.match('./index.html');
        }
      });
    })
  );
});
