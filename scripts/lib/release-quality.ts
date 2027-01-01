/**
 * 官網發行清單的內容檢查：release:approve、release:revoke 與守門測試共用。
 *
 * 不用 getStories()：lib/official-release.ts 在模組載入時就讀進清單，approve 程序裡
 * 濾出來的是「舊清單」，新核准的集會漏檢。這裡一律用目錄＋呼叫端給的 slug 清單。
 */
import type { Story } from "../../data/content";
import type { QualityCheck } from "../../lib/official-release";
import {
  verifyStoryWorkflow,
  type WorkflowIssue,
  type WorkflowProbes,
} from "./episode-workflow";
import { classifyReleaseIssues } from "./release-content";

/** 和清單紀錄對得起來的重跑命令：只看官網清單裡的集。 */
export const RELEASE_QUALITY_COMMAND = "SITE_EDITION=official npm run verify:release-content";

export type ReleaseProblem = { slug: string; code: string; message: string };

export type ReleaseQualityResult = {
  /** 清單裡的集數（含目錄找不到的）。 */
  storyCount: number;
  /** 這次要核准的集；守門測試與下架時是 null。 */
  targetSlug: string | null;
  targetIssues: ReleaseProblem[];
  otherIssues: ReleaseProblem[];
  acceptedWarningCount: number;
};

export type ReleaseQualityInput = {
  catalog: readonly Story[];
  slugs: readonly string[];
  targetSlug?: string | null;
  probes?: WorkflowProbes;
};

export type ReleaseQualityOutcome =
  | { ok: true; result: ReleaseQualityResult }
  /** reason：給終端機看的一行（路徑已清洗）；kind：寫進清單的錯誤種類（EACCES、SyntaxError…），不帶原文。 */
  | { ok: false; reason: string; kind: string };

function episodeNumber(slug: string): number {
  const match = /^ep-(\d+)$/.exec(slug);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}

function byEpisode(left: string, right: string): number {
  return episodeNumber(left) - episodeNumber(right) || left.localeCompare(right);
}

function toProblem(issue: WorkflowIssue): ReleaseProblem {
  return { slug: issue.slug, code: issue.code, message: issue.message };
}

export function checkReleaseQuality(input: ReleaseQualityInput): ReleaseQualityResult {
  const targetSlug = input.targetSlug ?? null;
  const bySlug = new Map(input.catalog.map((story) => [story.slug, story]));
  const stories: Story[] = [];
  const missing: ReleaseProblem[] = [];
  for (const slug of input.slugs) {
    const story = bySlug.get(slug);
    if (story) stories.push(story);
    else missing.push({ slug, code: "not-in-catalog", message: "清單裡有這集，但故事目錄找不到" });
  }

  const issues = stories.flatMap((story) =>
    input.probes ? verifyStoryWorkflow(story, input.probes) : verifyStoryWorkflow(story),
  );
  const report = classifyReleaseIssues(stories, issues);
  const blockers = [...missing, ...report.blockers.map(toProblem)];

  return {
    storyCount: input.slugs.length,
    targetSlug,
    targetIssues: blockers.filter((issue) => issue.slug === targetSlug),
    otherIssues: blockers
      .filter((issue) => issue.slug !== targetSlug)
      .sort((left, right) => byEpisode(left.slug, right.slug)),
    acceptedWarningCount: report.acceptedWarnings.length,
  };
}

/**
 * 錯誤的兩種說法。終端機那行：第一行訊息，repo 路徑換成相對路徑、家目錄換成 ~。
 * 會提交的清單只寫種類（錯誤碼或錯誤名稱）：錯誤原文可能夾著檔案內容或本機路徑。
 */
