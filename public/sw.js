// v6：故事資源與 shell 共用同一 cache。禁止只為換 shell 檔而升版——
// activate 會刪掉非 CACHE_NAME 的整個 cache，回訪者最多 120MB 離線故事會被清光。
// shell 改 precache AVIF：SW 檔有 byte 差異就會重裝，install 補上新 URL 即可。
const CACHE_NAME = "chechecar-v6";
const CACHE_META_DB = "chechecar-cache-meta";
const CACHE_META_STORE = "story-assets";
const MAX_STORY_CACHE_BYTES = 120 * 1024 * 1024;
const MAX_STORY_CACHE_ENTRIES = 96;
const SHELL = [
  "/",
  "/manifest.json",
  "/hero-home-v2.avif",
  "/icon-192.png",
  "/icon-512.png",
];

// 這個 Set 只保護目前 client 明確宣告的播放資源；service worker 重啟後
// 會自然清空，下一次播放頁載入時會重新宣告。
const activeStoryUrls = new Set();
// CACHE_STORY 背景佇列：離開播放頁就作廢，避免進頁 2 秒後仍下載整集。
let storyCacheEpoch = 0;
let storyCacheAllowed = false;

function isStoryPlayClientUrl(url) {
  try {
    return /\/story\/[^/]+\/play\/?$/.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

async function hasStoryPlayClient() {
  const windows = await self.clients.matchAll({ type: "window" });
  return windows.some((client) => isStoryPlayClientUrl(client.url));
}

function normalizeAssetUrl(raw) {
  try {
    return new URL(raw, self.location.origin).toString();
  } catch {
    return null;
  }
}

function openMetaDb() {
  return new Promise((resolve, reject) => {
    if (!self.indexedDB) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = self.indexedDB.open(CACHE_META_DB, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(CACHE_META_STORE, { keyPath: "url" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"));
  });
}

async function putAssetMeta(url, response) {
  try {
    const db = await openMetaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CACHE_META_STORE, "readwrite");
      tx.objectStore(CACHE_META_STORE).put({
        url,
        // Content-Length is not guaranteed for CDN responses. Unknown sizes are
        // still bounded by MAX_STORY_CACHE_ENTRIES.
        size: Number(response.headers.get("content-length")) || 0,
        lastUsed: Date.now(),
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write failed"));
    });
    db.close();
  } catch {
    // IndexedDB is an optimization; network/cache behavior remains available.
  }
}

async function listAssetMeta() {
  try {
    const db = await openMetaDb();
    const records = await new Promise((resolve, reject) => {
      const request = db
        .transaction(CACHE_META_STORE, "readonly")
        .objectStore(CACHE_META_STORE)
        .getAll();
      request.onsuccess = () => resolve(request.result ?? []);
      request.onerror = () => reject(request.error ?? new Error("IndexedDB read failed"));
    });
    db.close();
    return records;
  } catch {
    return [];
  }
}

async function deleteAssetMeta(url) {
  try {
    const db = await openMetaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CACHE_META_STORE, "readwrite");
      tx.objectStore(CACHE_META_STORE).delete(url);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB delete failed"));
    });
    db.close();
  } catch {
    // A stale metadata record is harmless and will be ignored on the next pass.
  }
}

// 官網下架的集數。由 npm run release:revoke／release:approve 改寫這一行，不要手改。
// 名單一變 sw.js 就有 byte 差異，瀏覽器下次檢查到新的 sw.js 時重裝，activate 只刪這幾集的快取，
// 不升 CACHE_NAME。實驗站也用同一支 sw.js：那邊這幾集改成每次從網路播放，不留離線快取。
const REVOKED_STORY_SLUGS = [];

function isRevokedStoryPath(pathname) {
  return REVOKED_STORY_SLUGS.some((slug) => pathname.startsWith(`/stories/${slug}/`));
}

async function dropCachedStoryAsset(cache, request) {
  await cache.delete(request);
  // 大小紀錄也要刪，否則容量一直算到已刪的檔，會提早擠掉其他集數。
  await deleteAssetMeta(request.url);
}

async function trimStoryCache(cache) {
  const records = (await listAssetMeta()).sort((a, b) => a.lastUsed - b.lastUsed);
  let totalBytes = records.reduce((sum, record) => sum + (record.size || 0), 0);
  let totalEntries = records.length;

  for (const record of records) {
    if (
      totalBytes <= MAX_STORY_CACHE_BYTES &&
      totalEntries <= MAX_STORY_CACHE_ENTRIES
    ) {
      break;
    }
    if (activeStoryUrls.has(record.url)) continue;

    await cache.delete(record.url);
    await deleteAssetMeta(record.url);
    totalBytes -= record.size || 0;
    totalEntries -= 1;
  }
}

async function cacheStoryAsset(cache, request, response) {
  // Cache API rejects opaque/partial (206) bodies. Never let that fail playback.
  if (response.status !== 200) return;
  // 下架的集數不再寫回快取（播放頁背景佇列、或 activate 期間才回來的請求）。
  if (isRevokedStoryPath(new URL(request.url).pathname)) return;
  try {
    await cache.put(request, response.clone());
    await putAssetMeta(request.url, response);
    await trimStoryCache(cache);
  } catch {
    // 快取失敗時仍把網路回應交給頁面。
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        await cache.addAll(SHELL);
      } catch {
        // 實驗站固定網址的 / 會 308 到正式網域。Cache API 不收跨網域回應，addAll 會整批失敗，
        // 這支 worker 就裝不起來，回訪者會一直停在舊網址。同網域的 shell 仍寫入。
        for (const url of SHELL) {
          try {
            const response = await fetch(url);
            if (!response.ok || response.redirected) continue;
            if (new URL(response.url).origin !== self.location.origin) continue;
            await cache.put(url, response);
          } catch {
            // 略過單一 shell。
          }
        }
      }
      // 清掉舊 shell JPG；新瀏覽器走 SiteHeader picture 的 AVIF。
      await cache.delete("/hero-home.avif");
      await cache.delete("/hero-home.jpg");
      await cache.delete("/hero-home-mobile.avif");
      await cache.delete(new URL("/hero-home.avif", self.location.origin).href);
      await cache.delete(new URL("/hero-home.jpg", self.location.origin).href);
      await cache.delete(new URL("/hero-home-mobile.avif", self.location.origin).href);
    }),
  );
  self.skipWaiting();
});

