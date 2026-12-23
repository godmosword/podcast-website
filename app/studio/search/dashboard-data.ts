import { z } from "zod";
import { OFFICIAL_SITE_ORIGIN } from "@/lib/site-edition";

export const prompts = [
  { id: "vehicle", text: "適合 3–6 歲的中文車車 Podcast" },
  { id: "bedtime", text: "睡前中文兒童故事 Podcast" },
  { id: "catalog", text: "車車遊樂園有哪些故事" },
  { id: "latest", text: "車車遊樂園最新一集在講什麼" },
  { id: "safety", text: "適合親子共聽的車車安全故事" },
] as const;

export const engines = ["ChatGPT", "Claude", "Perplexity"] as const;

export const metricFields = [
  { id: "clicks", label: "Google 網頁搜尋點擊" },
  { id: "impressions", label: "Google 網頁搜尋曝光" },
  { id: "indexed", label: "已索引頁數（期末，選填）" },
  { id: "aiImpressions", label: "Google 生成式 AI 曝光（選填）" },
] as const;

export const statusLabels = {
  todo: "待處理",
  planned: "已選定",
  reviewing: "待驗證",
  done: "已完成",
} as const;

export const statusSchema = z.enum(["todo", "planned", "reviewing", "done"]);
const date = z.iso.date();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

export const searchSnapshotSchema = z.object({
  end: date,
  clicks: count,
  impressions: count,
  indexed: count.optional(),
  aiImpressions: count.optional(),
}).refine((value) => value.clicks <= value.impressions, {
  message: "點擊數須小於或等於曝光數。",
});

export const resultLabels = {
  cited: "有引用",
  absent: "未引用",
} as const;

export const accuracyLabels = {
  correct: "頁面與摘要正確",
  wrongPage: "引用頁面不符",
  inaccurate: "摘要有誤",
  unchecked: "尚未核對",
} as const;

const officialUrl = z.url().refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.origin === OFFICIAL_SITE_ORIGIN && !url.username && !url.password;
});

export const runSchema = z.discriminatedUnion("result", [
  z.object({ result: z.literal("absent"), note: z.string().max(400) }),
  z.object({
    result: z.literal("cited"),
    url: officialUrl,
    accuracy: z.enum(["correct", "wrongPage", "inaccurate", "unchecked"]),
    note: z.string().max(400),
  }),
]);

const dashboardSchema = z.object({
  snapshots: z.record(date, searchSnapshotSchema),
  runs: z.record(date, z.record(z.string(), runSchema)),
  statuses: z.record(z.string(), statusSchema),
});

export type SearchSnapshot = z.infer<typeof searchSnapshotSchema>;
export type Run = z.infer<typeof runSchema>;
export type DashboardState = z.infer<typeof dashboardSchema>;
export type TaskStatus = z.infer<typeof statusSchema>;

export const emptyState: DashboardState = { snapshots: {}, runs: {}, statuses: {} };

export function readDashboard(raw: string | null): DashboardState {
  if (!raw) return emptyState;
  const result = dashboardSchema.safeParse(JSON.parse(raw));
  return result.success ? result.data : emptyState;
}

export const numberFormat = new Intl.NumberFormat("zh-TW");
export const signedNumber = new Intl.NumberFormat("zh-TW", { signDisplay: "exceptZero" });
export const percentFormat = new Intl.NumberFormat("zh-TW", {
  style: "percent",
  maximumFractionDigits: 2,
});

