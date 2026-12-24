/**
 * IndexNow 提交（best-effort）：只通知官網網域。
 * Apple sync 不再呼叫這支，避免把實驗站網址送去收錄。
 *
 * 設計契約（勿破壞）：
 * - fail-soft **唯一**由本 script 保證：任何錯誤（無 key、API 失敗、逾時）
 *   一律 catch、寫 Job Summary 警示後 exit 0——workflow 端**不得**用
 *   continue-on-error 頂替（見 scripts/lib/sync-workflow-contract.test.ts）。
 * - live-domain workflow 等正式網域換上該次 build 才跑，所以不再為了等部署而 sleep。
 *   不保證索引（Google 不支援 IndexNow）；限制詳見 docs/GEO.md。
 *
 * 用法：
 *   npx tsx scripts/submit-indexnow.ts                  自動：push 前後 sitemap 差異＋發行清單變動的集數
 *   npx tsx scripts/submit-indexnow.ts --dry-run        只印 payload，不發送
 *   npx tsx scripts/submit-indexnow.ts --urls=<a,b>     只送指定網址（也可用環境變數 INDEXNOW_URLS）
 *   npx tsx scripts/submit-indexnow.ts --since-days=7   送 sitemap 中最近 7 天 lastmod 有更新的網址
 *   npx tsx scripts/submit-indexnow.ts --all            送 sitemap 全部網址（首次補送或大量改版時手動用）
 *   環境變數 INDEXNOW_BASE_WORKTREE：push 前版本的 checkout 目錄（CI 自動模式用來產生舊 sitemap）
 */
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { getStories, isRetiredTopicTag } from "../data/content";
import { OFFICIAL_SITE_ORIGIN } from "../lib/site-edition";
import { getSiteUrl } from "../lib/site-url";
import { storySlugChanges, storySlugsFromChangedPaths } from "./lib/live-build";
import {
  diffSitemaps,
  filterOfficialUrls,
  parseCliOptions,
  parseSitemap,
  recentByLastmod,
  type SitemapEntry,
} from "./lib/indexnow-sitemap";
import type { SyncRunReport } from "./lib/sync-report";

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
/** IndexNow 單次提交上限（本站遠低於此，chunk 防未來）。 */
const MAX_URLS_PER_BATCH = 10_000;
const FETCH_TIMEOUT_MS = 30_000;

type IndexNowPayload = {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};

/** 同時寫 stdout 與 GitHub Job Summary（若在 Actions 環境）。 */
function report(line: string): void {
  console.log(line);
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    try {
      appendFileSync(summaryPath, `${line}\n`, "utf8");
    } catch {
      // Job Summary 寫入失敗不影響流程
    }
  }
}

function readSyncReport(): SyncRunReport | null {
  const reportPath = process.env.SYNC_REPORT_PATH;
  if (!reportPath || !existsSync(reportPath)) return null;
  try {
    return JSON.parse(readFileSync(reportPath, "utf8")) as SyncRunReport;
  } catch {
    return null;
  }
}

/** 本輪 sync 變更的故事 slug（新集 + metadata／標籤／車種回填）。 */
function changedSlugs(syncReport: SyncRunReport | null): string[] {
  if (!syncReport) return [];
  return [
    ...new Set([
      ...syncReport.newEpisodes.map((episode) => episode.slug),
      ...syncReport.metadataUpdated,
      ...syncReport.tagBackfill,
      ...syncReport.vehicleBackfill,
    ]),
  ];
}

