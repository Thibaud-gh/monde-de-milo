// The home-screen web app's own copy of the site, kept on the iPad: it opens without a
// connection and a voice clip never waits for the network. Registered by src/main.tsx,
// only when the site is opened from its home-screen icon.
//
// `vite build` fills in the list below: every file of the site with the SHA-256 of its
// content (see vite.config.ts). A file is stored under its path and that hash, so a new
// build downloads only what changed.
const FILES = new Map(/* files */ []);
const CACHE = 'milo-files-v1';
const scope = self.registration.scope;
const keyFor = path => `${scope}${path}?rev=${FILES.get(path)}`;

async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

// Download what is missing, a few files at a time. A file whose content is not the one
// this build listed (a deployment still spreading) fails the installation: the browser
// tries again at the next launch, and the previous copy stays in use until then.
self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const have = new Set((await cache.keys()).map(request => request.url));
      const missing = [...FILES.keys()].filter(path => !have.has(keyFor(path)));
      let next = 0;
      const download = async () => {
        while (next < missing.length) {
          const path = missing[next++];
          const response = await fetch(scope + path, { cache: 'no-cache' });
          if (!response.ok) throw new Error(`${path}: ${response.status}`);
          const bytes = await response.arrayBuffer();
          if ((await sha256(bytes)) !== FILES.get(path)) throw new Error(`${path}: not this build's file`);
          const headers = {
            'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
            'Content-Length': String(bytes.byteLength),
          };
          await cache.put(keyFor(path), new Response(bytes, { headers }));
        }
      };
      await Promise.all(Array.from({ length: 6 }, download));
      await self.skipWaiting();
    })(),
  );
});

// Take over at once and drop the files this build no longer has.
self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const wanted = new Set([...FILES.keys()].map(keyFor));
      for (const request of await cache.keys()) if (!wanted.has(request.url)) await cache.delete(request);
      await self.clients.claim();
    })(),
  );
});

async function kept(path) {
  const cache = await caches.open(CACHE);
  return cache.match(keyFor(path));
}
// The audio element (the menu music, a voice before the first tap) asks for a part of a
// file: cut it from the copy here.
async function part(path, range) {
  const response = await kept(path);
  const asked = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!response || !asked || (!asked[1] && !asked[2])) return undefined;
  const bytes = await response.arrayBuffer();
  const size = bytes.byteLength;
  // "bytes=-500" is the last 500 bytes; "bytes=500-" runs to the end.
  const from = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
  const to = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(bytes.slice(from, to + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Content-Length': String(to - from + 1),
      'Content-Range': `bytes ${from}-${to}/${size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}
// The page itself comes from the network when it answers within three seconds, so a new
// version shows at the first launch after it is published; otherwise from the copy here.
async function page() {
  const waiting = new AbortController();
  const timer = setTimeout(() => waiting.abort(), 3000);
  try {
    const response = await fetch(scope, { cache: 'no-cache', signal: waiting.signal });
    if (response.ok) return response;
  } catch {
    // Offline or too slow.
  } finally {
    clearTimeout(timer);
  }
  return (await kept('index.html')) ?? fetch(scope);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (!request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  const path = (url.origin + url.pathname).slice(scope.length) || 'index.html';
  if (!FILES.has(path)) return;
  if (path === 'index.html') {
    event.respondWith(page());
    return;
  }
  // A voice clip's address carries the start of its hash (`?v=`): a newer page asking for
  // a re-recorded clip must not get the old one from here.
  const version = url.searchParams.get('v');
  if (version && !FILES.get(path).startsWith(version)) return;
  const range = request.headers.get('range');
  event.respondWith((range ? part(path, range) : kept(path)).then(response => response ?? fetch(request)));
});