export function dateOffset(value: string, days: number): string {
  const utc = new Date(`${value}T00:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function searchPeriod(end: string): string {
  return `${dateOffset(end, -27)} ～ ${end}`;
}

export function snapshotCtr(snapshot?: SearchSnapshot): number | undefined {
  return snapshot?.impressions ? snapshot.clicks / snapshot.impressions : undefined;
}

export function getSearchComparison(snapshots: DashboardState["snapshots"]) {
  const sorted = Object.values(snapshots).sort((a, b) => b.end.localeCompare(a.end));
  const latest = sorted[0];
  const previous = latest && sorted.find((item) => item.end <= dateOffset(latest.end, -28));
  return { sorted, latest, previous };
}

export function runKey(prompt: string, engine: string) {
  return `${prompt}/${engine}`;
}

export const runTotal = prompts.length * engines.length;
export const auditDate = "2026-12-02";

export function summarizeRuns(runs: Record<string, Run>) {
  const results = Object.values(runs);
  return {
    measured: results.length,
    cited: results.filter((run) => run.result === "cited").length,
    inaccurate: results.filter((run) =>
      run.result === "cited" && (run.accuracy === "wrongPage" || run.accuracy === "inaccurate")
    ).length,
  };
}

export type Area = "SEO" | "GEO" | "技術";
export type Task = {
  id: string;
  area: Area;
  title: string;
  summary: string;
  impact: string;
  effort: string;
  score: number;
  evidence: string;
  change: string;
  measure: string;
  href: string;
  linkText: string;
};

export const tasks: readonly Task[] = [
  {
    id: "baseline",
    area: "SEO",
    title: "建立 Google 搜尋基準",
    summary: "先看官方網域的曝光、點擊與索引，再挑頁面。",
    impact: "高",
    effort: "低",
    score: 90,
    evidence: `${auditDate} 的正式站抽查已通過。Google 的索引、曝光和點擊需從 Search Console 取得。`,
    change: "在 Search Console 選官方網域的「網頁」搜尋和一段已完整出數的 28 天，記錄總點擊與曝光。另查看「頁面」以補記期末索引數。",
    measure: "保存第一筆 28 天基準。改動上線後，用同網域、同搜尋類型和同長度的完整期間比較。",
    href: "https://search.google.com/search-console",
    linkText: "開啟 Search Console",
  },
  {
    id: "citations",
    area: "GEO",
    title: "測量固定問題的 AI 引用",
    summary: "在三個平台測五題，確認 AI 引用哪一頁。",
    impact: "高",
    effort: "低",
    score: 80,
    evidence: "專案已定義五個固定問題，涵蓋品牌、最新集、睡前故事、安全與車車 Podcast。引用基準由實測建立。",
    change: "在 ChatGPT、Claude、Perplexity 各開新對話並使用網路搜尋，固定問題與語言。記下是否引用官網、網址和摘要是否準確。",
    measure: "完成同日 15 筆測試。改動後以相同問題與平台重測，逐題比對引用網址及正確性。",
    href: "https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt",
    linkText: "ChatGPT 搜尋說明",
  },
  {
    id: "search-copy",
    area: "SEO",
    title: "挑一個低點擊頁改善標題",
    summary: "用查詢確認家長的搜尋意圖，先試一頁。",
    impact: "中",
    effort: "低",
    score: 65,
    evidence: "「全部故事」與「安全」已有可測試入口。先用 Search Console 找有穩定曝光、點擊率偏低且平均排名接近的頁面。",
    change: "對照主要查詢與現有頁名，挑一頁調整標題和摘要。從家長實際使用的詞出發，例如「中文兒童車車故事」或「交通安全親子故事」。",
    measure: "保存指定頁面及查詢的上線前數字。下一個完整 28 天比較同一頁、同一組查詢的點擊、曝光、CTR 及平均排名。",
    href: "https://carcarplayground.com/stories",
    linkText: "查看全部故事頁",
  },
  {
    id: "citation-copy",
    area: "GEO",
    title: "修正 AI 容易誤引的段落",
    summary: "把出錯的答案對回來源頁，先改最常被誤讀的一段。",
    impact: "中",
    effort: "中",
    score: 45,
    evidence: "專案已有單集摘要與逐字稿。實測若引用錯頁、弄錯集數或把場景字幕當逐字稿，可定位到要修改的來源。",
    change: "優先補清楚已確認錯引的公開頁。把集數、適聽情境或短答案放進可見段落，必要時從故事總覽連向最適合的單集。",
    measure: "以原問題、原平台重測。核對引用是否指向預期頁面，答案是否與公開內容一致。",
    href: "https://developers.google.com/search/docs/fundamentals/ai-optimization-guide",
    linkText: "Google 生成式搜尋指引",
  },
  {
    id: "release-qa",
    area: "技術",
    title: "新集上架後核對公開入口",
    summary: "比對發行清單、sitemap、RSS 和單集 canonical。",
    impact: "高",
    effort: "低",
    score: 25,
    evidence: `${auditDate} 已按官網發行清單抽查 EP 39，sitemap、RSS、單集 canonical 與完整逐字稿均通過。`,
    change: "下一次上架後，以官網版別重跑 GEO 技術抽查。公開內容若與發行清單不符，再查 sitemap、RSS、canonical 或字幕連結。",
    measure: "最新已核准單集在官網可存取，sitemap 與 RSS 均有該集，有完整逐字稿時 VTT、RSS 及結構化資料一致。",
    href: "https://carcarplayground.com/sitemap.xml",
    linkText: "查看正式站 Sitemap",
  },
];

export function rankTasks(
  latest: SearchSnapshot | undefined,
  previous: SearchSnapshot | undefined,
  runs: ReturnType<typeof summarizeRuns>,
  statuses: DashboardState["statuses"],
) {
  const latestCtr = snapshotCtr(latest);
  const previousCtr = snapshotCtr(previous);
  const ctrDown = latestCtr !== undefined && previousCtr !== undefined && latestCtr < previousCtr;

  return tasks.map((task) => {
    let score = task.score;
    let evidence = task.evidence;
    if (task.id === "baseline" && latest) score = 10;
    if (task.id === "citations" && runs.measured === runTotal) score = 10;
    if (task.id === "citation-copy" && runs.inaccurate > 0) {
      score = 100;
      evidence = `最近一輪有 ${runs.inaccurate} 筆錯引或摘要有誤。到 AI 引用測試查看題目、平台與來源頁。`;
    }
    if (task.id === "search-copy" && ctrDown) {
      score = 95;
      evidence = `全站網頁搜尋 CTR 從 ${percentFormat.format(previousCtr)} 降至 ${percentFormat.format(latestCtr)}。先用 Search Console 的頁面與查詢報表確認下降集中在哪裡。`;
    }
    const baselineRecorded = task.id === "baseline" && latest;
    const citationsRecorded = task.id === "citations" && runs.measured === runTotal;
    const status = statuses[task.id] ?? (baselineRecorded || citationsRecorded ? "done" : "todo");
    if (status === "done") score = -1;
    return { ...task, score, evidence, status };
  }).sort((a, b) => b.score - a.score);
}
