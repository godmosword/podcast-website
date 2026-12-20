#!/usr/bin/env npx tsx
/**
 * 從 Notion「電子報稿件」同步已審／已發的電子報到 `data/newsletters.ts`。
 *
 * - 只新增，既有期數原文不動；合併後依 publishedAt 由舊到新排。
 * - slug：有 `slug` 屬性就用它，否則用 `發送日`。publishedAt 用 `期別日期`。
 * - 含「【待補」佔位字的期數預設略過並警告。
 * - 不碰 `data/official-release.json`；正式站仍由發行清單核准。
 *
 * 需要：NOTION_TOKEN（只讀 integration，且已分享「電子報稿件」資料庫）。
 * 可選：NOTION_NEWSLETTER_DATABASE_ID（預設 7b168c70c3ba4717a7aebb3d5bb770eb）。
 *
 * 用法：
 *   npm run sync:newsletters -- --dry-run
 *   npm run sync:newsletters
 *   npm run sync:newsletters -- --allow-placeholders
 *   npm run sync:newsletters -- --statuses 已審,已發 --report /tmp/newsletter-sync-report.json
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NEWSLETTERS } from "../data/newsletters";
import {
  DEFAULT_NEWSLETTER_DATABASE_ID,
  DEFAULT_STATUSES,
  candidateFromPage,
  mergeNewslettersSource,
  planNewsletterSync,
  deriveSlug,
  readStatusProperty,
  readTextProperty,
  titleKey,
  type NewsletterCandidate,
  type NotionBlock,
  type NotionPage,
  type SkipReason,
} from "./lib/newsletter-sync";

const NOTION_VERSION = "2022-06-28";
const NOTION_API = "https://api.notion.com/v1";
const MAX_DEPTH = 4;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEWSLETTERS_PATH = path.join(ROOT, "data", "newsletters.ts");

type Args = {
  dryRun: boolean;
  allowPlaceholders: boolean;
  statuses: string[];
  reportPath?: string;
};

function parseArgs(argv: readonly string[]): Args {
  const args: Args = {
    dryRun: false,
    allowPlaceholders: false,
    statuses: [...DEFAULT_STATUSES],
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--allow-placeholders") args.allowPlaceholders = true;
    else if (arg === "--statuses") {
      const value = argv[i + 1];
      if (!value) throw new Error("--statuses 需要值，例如 已審,已發");
      args.statuses = value.split(",").map((s) => s.trim()).filter(Boolean);
      i += 1;
    } else if (arg === "--report") {
      const value = argv[i + 1];
      if (!value) throw new Error("--report 需要檔案路徑");
      args.reportPath = value;
      i += 1;
    } else {
      throw new Error(`不認得的參數：${arg}`);
    }
  }
  return args;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function notionFetch(token: string, pathname: string, init: RequestInit = {}): Promise<unknown> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(`${NOTION_API}${pathname}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
    });
    if (response.status === 429 || response.status >= 500) {
      const retryAfter = Number(response.headers.get("retry-after"));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1000 * (attempt + 1));
      continue;
    }
    if (!response.ok) {
      const detail = await response.text();
      if (response.status === 401) {
        throw new Error("Notion 回 401：NOTION_TOKEN 無效或已撤銷。");
      }
      if (response.status === 404) {
        throw new Error(
          `Notion 回 404：找不到資料庫或沒有權限。請確認 integration 已在「電子報稿件」資料庫的 Connections 裡加入。${pathname}`,
        );
      }
      throw new Error(`Notion HTTP ${response.status}：${pathname} ${detail.slice(0, 300)}`);
    }
    return response.json() as Promise<unknown>;
  }
  throw new Error(`Notion 重試多次仍失敗：${pathname}`);
}

type ListResponse = { results?: unknown[]; has_more?: boolean; next_cursor?: string | null };

async function queryDatabase(token: string, databaseId: string): Promise<NotionPage[]> {
  const pages: NotionPage[] = [];
  let cursor: string | null = null;
  do {
    const payload = (await notionFetch(token, `/databases/${databaseId}/query`, {
      method: "POST",
      body: JSON.stringify({ page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }),
    })) as ListResponse;
    for (const row of payload.results ?? []) pages.push(row as NotionPage);
    cursor = payload.has_more ? (payload.next_cursor ?? null) : null;
  } while (cursor);
  return pages;
}

async function listChildren(token: string, blockId: string, depth: number): Promise<NotionBlock[]> {
  if (depth > MAX_DEPTH) throw new Error(`Notion 區塊巢狀超過 ${MAX_DEPTH} 層：${blockId}`);
  const blocks: NotionBlock[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ page_size: "100", ...(cursor ? { start_cursor: cursor } : {}) });
    const payload = (await notionFetch(token, `/blocks/${blockId}/children?${query}`)) as ListResponse;
    for (const row of payload.results ?? []) blocks.push(row as NotionBlock);
    cursor = payload.has_more ? (payload.next_cursor ?? null) : null;
  } while (cursor);
  const withChildren: NotionBlock[] = [];
  for (const block of blocks) {
    if (block.has_children) {
      withChildren.push({ ...block, children: await listChildren(token, block.id, depth + 1) });
    } else {
      withChildren.push(block);
    }
  }
  return withChildren;
}

function reasonText(reason: SkipReason): string {
  switch (reason.kind) {
    case "status":
      return `狀態 ${reason.status ?? "（空）"}`;
    case "existing":
      return "已收錄";
    case "placeholder":
      return "含佔位字";
    case "missing-date":
      return "缺少發送日";
    case "missing-title":
      return "缺少主題";
    case "empty-body":
      return "內文空白";
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const token = process.env.NOTION_TOKEN?.trim();
  if (!token) {
    throw new Error(
      [
        "缺少 NOTION_TOKEN，無法讀取 Notion「電子報稿件」。",
        "設定方式：到 https://www.notion.so/profile/integrations 建立只讀 integration，",
        "在「電子報稿件」資料庫右上 ⋯ → Connections 加入該 integration，",
        "再把 token 存成 GitHub repo secret NOTION_TOKEN（Settings → Secrets and variables → Actions）。",
      ].join("\n"),
    );
  }
  const databaseId =
    process.env.NOTION_NEWSLETTER_DATABASE_ID?.trim() || DEFAULT_NEWSLETTER_DATABASE_ID;

  const pages = await queryDatabase(token, databaseId);
  const inputs: (NewsletterCandidate | { error: SkipReason; pageId: string })[] = [];
  const convertWarnings: string[] = [];
  const existingSlugs = new Set(NEWSLETTERS.map((issue) => issue.slug));
  const existingTitles = new Set(NEWSLETTERS.map((issue) => titleKey(issue.title)));
  for (const page of pages) {
    const status = readStatusProperty(page);
    if (!status || !args.statuses.includes(status)) {
      // 不在收錄狀態的頁面不抓內文，省 API 呼叫。
      inputs.push({
        pageId: page.id,
        status,
        slug: page.id,
        title: "",
        publishedAt: "",
        description: "",
        body: "",
      });
      continue;
    }
    const slug = deriveSlug(page);
    const topic = readTextProperty(page, "主題");
    if ((slug && existingSlugs.has(slug)) || (topic && existingTitles.has(titleKey(topic)))) {
      inputs.push({
        pageId: page.id,
        status,
        slug: slug ?? page.id,
        title: topic,
        publishedAt: "",
        description: "",
        body: "",
      });
      continue;
    }
    const blocks = await listChildren(token, page.id, 0);
    const candidate = candidateFromPage(page, blocks, convertWarnings);
    inputs.push("error" in candidate ? { ...candidate, pageId: page.id } : candidate);
  }

  const plan = planNewsletterSync(inputs, NEWSLETTERS, {
    statuses: args.statuses,
    allowPlaceholders: args.allowPlaceholders,
  });

  const before = await readFile(NEWSLETTERS_PATH, "utf8");
  const after = mergeNewslettersSource(before, plan.added);
  const changed = after !== before;
  if (changed && !args.dryRun) await writeFile(NEWSLETTERS_PATH, after);

  const report = {
    dryRun: args.dryRun,
    statuses: args.statuses,
    allowPlaceholders: args.allowPlaceholders,
    listed: pages.length,
    changed: changed && !args.dryRun,
    added: plan.added.map((c) => ({ slug: c.slug, publishedAt: c.publishedAt, title: c.title })),
    skipped: plan.skipped.map((s) => ({ label: s.label, reason: reasonText(s.reason) })),
    warnings: [...convertWarnings, ...plan.warnings],
  };

  const mode = args.dryRun ? "dry-run，尚未寫入" : changed ? "已寫入" : "沒有變更";
  if (plan.added.length === 0) console.log(`沒有新的電子報（${mode}）。Notion 共 ${pages.length} 篇。`);
  else {
    console.log(`${mode} ${plan.added.length} 期：`);
    for (const c of plan.added) console.log(`- ${c.slug}（期別 ${c.publishedAt}）${c.title}`);
  }
  for (const s of report.skipped.filter((s) => s.reason !== "已收錄" && !s.reason.startsWith("狀態"))) {
    console.log(`  略過 ${s.label}：${s.reason}`);
  }
  for (const w of report.warnings) console.warn(`⚠ ${w}`);

  if (args.reportPath) {
    await mkdir(path.dirname(args.reportPath), { recursive: true });
    await writeFile(args.reportPath, `${JSON.stringify(report, null, 2)}\n`);
  }
  if (process.env.GITHUB_OUTPUT) {
    await writeFile(process.env.GITHUB_OUTPUT, `changed=${report.changed}\nadded=${plan.added.length}\n`, {
      flag: "a",
    });
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