async function dropRevokedStoryAssets(cache) {
  if (REVOKED_STORY_SLUGS.length === 0) return;
  try {
    const keys = await cache.keys();
    await Promise.all(
      keys
        .filter((request) => isRevokedStoryPath(new URL(request.url).pathname))
        .map((request) => dropCachedStoryAsset(cache, request)),
    );
  } catch {
    // 這裡漏刪的項目，在 fetch 時碰到也會被刪掉，不會再被拿出來用。
  }
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => caches.open(CACHE_NAME))
      .then((cache) => dropRevokedStoryAssets(cache)),
  );
  self.clients.claim();
});

/** 離線時：先找原本要的，英文頁再退回英文首頁，最後才是中文首頁。 */
async function offlineFallback(request, url) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const english = /^\/en(?:\/|$)/.test(url.pathname) ? await caches.match("/en") : undefined;
  return english ?? caches.match("/");
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  const isStoryAsset =
    url.pathname.startsWith("/stories/") &&
    (url.pathname.endsWith(".jpg") ||
      url.pathname.endsWith(".mp3") ||
      url.pathname.endsWith(".avif") ||
      url.pathname.endsWith(".webp"));

  if (isStoryAsset && isRevokedStoryPath(url.pathname)) {
    // 下架的集數不從快取拿；activate 漏刪的殘留在這裡順手清掉。
    event.waitUntil(
      caches
        .open(CACHE_NAME)
        .then((cache) => dropCachedStoryAsset(cache, request))
        .catch(() => undefined),
    );
    return;
  }

  if (isStoryAsset) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        // 只重用完整 200。若先前誤存 206 Partial，Audio() 會報
        // NotSupportedError / MEDIA_ELEMENT_ERROR: Format error，且看不到網路 206。
        if (cached && cached.status === 200) {
          void putAssetMeta(request.url, cached);
          return cached;
        }
        const response = await fetch(request);
        // 跨網域 308 的最終回應不要寫進這個網域的快取。
        if (response.status === 200 && !response.redirected) {
          await cacheStoryAsset(cache, request, response);
        }
        return response;
      }),
    );
    return;
  }

  const isEnglishHome = request.mode === "navigate" && url.pathname === "/en";
  event.respondWith(
    fetch(request)
      .then((response) => {
        // fetch 預設跟著 308 走，網址列會停在舊網址。改回 308，瀏覽器才會換成正式網域。
        // 正式站的轉址都留在同一個網域，這段不會觸發。
        if (response.redirected) {
          try {
            const finalUrl = new URL(response.url);
            if (finalUrl.origin !== self.location.origin) {
              return Response.redirect(finalUrl.href, 308);
            }
          } catch {
            // 解析失敗就用原本的回應。
          }
        }
        // 英文首頁不放進 SHELL：正式站還沒開放英文版時，它會轉回中文首頁。去過一次才存。
        if (isEnglishHome && response.status === 200 && !response.redirected) {
          const copy = response.clone();
          event.waitUntil(
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put("/en", copy))
              .catch(() => undefined),
          );
        }
        return response;
      })
      .catch(() => offlineFallback(request, url)),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || !Array.isArray(data.urls)) return;

  const urls = data.urls.map(normalizeAssetUrl).filter(Boolean);
  if (data.type === "PLAYBACK_ACTIVE") {
    storyCacheAllowed = true;
    urls.forEach((url) => activeStoryUrls.add(url));
    return;
  }
  if (data.type === "PLAYBACK_INACTIVE") {
    storyCacheAllowed = false;
    storyCacheEpoch += 1;
    urls.forEach((url) => activeStoryUrls.delete(url));
    return;
  }
  if (data.type !== "CACHE_STORY") return;

  const epoch = storyCacheEpoch;
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of urls) {
        if (!storyCacheAllowed || epoch !== storyCacheEpoch) return;
        if (!(await hasStoryPlayClient())) return;
        await new Promise((resolve) => setTimeout(resolve, 250));
        if (!storyCacheAllowed || epoch !== storyCacheEpoch) return;
        if (!(await hasStoryPlayClient())) return;
        try {
          const existing = await cache.match(url);
          if (existing && existing.status === 200) continue;
          const response = await fetch(url);
          if (!storyCacheAllowed || epoch !== storyCacheEpoch) return;
          if (response.status === 200) {
            await cacheStoryAsset(cache, new Request(url), response);
          }
        } catch {
          // 略過單一資源快取失敗
        }
      }
    }),
  );
});
