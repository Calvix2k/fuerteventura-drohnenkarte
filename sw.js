const CACHE = 'fv-map-v5';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './free.png',
  './vendor/leaflet.js', './vendor/leaflet.css', './vendor/suncalc.js', './vendor/images/layers.png', './vendor/images/marker-icon.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(SHELL.map(function(u){
      return c.add(new Request(u, {cache:'reload'})).catch(function(){});
    }));
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const isTile = /opentopomap\.org$|arcgisonline\.com$|cartocdn\.com$|ign\.es$|eox\.at$/.test(u.hostname);
  if (isTile) {
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match(e.request).then(function(r){
        return r || fetch(e.request).then(function(resp){
          if (resp && (resp.ok || resp.type === 'opaque')) c.put(e.request, resp.clone());
          return resp;
        }).catch(function(){ return r; });
      });
    }));
  } else if (/open-meteo\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(CACHE).then(function(c){
      return fetch(e.request).then(function(resp){
        if (resp && resp.ok) c.put(e.request, resp.clone());
        return resp;
      }).catch(function(){ return c.match(e.request); });
    }));
  } else if (u.origin === location.origin) {
    e.respondWith(fetch(e.request).then(function(resp){
      if (resp && resp.ok) {
        const copy = resp.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return resp;
    }).catch(function(){
      return caches.match(e.request).then(function(r){ return r || caches.match('./index.html'); });
    }));
  }
});

self.addEventListener('push', function(e){
  let d = { title: 'Wetterwarnung Fuerteventura', body: 'Neue Warnung für die Insel.' };
  try { if (e.data) d = Object.assign(d, e.data.json()); } catch(err) { if (e.data) d.body = e.data.text(); }
  e.waitUntil(self.registration.showNotification(d.title || 'Fuerteventura', {
    body: d.body || '',
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: 'fv-warn',
    renotify: true,
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for (let i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(self.registration.scope) === 0) { list[i].focus(); return; }
    }
    return clients.openWindow(target);
  }));
});
