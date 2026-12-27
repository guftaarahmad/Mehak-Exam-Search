"use strict";

// Offline support. Nothing here needs editing when pages, scripts or data
// change: the worker reads the pages to find the scripts and styles they use,
// and reads the scripts to find their data files ("data/x.json?v=3").
//
// - Pages: from the network, or from the cache when offline or very slow.
// - Scripts, styles, data: from the cache, unless the page asks for a newer
//   ?v= than the cached one. There is one cached copy per file.
// - sync(): about once an hour (asked for by pwa.js) every file is checked
//   against the server, and open pages are told which files changed.

const CACHE = "mehak-exam-search-v1";
const FONT_CACHE = "mehak-exam-search-fonts-v1";
const PREFIX = "mehak-exam-search-";
const SLOW_MS = 4000;

const SCOPE = new URL("./", self.location.href);
const PAGE_LINK = /href="([\w-]+\.html)["?#]/g;
const ASSET_LINK = /(?:href|src)="([\w./-]+\.(?:css|js|png|webmanifest)(?:\?v=\d+)?)"/g;
const DATA_LINK = /["'`](data\/[\w-]+\.json(?:\?v=\d+)?)["'`]/g;

const links = (text, pattern) => [...text.matchAll(pattern)].map((m) => new URL(m[1], SCOPE).href);
const version = (url) => Number(new URL(url).searchParams.get("v")) || 0;
const isFont = (url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);

// One cache entry per file, whatever its query string.
function keyOf(url) {
  const { origin, pathname } = new URL(url);
  return origin + pathname.replace(/\/index\.html$/, "/");
}

async function cached(key) {
  return (await caches.open(CACHE)).match(key, { ignoreVary: true });
}

async function store(key, response) {
  // A full disk must not stop the page from getting its file.
  try { await (await caches.open(CACHE)).put(key, response); } catch (e) { console.warn("Not cached:", key, e); }
}

// Work on one file at a time, so a page load and a sync never race on it.
const queue = new Map();
function locked(key, work) {
  const run = (queue.get(key) || Promise.resolve()).then(work);
  const settled = run.catch(() => {}).then(() => { if (queue.get(key) === settled) queue.delete(key); });
  queue.set(key, settled);
  return run;
}

async function download(url) {
  // "no-cache" revalidates with the server; unchanged files cost only a 304.
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response;
}

// Gets a script, style, icon or data file. Uses the cached copy if it is new
// enough, unless `check` is set. Changed files are added to `changed`.
function getFile(url, { check = false, changed } = {}) {
  const key = keyOf(url);
  return locked(key, async () => {
    const old = await cached(key);
    if (old && !check && version(old.url) >= version(url)) return old;
    const response = await download(url);
    if (old && changed && (await old.text()) !== (await response.clone().text())) changed.add(key);
    await store(key, response.clone());
    return response;
  });
}

// Caches a page after the files it needs, so the two always fit together offline.
async function savePage(key, response, options) {
  const text = await response.clone().text();
  await Promise.all(links(text, ASSET_LINK).map((url) => getFile(url)));
  const old = await cached(key);
  if (old && options.changed && (await old.text()) !== text) options.changed.add(key);
  await store(key, response);
  return text;
}

function checkPage(url, changed) {
  const key = keyOf(url);
  return locked(key, async () => savePage(key, await download(url), { changed }));
}

async function tellPages(changed) {
  if (!changed.size) return;
  const pages = await self.clients.matchAll({ type: "window" });
  for (const page of pages) page.postMessage({ type: "changed", files: [...changed] });
}

// Checks every page and its files. Pages are found from the links on the home page.
async function syncPages(changed) {
  const home = await checkPage(SCOPE.href, changed);
  const pages = [...new Set(links(home, PAGE_LINK))].filter((url) => keyOf(url) !== SCOPE.href);
  const texts = [home, ...await Promise.all(pages.map((url) => checkPage(url, changed)))];

  const assets = newest(texts.flatMap((text) => links(text, ASSET_LINK)));
  await Promise.all(assets.map((url) => getFile(url, { check: true, changed })));
  return assets;
}

async function syncData(assets, changed, saveData) {
  const scripts = await Promise.all(assets.filter((url) => /\.js(\?|$)/.test(url)).map((url) => cached(keyOf(url))));
  const texts = await Promise.all(scripts.filter(Boolean).map((response) => response.text()));
  for (const url of newest(texts.flatMap((text) => links(text, DATA_LINK)))) {
    // With the phone's data saver on, only refresh subjects that were already opened.
    if (saveData && !(await cached(keyOf(url)))) continue;
    await getFile(url, { check: true, changed });
  }
}

// Two scripts can ask for the same file with different ?v= numbers: keep the highest.
function newest(urls) {
  const best = new Map();
  for (const url of urls) {
    const key = keyOf(url);
    if (!best.has(key) || version(url) > version(best.get(key))) best.set(key, url);
  }
  return [...best.values()];
}

async function sync({ saveData, fonts = [] }) {
  const changed = new Set();
  try {
    const assets = await syncPages(changed);
    await syncData(assets, changed, saveData);
    await Promise.all(fonts.filter(isFont).map((url) => getFont(url)));
  } finally {
    await tellPages(changed);
  }
}

async function getFont(url) {
  const cache = await caches.open(FONT_CACHE);
  const hit = await cache.match(url, { ignoreVary: true });
  if (hit) return hit;
  const response = await fetch(url, { mode: "cors", credentials: "omit" });
  if (response.ok) await cache.put(url, response.clone()).catch(() => {});
  return response;
}

async function openPage(event, key) {
  const old = await cached(key);
  // Redirects are handed back to the browser to follow.
  const network = fetch(event.request.url, { cache: "no-cache", redirect: "manual" })
    .then((response) => ({ response, copy: response.ok ? response.clone() : null }));

  let servedOld = false;
  event.waitUntil(locked(key, async () => {
    const { copy } = await network;
    if (!copy || !(copy.headers.get("content-type") || "").includes("text/html")) return;
    const changed = new Set();
    await savePage(key, copy, { changed });
    if (servedOld) await tellPages(changed);
  }).catch(() => {}));

  if (!old) return (await network).response;
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS));
  const result = await Promise.race([network, slow]).catch(() => null);
  if (result && result.response.status < 500) return result.response;
  servedOld = true;
  return old;
}

async function openFile(request) {
  try {
    return await getFile(request.url);
  } catch (e) {
    // Offline with an older copy: better than nothing.
    return (await cached(keyOf(request.url))) || fetch(request);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(syncPages(new Set()).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Other sites on this domain share the cache storage, so only remove our own.
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE && n !== FONT_CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (!event.data || event.data.type !== "sync") return;
  event.waitUntil(sync(event.data).then(
    () => event.source && event.source.postMessage({ type: "synced" }),
    () => {}, // offline: pwa.js asks again on the next visit
  ));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (isFont(request.url)) {
    event.respondWith(getFont(request.url).catch(() => fetch(request)));
    return;
  }
  if (!request.url.startsWith(SCOPE.href)) return;
  const path = new URL(request.url).pathname.slice(SCOPE.pathname.length);
  if (request.mode === "navigate") {
    if (/^([\w-]+\.html)?$/.test(path)) event.respondWith(openPage(event, keyOf(request.url)));
  } else if (/^([\w-]+\.(js|css|webmanifest)|icons\/[\w-]+\.png|data\/[\w-]+\.json)$/.test(path)) {
    event.respondWith(openFile(request));
  }
});