export function describeCheckError(error: unknown, root: string): { reason: string; kind: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const firstLine = raw.split("\n")[0]?.trim() ?? "";
  const reason = firstLine
    .split(`${root}/`)
    .join("")
    .split(root)
    .join(".")
    .replace(/\/(?:Users|home)\/[^/\s'"]+/g, "~")
    .slice(0, 200);
  const code = (error as { code?: unknown } | null)?.code;
  const kind =
    typeof code === "string" && /^[A-Z0-9_]+$/.test(code)
      ? code
      : error instanceof Error && /^[A-Za-z]+$/.test(error.name)
        ? error.name
        : "Error";
  return { reason: reason || "未知錯誤", kind };
}

/** 檢查本身出錯（讀檔權限、壞掉的 JSON）時不丟例外，改回傳原因。 */
export function tryCheckReleaseQuality(
  input: ReleaseQualityInput,
  root: string = process.cwd(),
): ReleaseQualityOutcome {
  try {
    return { ok: true, result: checkReleaseQuality(input) };
  } catch (error) {
    return { ok: false, ...describeCheckError(error, root) };
  }
}

export function releaseBlockerCount(result: ReleaseQualityResult): number {
  return result.targetIssues.length + result.otherIssues.length;
}

export function releaseBlockerSlugs(result: ReleaseQualityResult): string[] {
  const slugs = new Set([...result.targetIssues, ...result.otherIssues].map((issue) => issue.slug));
  return [...slugs].sort(byEpisode);
}

const PROBLEM_LABELS: Readonly<Record<string, string>> = {
  "subtitle-unproofread": "字幕還沒校對",
  "theme-pending": "還沒歸主題",
  "english-missing": "還沒有英文版",
  "english-stale": "中文改過，英文版還沒重看",
  "illustrate-incomplete": "插圖做到一半：場景切好了，插圖還沒 --approve",
  "not-in-catalog": "清單裡有這集，但故事目錄找不到",
};

function problemLabel(problem: ReleaseProblem): string {
  const label = PROBLEM_LABELS[problem.code] ?? problem.message.split("<slug>").join(problem.slug);
  return `${label}（${problem.code}）`;
}

/**
 * 發行專用的下一步。要花錢、要負責人決定、或可能被拿來繞過校對的步驟，文字裡一定寫清楚停在哪。
 * 不給付費生圖的命令；下架（release:revoke）由負責人決定。
 */
export function releaseNextStep(code: string, slug: string): string {
  switch (code) {
    case "subtitle-unproofread":
      return (
        `照 docs/SUBTITLE-PROOFREAD.md 逐句校對、改好字幕後，再 npm run proofread:subtitles -- ${slug} --mark；` +
        "沒校對完不能為了過檢查先 --mark"
      );
    case "theme-pending":
      return "讀字幕，在 data/episode-themes.ts 加一列";
    case "english-missing":
      return (
        `讀完整份校對過的字幕，在 data/en/stories.ts 加 ${slug}；新角色也要補 data/en/characters.ts。` +
        `指紋用 npm run en:source-hash -- ${slug} 產生，最後跑 npm run verify:en`
      );
    case "english-stale":
      return (
        `對照改過的中文，重看 data/en/stories.ts 的 ${slug}，再用 npm run en:source-hash -- ${slug} 更新 sourceHash；` +
        "沒重看不能只換指紋"
      );
    case "illustrate-incomplete":
      return (
        "做完還是暫停，先問負責人。做完：生圖付費，經同意後照 docs/EPISODE-WORKFLOW.md 生圖、審圖、" +
        `--approve；暫停：git mv data/scenes/${slug}.json docs/illustration-paused/${slug}.scenes.json，` +
        "並在該資料夾的 README 加一列"
      );
    case "missing-subtitles":
    case "mvp-missing-subtitles":
      return `npm run transcribe -- ${slug}，再照 docs/SUBTITLE-PROOFREAD.md 校對`;
    case "mvp-missing-cover":
      return `封面 01.jpg 不見了：從 git 找回（git log -- public/stories/${slug}/01.jpg），不要拿別張圖頂替`;
    case "image-count":
      return (
        `插圖張數和幕數對不上：先從 git 或 public/.illustrate-staging/${slug}/ 找回；` +
        "要重新生圖先問負責人（生圖付費）。不要複製別張充數"
      );
    case "missing-scenes":
    case "scene-count":
    case "captions":
    case "caption-times":
    case "legacy-placeholder":
      return (
        `照 docs/EPISODE-WORKFLOW.md 的插圖標準步驟，把 ${slug} 對齊 ep-9／ep-10；` +
        "要生圖的步驟先問負責人（生圖付費）"
      );
    case "not-in-catalog":
      return `確認 ${slug} 拼對；這集真的從目錄移除了，請負責人決定要不要 npm run release:revoke -- ${slug}`;
    default:
      return "照 docs/EPISODE-WORKFLOW.md 處理";
  }
}

function problemLines(problem: ReleaseProblem, withSlug: boolean): string[] {
  const prefix = withSlug ? `[${problem.slug}] ` : "";
  return [
    `  ✗ ${prefix}${problemLabel(problem)}`,
    `    下一步：${releaseNextStep(problem.code, problem.slug)}`,
  ];
}

function joinSlugs(slugs: readonly string[]): string {
  return slugs.join("、");
}

function otherSlugs(result: ReleaseQualityResult): string[] {
  return [...new Set(result.otherIssues.map((issue) => issue.slug))];
}

function otherSection(result: ReleaseQualityResult, heading: string): string[] {
  if (result.otherIssues.length === 0) return [];
  return ["", heading, ...result.otherIssues.flatMap((issue) => problemLines(issue, true))];
}

export function formatApprovalBlocked(
  result: ReleaseQualityResult,
  options: { slug: string; reapproval: boolean },
): string {
  const { slug } = options;
  const total = releaseBlockerCount(result);
  const head =
    result.targetIssues.length > 0
      ? [`✗ 沒有核准 ${slug}：官網內容檢查有 ${total} 個問題要先處理。`, "  發行清單、素材表、sw.js 都沒改。"]
      : [
          `✗ 沒有核准 ${slug}：${slug} 本身沒有問題，但官網上已有的 ${joinSlugs(otherSlugs(result))} 有 ${total} 個問題。`,
          "  官網上的集有問題時，哪一集都不能核准。發行清單、素材表、sw.js 都沒改。",
        ];
  const target =
    result.targetIssues.length > 0
      ? [
          "",
          `這次要核准的 ${slug}${options.reapproval ? "（重新核准）" : ""}`,
          ...result.targetIssues.flatMap((issue) => problemLines(issue, false)),
        ]
      : [];
  return [
    ...head,
    ...target,
    ...otherSection(result, "已在官網上的集（不是這次核准的）"),
    "",
    `修好後再跑一次：npm run release:approve -- ${slug}`,
  ].join("\n");
}

export function formatApprovalPassed(result: ReleaseQualityResult): string {
  const accepted =
    result.acceptedWarningCount > 0
      ? `（${result.acceptedWarningCount} 集還是單張封面，照規則可以上）`
      : "";
  return `✓ 官網內容檢查通過：${result.storyCount} 集沒有要先處理的問題${accepted}。`;
}

/** 核准寫完檔之後：還沒上官網、哪些檔要一起提交、誰推 release。 */
export function formatApprovalCommitHint(options: {
  slug: string;
  written: readonly string[];
  uncommitted: readonly string[];
}): string {
  const shown = options.uncommitted.slice(0, 8);
  const more = options.uncommitted.length > shown.length ? ` 等 ${options.uncommitted.length} 個` : "";
  const extra =
    shown.length > 0 ? `、${shown.join("、")}${more}（這次檢查算進了這些還沒提交的改動）` : "";
  return [
    `${options.slug} 已寫進發行清單，還沒上官網。`,
    `請一起提交：${options.written.join("、")}${extra}。`,
    "合併進 main 後，由負責人把 release 快轉到那個 commit。15 分鐘的 Apple sync 只更新 main，不會更新官網。",
  ].join("\n");
}

export function formatRevokeQuality(outcome: ReleaseQualityOutcome, slug: string): string {
  if (!outcome.ok) {
    return `另外：內容檢查沒跑完（${outcome.reason}）。${slug} 照樣從清單拿下了，qualityCheck 記成 not-run（沒檢查）。`;
  }
  const { result } = outcome;
  if (releaseBlockerCount(result) === 0) {
    return `另外：官網清單剩下的 ${result.storyCount} 集內容檢查通過。`;
  }
  const slugs = joinSlugs(releaseBlockerSlugs(result));
  return [
    `另外：官網清單剩下的 ${result.storyCount} 集裡，${slugs} 有 ${releaseBlockerCount(result)} 個問題。這不影響下架，請先把下架推出去，再另外處理：`,
    ...result.otherIssues.flatMap((issue) => problemLines(issue, true)),
    `這個 commit 的 npm test（發行守門測試）會因為 ${slugs} 紅；急著下架時由負責人 bypass CI 合併，不要為了變綠改清單。`,
  ].join("\n");
}

export function formatGuardFailure(result: ReleaseQualityResult): string {
  return [
    `官網清單裡的集現在有 ${releaseBlockerCount(result)} 個問題：`,
    ...[...result.targetIssues, ...result.otherIssues].flatMap((issue) => problemLines(issue, true)),
    "",
    "通常是改到已上官網的集。請修內容；這集要不要先拿下由負責人決定。" +
      "不要手改 data/official-release.json（qualityCheck、stories）讓測試變綠。",
  ].join("\n");
}

function counts(result: ReleaseQualityResult) {
  return {
    command: RELEASE_QUALITY_COMMAND,
    storyCount: result.storyCount,
    blockerCount: releaseBlockerCount(result),
    acceptedWarningCount: result.acceptedWarningCount,
    blockerSlugs: releaseBlockerSlugs(result),
  };
}

/** 核准只會在 0 blocker 時寫清單，所以只有 passed。 */
export function approvedQualityCheck(
  result: ReleaseQualityResult,
  options: { slug: string; uncommitted: boolean },
): QualityCheck {
  if (releaseBlockerCount(result) > 0) {
    throw new Error("有 blocker 時不能寫核准紀錄。");
  }
  const note = options.uncommitted
    ? `核准 ${options.slug} 時檢查；當時算進了還沒提交的內容改動，應和這份清單在同一個 commit。`
    : `核准 ${options.slug} 時檢查。`;
  return { status: "passed", ...counts(result), note };
}

/** 下架永遠寫清單：檢查結果只是紀錄。 */
export function revokedQualityCheck(
  outcome: ReleaseQualityOutcome,
  options: { slug: string },
): QualityCheck {
  const { slug } = options;
  if (!outcome.ok) {
    return {
      status: "not-run",
      command: RELEASE_QUALITY_COMMAND,
      note: `下架 ${slug} 後檢查沒跑完（${outcome.kind}）。${slug} 照樣從清單拿下。`,
    };
  }
  const { result } = outcome;
  const base = `下架 ${slug} 後檢查清單剩下的 ${result.storyCount} 集`;
  if (releaseBlockerCount(result) === 0) {
    return { status: "passed", ...counts(result), note: `${base}。` };
  }
  return {
    status: "failed",
    ...counts(result),
    note: `${base}：${joinSlugs(releaseBlockerSlugs(result))} 有問題。${slug} 已從清單拿下；failed 指的是剩下的集。`,
  };
}
