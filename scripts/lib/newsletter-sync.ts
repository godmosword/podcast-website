/**
 * Notion「電子報稿件」→ `data/newsletters.ts` 的純函式。
 *
 * 抓 API、讀寫檔在 `scripts/sync-newsletters.ts`。
 * 轉出的 `body` 對齊人工上架的格式：Notion markdown 原稿，`##` 標題、`<br />`、
 * `<b>`、`<callout icon="…" color="…">`、`- `／`1. ` 清單、`[文字](網址)`。
 */
import type { Newsletter } from "../../data/newsletters";

export const DEFAULT_NEWSLETTER_DATABASE_ID = "7b168c70c3ba4717a7aebb3d5bb770eb";
export const DEFAULT_STATUSES: readonly string[] = ["已審", "已發"];
export const PLACEHOLDER_MARK = "【待補";
export const NEWSLETTERS_FILE = "data/newsletters.ts";

// ---------- Notion 型別（只列用到的欄位） ----------

export type NotionRichText = {
  readonly plain_text?: string;
  readonly href?: string | null;
  readonly annotations?: {
    readonly bold?: boolean;
    readonly italic?: boolean;
    readonly strikethrough?: boolean;
    readonly underline?: boolean;
    readonly code?: boolean;
  };
  readonly text?: { readonly content?: string; readonly link?: { readonly url?: string } | null };
};

export type NotionBlock = {
  readonly id: string;
  readonly type: string;
  readonly has_children?: boolean;
  readonly children?: readonly NotionBlock[];
  readonly [key: string]: unknown;
};

export type NotionPage = {
  readonly id: string;
  readonly icon?: { readonly type?: string; readonly emoji?: string } | null;
  readonly properties: Record<string, unknown>;
};

// ---------- 屬性讀取 ----------

function richTextOf(prop: unknown): readonly NotionRichText[] {
  if (!prop || typeof prop !== "object") return [];
  const p = prop as { title?: unknown; rich_text?: unknown };
  const list = Array.isArray(p.title) ? p.title : Array.isArray(p.rich_text) ? p.rich_text : [];
  return list as NotionRichText[];
}

export function plainText(items: readonly NotionRichText[]): string {
  return items.map((item) => item.plain_text ?? item.text?.content ?? "").join("");
}

export function readTextProperty(page: NotionPage, name: string): string {
  return plainText(richTextOf(page.properties[name])).trim();
}

export function readDateProperty(page: NotionPage, name: string): string | null {
  const prop = page.properties[name];
  if (!prop || typeof prop !== "object") return null;
  const start = (prop as { date?: { start?: string | null } | null }).date?.start;
  if (!start) return null;
  return start.slice(0, 10);
}

export function readStatusProperty(page: NotionPage, name = "狀態"): string | null {
  const prop = page.properties[name];
  if (!prop || typeof prop !== "object") return null;
  const p = prop as { select?: { name?: string } | null; status?: { name?: string } | null };
  return p.select?.name ?? p.status?.name ?? null;
}

export function pageEmoji(page: NotionPage): string | null {
  return page.icon?.type === "emoji" && page.icon.emoji ? page.icon.emoji : null;
}

// ---------- rich text → markdown ----------

type Run = { text: string; bold: boolean; href: string | null };

function escapeLinkText(text: string): string {
  return text.replace(/\[/g, "\\[").replace(/\]/g, "\\]");
}

/** 粗體只包住文字本身，前後空白留在 `<b>` 外面。 */
function wrapBold(text: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const lead = match?.[1] ?? "";
  const core = match?.[2] ?? text;
  const trail = match?.[3] ?? "";
  if (core === "") return text;
  return `${lead}<b>${core}</b>${trail}`;
}

export function richTextToMarkdown(items: readonly NotionRichText[]): string {
  const runs: Run[] = [];
  for (const item of items) {
    const text = (item.plain_text ?? item.text?.content ?? "").replace(/\r\n?/g, "\n");
    if (text === "") continue;
    const bold = item.annotations?.bold === true;
    const href = item.href ?? item.text?.link?.url ?? null;
    const prev = runs[runs.length - 1];
    if (prev && prev.bold === bold && prev.href === href) prev.text += text;
    else runs.push({ text, bold, href });
  }
  return runs
    .map((run) => {
      let out = run.href ? `[${escapeLinkText(run.text)}](${run.href})` : run.text;
      if (run.bold) {
        // 連結裡的換行不拆；粗體跨行時逐行包，避免 <b> 跨過 <br />。
        out = run.href
          ? wrapBold(out)
          : out
              .split("\n")
              .map((line) => wrapBold(line))
              .join("\n");
      }
      return out;
    })
    .join("")
    .replace(/\n/g, "<br />");
}