function git(args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function releasedStoriesAt(ref: string): string[] {
  const body = JSON.parse(git(["show", `${ref}:data/official-release.json`])) as {
    stories?: unknown;
  };
  return Array.isArray(body.stories)
    ? body.stories.filter((slug): slug is string => typeof slug === "string")
    : [];
}

/**
 * push 範圍內有變的集數。讀不到（新分支、舊 commit 沒有發行清單、淺 clone）
 * 就略過此來源，不讓整次提交失敗。
 */
function pushRangeSlugs(): string[] {
  const before = process.env.INDEXNOW_BEFORE?.trim();
  const after = process.env.INDEXNOW_AFTER?.trim();
  if (!before || !after || /^0+$/.test(before)) return [];
  try {
    if (process.env.INDEXNOW_EDITION?.trim() === "official") {
      return storySlugChanges(releasedStoriesAt(before), releasedStoriesAt(after));
    }
    const paths = git(["diff", "--name-only", before, after, "--", "public/stories"]);
    return storySlugsFromChangedPaths(paths.split("\n"));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    warn(`IndexNow: 讀不到 push 範圍的集數變更（${message.split("\n")[0]}）`);
    return [];
  }
}

/**
 * 組提交 URL 清單：變更故事 canonical + 受影響聚合頁（topic／vehicles）
 * + /stories + 首頁 + sitemap.xml。
 */
function buildUrlList(slugs: string[], siteUrl: string): string[] {
  const urls = new Set<string>([
    siteUrl,
    `${siteUrl}/stories`,
    `${siteUrl}/sitemap.xml`,
  ]);
  const stories = getStories();
  for (const slug of slugs) {
    urls.add(`${siteUrl}/story/${slug}`);
    const story = stories.find((s) => s.slug === slug);
    if (!story) continue;
    if (story.vehicle) {
      urls.add(`${siteUrl}/vehicles/${encodeURIComponent(story.vehicle)}`);
    }
    for (const tag of story.tags ?? []) {
      if (isRetiredTopicTag(tag)) continue;
      urls.add(`${siteUrl}/topic/${encodeURIComponent(tag)}`);
    }
  }
  return [...urls];
}

function chunk<T>(items: T[], size: number): T[][] {
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}

const LIVE_SITEMAP_URL = OFFICIAL_SITE_ORIGIN + "/sitemap.xml";
/** 自動模式單次上限；超過代表大量改版，只送前段並提醒改用手動 --all 分批確認。 */
const AUTO_MAX_URLS = 500;
/** 429 時等待後重試一次。IndexNow FAQ 建議至少等 10 分鐘。 */
const RATE_LIMIT_RETRY_MS = 10 * 60 * 1000;
async function fetchText(url: string): Promise<{ status: number; body: string }> {
  const response = await fetch(url, {
    redirect: "error",
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  return { status: response.status, body: await response.text() };
}
/** 正式站目前的 sitemap。 */
async function liveSitemap(): Promise<SitemapEntry[]> {
  const { status, body } = await fetchText(LIVE_SITEMAP_URL);
  if (status !== 200) throw new Error("讀取正式站 sitemap 失敗：HTTP " + status);
  return checkedSitemap(body);
}

function checkedSitemap(body: string): SitemapEntry[] {
  const entries = parseSitemap(body);
  if (!entries.length || !body.includes("</urlset>") ||
      entries.length !== (body.match(/<url>/g) ?? []).length ||
      filterOfficialUrls(entries.map((entry) => entry.loc)).rejected.length) {
    throw new Error("sitemap 為空、不完整或含非公開官網網址");
  }
  return entries;
}
/**
 * push 前版本的 sitemap：在 INDEXNOW_BASE_WORKTREE 以 official 版別 build，
 * 再用 next start 起本機伺服器讀 /sitemap.xml。讀不到就回 null，呼叫端退回舊的集數邏輯。
 */
async function baseSitemap(): Promise<SitemapEntry[] | null> {
  const worktree = process.env.INDEXNOW_BASE_WORKTREE?.trim();
  if (!worktree || !existsSync(worktree)) return null;
  const port = 3100 + Math.floor(Math.random() * 500);
  const env = {
    ...process.env,
    SITE_EDITION: "official",
    NEXT_PUBLIC_SITE_URL: OFFICIAL_SITE_ORIGIN,
    INDEXNOW_KEY: "",
    HUSKY: "0",
  };
  try {
    execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: worktree, env, stdio: "inherit" });
    execFileSync("npm", ["run", "build"], { cwd: worktree, env, stdio: "inherit" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    warn("IndexNow: push 前版本 build 失敗，改用集數變更判斷（" + message.split("\n")[0] + "）");
    return null;
  }
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: worktree,
    env,
    stdio: "ignore",
  });
  let failed = false;
  server.once("error", () => { failed = true; });
  try {
    const deadline = Date.now() + 60_000;
    while (!failed && server.exitCode === null && Date.now() < deadline) {
      try {
        const { status, body } = await fetchText("http://127.0.0.1:" + port + "/sitemap.xml");
        if (status === 200) return checkedSitemap(body);
      } catch {
        // 伺服器還沒起來
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    warn("IndexNow: push 前版本的本機 sitemap 起不來，改用集數變更判斷");
    return null;
  } finally {
    server.kill("SIGTERM");
  }
}
/** 同時寫 stdout、Job Summary，並在 Actions 介面產生 warning 標記。 */
function warn(line: string): void {
  report("⚠ " + line);
  if (process.env.GITHUB_ACTIONS === "true") console.log("::warning::" + line);
}
/** 送出前確認線上金鑰檔可讀且內容等於 key；不符就不送，避免拿到 403 還以為成功。 */
async function verifyLiveKeyFile(key: string): Promise<boolean> {
  try {
    const { status, body } = await fetchText(OFFICIAL_SITE_ORIGIN + "/" + key + ".txt");
    if (status !== 200) {
      warn("IndexNow 金鑰檔無法讀取（HTTP " + status + "），略過提交。請確認官網 Vercel 的 INDEXNOW_KEY。");
      return false;
    }
    if (body.trim() !== key) {
      warn("IndexNow 金鑰檔內容與 INDEXNOW_KEY 不一致，略過提交。請確認 GitHub Secret 與官網 Vercel 環境變數同值。");
      return false;
    }
    return true;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    warn("IndexNow 金鑰檔檢查失敗：" + message + "，略過提交。");
    return false;
  }
}
const STATUS_HINT: Record<number, string> = {
  400: "格式錯誤",
  403: "key 無效（找不到金鑰檔，或檔案內容不是這個 key）",
  422: "網址不屬於該 host，或 key 格式不符",
  429: "請求過多（可能被視為濫用）",
};

async function postOnce(payload: IndexNowPayload): Promise<number> {
  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  return response.status;
}
async function submitBatch(payload: IndexNowPayload): Promise<void> {
  let status = await postOnce(payload);
  if (status === 429) {
    warn("IndexNow 回 HTTP 429（請求過多），10 分鐘後重試一次");
    await new Promise((r) => setTimeout(r, RATE_LIMIT_RETRY_MS));
    status = await postOnce(payload);
  }
  if (status === 200 || status === 202) {
    report("IndexNow: 已提交 " + payload.urlList.length + " 個 URL（HTTP " + status + "）");
    return;
  }
  warn(
    "IndexNow 提交失敗：HTTP " + status + "（" + (STATUS_HINT[status] ?? "未預期狀態") + "），不影響部署",
  );
}

async function main(): Promise<void> {
  const options = parseCliOptions(process.argv.slice(2), process.env);
  const dryRun = options.dryRun;
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key && !dryRun) {
    warn("IndexNow: skipped: no INDEXNOW_KEY");
    return;
  }
  if (!dryRun && key && !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    warn("IndexNow: INDEXNOW_KEY 格式錯誤，略過提交");
    return;
  }
  const siteUrl = getSiteUrl();
  if (siteUrl.includes("localhost") && !dryRun) {
    report("IndexNow: skipped（site URL 為 localhost，非正式環境）");
    return;
  }
  if (!dryRun && new URL(siteUrl).origin !== OFFICIAL_SITE_ORIGIN) {
    report("IndexNow: skipped（只提交 " + OFFICIAL_SITE_ORIGIN + "，實際為 " + siteUrl + "）");
    return;
  }
  let candidates: string[] = [];
  if (options.mode === "urls") {
    candidates = [...options.urls];
    report("IndexNow: 模式＝指定網址");
  } else if (options.mode === "all") {
    candidates = (await liveSitemap()).map((e) => e.loc);
    report("IndexNow: 模式＝全站 sitemap");
  } else if (options.mode === "since") {
    candidates = recentByLastmod(await liveSitemap(), options.sinceDays ?? 7);
    report("IndexNow: 模式＝最近 " + options.sinceDays + " 天 lastmod 更新");
  } else {
    const slugs = [...new Set([...changedSlugs(readSyncReport()), ...pushRangeSlugs()])];
    let diff: string[] | undefined;
    try {
      const before = await baseSitemap();
      if (before) diff = diffSitemaps(before, await liveSitemap());
    } catch (error) {
      warn("IndexNow: sitemap 比對失敗，改用集數變更判斷（" + String(error) + "）");
    }
    if (diff) {
      const storyUrls = slugs.map((slug) => OFFICIAL_SITE_ORIGIN + "/story/" + slug);
      candidates = [...diff, ...storyUrls];
      report("IndexNow: 模式＝自動（sitemap 差異＋發行清單變動集數 " + slugs.length + " 集）");
    } else {
      // 退回舊行為：變更故事與其聚合頁＋基本集
      candidates = buildUrlList(slugs, OFFICIAL_SITE_ORIGIN);
      report("IndexNow: 模式＝自動（無法比對 sitemap，沿用集數變更判斷）");
    }
  }
  const { accepted, rejected } = filterOfficialUrls(candidates);
  for (const r of rejected) report("IndexNow: 排除 " + r.url + "（" + r.reason + "）");
  let urlList = accepted;
  if (options.mode === "auto" && urlList.length > AUTO_MAX_URLS) {
    warn(
      "IndexNow: 自動模式偵測到 " + urlList.length + " 個變動網址，超過上限 " + AUTO_MAX_URLS +
        "，只送前 " + AUTO_MAX_URLS + " 個",
    );
    urlList = urlList.slice(0, AUTO_MAX_URLS);
  }
  if (urlList.length === 0) {
    report("IndexNow: 沒有需要提交的網址");
    return;
  }
  const effectiveKey = dryRun ? "dry-run-key" : key!;
  const host = new URL(OFFICIAL_SITE_ORIGIN).host;
  const keyLocation = OFFICIAL_SITE_ORIGIN + "/" + effectiveKey + ".txt";
  if (!dryRun && !(await verifyLiveKeyFile(effectiveKey))) return;
  for (const batch of chunk(urlList, MAX_URLS_PER_BATCH)) {
    const payload: IndexNowPayload = { host, key: effectiveKey, keyLocation, urlList: batch };
    if (dryRun) {
      console.log("IndexNow dry-run payload（" + batch.length + " 個 URL）:");
      report("~~~json\n" + JSON.stringify(payload, null, 2) + "\n~~~");
      continue;
    }
    await submitBatch(payload);
  }
}

// fail-soft 唯一出口：任何錯誤都不得讓 sync workflow 變紅。
main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    warn(`IndexNow 提交失敗：${message}（不影響部署）`);
  })
  .finally(() => {
    process.exitCode = 0;
  });