// ---------- blocks → markdown ----------

type Rendered = { kind: "block" | "bullet" | "numbered"; text: string };


function blockData(block: NotionBlock): Record<string, unknown> {
  const data = block[block.type];
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

function blockRichText(block: NotionBlock): readonly NotionRichText[] {
  const rt = blockData(block).rich_text;
  return Array.isArray(rt) ? (rt as NotionRichText[]) : [];
}

function calloutColor(color: unknown): string {
  if (typeof color !== "string" || color === "") return "default";
  return color.replace(/_background$/, "_bg");
}

function calloutIcon(icon: unknown): string {
  if (!icon || typeof icon !== "object") return "";
  const i = icon as { type?: string; emoji?: string };
  return i.type === "emoji" && i.emoji ? i.emoji : "";
}

function indent(text: string): string {
  return text
    .split("\n")
    .map((line) => (line === "" ? line : `  ${line}`))
    .join("\n");
}

export class UnsupportedBlockError extends Error {}

function renderOne(block: NotionBlock, warnings: string[]): Rendered | null {
  const children = block.children ?? [];
  const text = richTextToMarkdown(blockRichText(block));
  switch (block.type) {
    case "paragraph": {
      if (text === "" && children.length === 0) return null;
      const nested = children.length > 0 ? renderBlocks(children, warnings) : "";
      return { kind: "block", text: [text, nested].filter((part) => part !== "").join("\n\n") };
    }
    case "heading_1":
    case "heading_2":
      return { kind: "block", text: `## ${text}` };
    case "heading_3":
      return { kind: "block", text: `### ${text}` };
    case "bulleted_list_item":
    case "numbered_list_item": {
      const nested = children.length > 0 ? indent(renderBlocks(children, warnings)) : "";
      const body = nested ? `${text}\n${nested}` : text;
      return {
        kind: block.type === "bulleted_list_item" ? "bullet" : "numbered",
        text: body,
      };
    }
    case "callout": {
      const data = blockData(block);
      const icon = calloutIcon(data.icon);
      const color = calloutColor(data.color);
      const inner = [text, children.length > 0 ? renderBlocks(children, warnings) : ""]
        .filter((part) => part !== "")
        .join("\n\n");
      return {
        kind: "block",
        text: `<callout icon="${icon}" color="${color}">\n${inner}\n</callout>`,
      };
    }
    case "quote":
      warnings.push(`quote 區塊照原文段落輸出（${block.id}）`);
      return { kind: "block", text };
    case "divider":
      return { kind: "block", text: "---" };
    default:
      throw new UnsupportedBlockError(`不支援的 Notion 區塊型別：${block.type}（${block.id}）`);
  }
}

/** 區塊之間空一行；同一串清單項目之間只換一行。 */
export function renderBlocks(blocks: readonly NotionBlock[], warnings: string[] = []): string {
  const rendered: Rendered[] = [];
  for (const block of blocks) {
    const one = renderOne(block, warnings);
    if (one) rendered.push(one);
  }
  let out = "";
  rendered.forEach((item, index) => {
    let text = item.text;
    if (item.kind === "bullet") text = `- ${text}`;
    if (item.kind === "numbered") {
      let n = 1;
      for (let j = index - 1; j >= 0 && rendered[j]?.kind === "numbered"; j -= 1) n += 1;
      text = `${n}. ${text}`;
    }
    if (index > 0) {
      const prev = rendered[index - 1];
      const sameList =
        (item.kind === "bullet" || item.kind === "numbered") && prev?.kind === item.kind;
      out += sameList ? "\n" : "\n\n";
    }
    out += text;
  });
  return out;
}

const PREVIEW_LINE = /^(?:<b>)?\s*預覽文字[:：]/;

/**
 * 頁面區塊 → `body`。開頭的「預覽文字：」段落是電子報寄信用的預覽，不上站
 * （既有 9 期的 body 都從 `## 本期一句話` 開始）。其餘文字不改。
 */
export function blocksToNewsletterBody(
  blocks: readonly NotionBlock[],
  warnings: string[] = [],
): string {
  let start = 0;
  const first = blocks[0];
  if (first && first.type === "paragraph") {
    const plain = plainText(blockRichText(first)).trim();
    if (PREVIEW_LINE.test(plain)) start = 1;
  }
  const body = renderBlocks(blocks.slice(start), warnings);
  return body === "" ? "" : `${body}\n`;
}

// ---------- 期數挑選 ----------

export type NewsletterCandidate = {
  readonly pageId: string;
  readonly status: string | null;
  readonly slug: string;
  readonly title: string;
  readonly publishedAt: string;
  readonly description: string;
  readonly body: string;
};

export type SkipReason =
  | { kind: "status"; status: string | null }
  | { kind: "existing"; slug: string }
  | { kind: "placeholder"; slug: string }
  | { kind: "missing-date" }
  | { kind: "missing-title" }
  | { kind: "empty-body"; slug: string };

export type SyncOptions = {
  readonly statuses?: readonly string[];
  readonly allowPlaceholders?: boolean;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 比對既有期數用：拿掉開頭 emoji 與空白。 */
export function titleKey(title: string): string {
  return title
    .replace(/^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\s]+/u, "")
    .trim();
}

export function deriveSlug(page: NotionPage): string | null {
  const explicit = readTextProperty(page, "slug");
  if (explicit !== "") return explicit;
  return readDateProperty(page, "發送日");
}

export function candidateFromPage(
  page: NotionPage,
  blocks: readonly NotionBlock[],
  warnings: string[] = [],
): NewsletterCandidate | { error: SkipReason } {
  const slug = deriveSlug(page);
  const topic = readTextProperty(page, "主題");
  if (!slug || (!DATE_RE.test(slug) && !SLUG_RE.test(slug))) return { error: { kind: "missing-date" } };
  if (topic === "") return { error: { kind: "missing-title" } };
  const emoji = pageEmoji(page);
  const title = emoji && !topic.startsWith(emoji) ? `${emoji} ${topic}` : topic;
  const publishedAt = readDateProperty(page, "期別日期") ?? readDateProperty(page, "發送日") ?? slug;
  return {
    pageId: page.id,
    status: readStatusProperty(page),
    slug,
    title,
    publishedAt,
    description: readTextProperty(page, "主旨"),
    body: blocksToNewsletterBody(blocks, warnings),
  };
}

export function hasPlaceholder(candidate: Pick<NewsletterCandidate, "title" | "description" | "body">): boolean {
  return [candidate.title, candidate.description, candidate.body].some((text) =>
    text.includes(PLACEHOLDER_MARK),
  );
}

export type SyncPlan = {
  readonly added: NewsletterCandidate[];
  readonly skipped: { label: string; reason: SkipReason }[];
  readonly warnings: string[];
};

/**
 * 決定要新增哪些期。既有條目一律保留、不覆寫：
 * slug 相同，或標題（去掉開頭 emoji）相同，都視為已收錄。
 * 後者是因為 2026-10-28 那期在 Notion 的發送日是 2026-10-27。
 */
export function planNewsletterSync(
  candidates: readonly (NewsletterCandidate | { error: SkipReason; pageId: string })[],
  existing: readonly Newsletter[],
  options: SyncOptions = {},
): SyncPlan {
  const statuses = options.statuses ?? DEFAULT_STATUSES;
  const existingSlugs = new Set(existing.map((issue) => issue.slug));
  const existingTitles = new Set(existing.map((issue) => titleKey(issue.title)));
  const added: NewsletterCandidate[] = [];
  const skipped: SyncPlan["skipped"] = [];
  const warnings: string[] = [];
  const seen = new Map<string, string>();

  for (const candidate of candidates) {
    if ("error" in candidate) {
      skipped.push({ label: candidate.pageId, reason: candidate.error });
      warnings.push(`略過 ${candidate.pageId}：缺少可用的 slug／發送日或主題`);
      continue;
    }
    const label = `${candidate.slug} ${candidate.title}`;
    if (!candidate.status || !statuses.includes(candidate.status)) {
      skipped.push({ label, reason: { kind: "status", status: candidate.status } });
      continue;
    }
    if (existingSlugs.has(candidate.slug) || existingTitles.has(titleKey(candidate.title))) {
      skipped.push({ label, reason: { kind: "existing", slug: candidate.slug } });
      continue;
    }
    if (hasPlaceholder(candidate) && !options.allowPlaceholders) {
      skipped.push({ label, reason: { kind: "placeholder", slug: candidate.slug } });
      warnings.push(
        `略過 ${label}：含「${PLACEHOLDER_MARK}」佔位字。補齊後再同步，或用 --allow-placeholders。`,
      );
      continue;
    }
    if (candidate.body.trim() === "") {
      skipped.push({ label, reason: { kind: "empty-body", slug: candidate.slug } });
      warnings.push(`略過 ${label}：內文是空的`);
      continue;
    }
    const dup = seen.get(candidate.slug);
    if (dup) {
      throw new Error(`slug 重複：${candidate.slug}（${dup} 與 ${candidate.title}）`);
    }
    seen.set(candidate.slug, candidate.title);
    if (hasPlaceholder(candidate)) {
      warnings.push(`${label} 含「${PLACEHOLDER_MARK}」佔位字，已依 --allow-placeholders 收錄`);
    }
    added.push(candidate);
  }
  return { added, skipped, warnings };
}

// ---------- 寫回 data/newsletters.ts ----------

export function serializeNewsletter(issue: Newsletter): string {
  return [
    "  {",
    `    slug: ${JSON.stringify(issue.slug)},`,
    `    title: ${JSON.stringify(issue.title)},`,
    `    publishedAt: ${JSON.stringify(issue.publishedAt)},`,
    "    description:",
    `      ${JSON.stringify(issue.description)},`,
    `    body: ${JSON.stringify(issue.body)},`,
    "  },",
  ].join("\n");
}

type EntrySlice = {
  readonly text: string;
  readonly slug: string;
  readonly publishedAt: string;
};

const ARRAY_START = "export const NEWSLETTERS: readonly Newsletter[] = [";

/** 依大括號深度切出陣列裡每一筆原文，字串內的括號不算。 */
function splitEntries(source: string): { head: string; entries: EntrySlice[]; tail: string } {
  const start = source.indexOf(ARRAY_START);
  if (start < 0) throw new Error(`找不到 ${ARRAY_START}`);
  const open = start + ARRAY_START.length;
  const close = source.indexOf("\n];", open);
  if (close < 0) throw new Error("找不到 NEWSLETTERS 結尾");
  const inner = source.slice(open, close);
  const entries: EntrySlice[] = [];
  let depth = 0;
  let entryStart = -1;
  let quote: string | null = null;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "{") {
      if (depth === 0) entryStart = i;
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0 && entryStart >= 0) {
        const text = inner.slice(entryStart, i + 1);
        const slug = /\bslug:\s*"([^"]*)"/.exec(text)?.[1];
        const publishedAt = /\bpublishedAt:\s*"([^"]*)"/.exec(text)?.[1];
        if (slug == null || publishedAt == null) throw new Error("NEWSLETTERS 條目缺少 slug 或 publishedAt");
        entries.push({ text, slug, publishedAt });
        entryStart = -1;
      }
    }
  }
  if (depth !== 0 || quote) throw new Error("NEWSLETTERS 陣列格式無法解析");
  return { head: source.slice(0, open), entries, tail: source.slice(close) };
}

/**
 * 把新期併入原始碼。既有條目原文不動；全部依 publishedAt、slug 由舊到新排。
 * 沒有新期時原樣返回。
 */
export function mergeNewslettersSource(source: string, added: readonly Newsletter[]): string {
  if (added.length === 0) return source;
  const { head, entries, tail } = splitEntries(source);
  const all = [
    ...entries.map((entry, index) => ({ ...entry, index })),
    ...added.map((issue, offset) => ({
      text: serializeNewsletter(issue).trim(),
      slug: issue.slug,
      publishedAt: issue.publishedAt,
      index: entries.length + offset,
    })),
  ];
  all.sort(
    (a, b) =>
      a.publishedAt.localeCompare(b.publishedAt) ||
      a.slug.localeCompare(b.slug) ||
      a.index - b.index,
  );
  const body = all
    .map((entry) => `\n  ${entry.text.replace(/,$/, "")},`)
    .join("");
  return `${head}${body}${tail}`;
}

export function parseNewslettersSource(source: string): { slug: string; publishedAt: string }[] {
  return splitEntries(source).entries.map(({ slug, publishedAt }) => ({ slug, publishedAt }));
}
