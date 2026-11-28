#!/usr/bin/env tsx
/**
 * Phase 2：用 OpenAI images.edit 從既有彩圖重生「兒童著色本」乾淨線稿。
 *
 * 生成（只寫入 staging，不碰 public/coloring/）：
 *   npm run generate:coloring-ai-lineart -- --dry-run --only <id[,id]>
 *   npm run generate:coloring-ai-lineart -- --only <id[,id]>
 *   npm run generate:coloring-ai-lineart -- --all
 *
 * 人工審 contact-sheet.jpg 後才上線。必須帶該次 --run，頁面 id 只能是著色頁清單裡的 id：
 *   npm run generate:coloring-ai-lineart -- --approve <id[,id]> --run <run-id>
 *
 * gate 常數調整後對既有 staging 免 API 重跑 gate＋重建 contact sheet：
 *   npm run generate:coloring-ai-lineart -- --regate [--run <run-id>]
 *
 * Prompt 依 kind 分流（character／scene），見 scripts/lib/coloring-ai-prompts.ts。
 * 紅線：AI 圖未經人工審不得上線；CI 不放 OPENAI_API_KEY，僅本機執行。
 * 成本硬閘：每頁只呼叫 1 次。品質未過就停整批，不再呼叫下一頁。--dry-run 不呼叫 API。
 */
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import sharp from "sharp";
import { COLORING_PAGES, type ColoringPage } from "../data/coloring-pages";
import { ROOT } from "./lib/transcribe-core";
import {
  formatColoringReviewChecklist,
  lineArtPromptFor,
} from "./lib/coloring-ai-prompts";
import {
  evaluateLineArtGate,
  formatLineArtQuality,
  postprocessAiLineArt,
  type LineArtGateResult,
} from "./lib/coloring-lineart";

const PUBLIC_DIR = join(ROOT, "public");
const STAGING_ROOT = join(PUBLIC_DIR, ".coloring-staging");
const MAX_ATTEMPTS_PER_PAGE = 1;
const MAX_API_CALLS = 16;

type ManifestEntry = {
  id: string;
  kind: ColoringPage["kind"];
  sourcePath: string;
  referencePaths: readonly string[];
  rawFile: string;
  lineFile: string;
  sha256: string;
  gate: { ok: boolean; problems: string[]; metrics: string };
  attempts: number;
};

type Manifest = {
  runId: string;
  createdAt: string;
  model: string;
  apiCalls: number;
  entries: ManifestEntry[];
};

function getImageModel(): string {
  return process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-2";
}

function requireKey(): void {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("缺 OPENAI_API_KEY（.env.local）；本 script 僅限本機執行。");
  }
}

function sha256(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

export function validateRunId(runId: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(runId)) {
    throw new Error(`run-id 格式無效：${runId}`);
  }
  return runId;
}

/** run 目錄必須落在 staging 底下；run-id 本身也不准含路徑。 */
export function runDirFor(runId: string): string {
  const dir = resolve(STAGING_ROOT, validateRunId(runId));
  const root = resolve(STAGING_ROOT);
  if (dir !== root && !dir.startsWith(root + sep)) {
    throw new Error(`run 目錄超出 staging：${runId}`);
  }
  return dir;
}

/** 只接受單一檔名。絕對路徑與 `..` 在進 join 之前就拒絕。 */
export function containedFile(rootDir: string, name: string): string {
  const base = basename(name);
  if (base !== name || base === "" || base === "." || base === "..") {
    throw new Error(`檔名不可含路徑：${name}`);
  }
  const file = resolve(rootDir, base);
  const root = resolve(rootDir);
  if (!file.startsWith(root + sep)) throw new Error(`檔案超出目錄：${name}`);
  return file;
}

export function pageById(id: string): ColoringPage {
  const page = COLORING_PAGES.find((item) => item.id === id);
  if (!page) throw new Error(`未知的著色頁：${id}`);
  return page;
}

function publicFile(rel: string): string {
  if (rel.startsWith("/") || rel.split(/[\\/]/).includes("..")) {
    throw new Error(`來源路徑超出 public：${rel}`);
  }
  const file = resolve(PUBLIC_DIR, rel);
  const root = resolve(PUBLIC_DIR);
  if (!file.startsWith(root + sep)) throw new Error(`來源路徑超出 public：${rel}`);
  return file;
}

type LineartArgs = {
  mode: "generate" | "dry-run" | "approve" | "regate";
  ids: string[];
  run: string | null;
};

export function parseLineartArgs(argv: readonly string[]): LineartArgs {
  const flagsWithValue = new Set(["--only", "--approve", "--run"]);
  const flagsBoolean = new Set(["--dry-run", "--all", "--regate"]);
  const seen = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i]!;
    if (seen.has(flag)) throw new Error(`旗標重複：${flag}`);
    if (flagsBoolean.has(flag)) {
      seen.set(flag, true);
      continue;
    }
    if (flagsWithValue.has(flag)) {
      const value = argv[++i]?.trim();
      if (!value || value.startsWith("-")) throw new Error(`${flag} 後面要接值`);
      seen.set(flag, value);
      continue;
    }
    throw new Error(`不認得的參數：${flag}`);
  }

  const modes = ["--dry-run", "--regate", "--approve"].filter((flag) => seen.has(flag));
  if (modes.length > 1) throw new Error(`${modes.join(" 與 ")} 不能一起用`);
  if (seen.has("--all") && seen.has("--only")) throw new Error("--all 與 --only 不能一起用");
  if (seen.has("--approve") && (seen.has("--only") || seen.has("--all"))) {
    throw new Error("--approve 不要再帶 --only 或 --all");
  }
  if (seen.has("--regate") && (seen.has("--only") || seen.has("--all"))) {
    throw new Error("--regate 不要再帶 --only 或 --all");
  }
  if (seen.has("--run") && !seen.has("--approve") && !seen.has("--regate")) {
    throw new Error("--run 只能跟 --approve 或 --regate 一起用");
  }

  const listed = (flag: string): string[] => {
    const value = seen.get(flag);
    if (typeof value !== "string") return [];
    return value.split(",").map((id) => id.trim()).filter(Boolean);
  };
  const knownIds = (ids: readonly string[]): string[] => {
    const unknown = ids.filter((id) => !COLORING_PAGES.some((page) => page.id === id));
    if (ids.length === 0 || unknown.length > 0) {
      throw new Error(`未知的著色頁：${unknown.join(", ") || "（空白）"}`);
    }
    return [...ids];
  };

  if (seen.has("--regate")) {
    const run = seen.get("--run");
    return {
      mode: "regate",
      ids: [],
      run: typeof run === "string" ? validateRunId(run) : null,
    };
  }
  if (seen.has("--approve")) {
    const run = seen.get("--run");
    if (typeof run !== "string") {
      throw new Error("--approve 必須帶 --run <run-id>，不能默認最新一批。");
    }
    return { mode: "approve", ids: knownIds(listed("--approve")), run: validateRunId(run) };
  }
  const ids = seen.has("--all") ? COLORING_PAGES.map((page) => page.id) : listed("--only");
  if (ids.length === 0) {
    throw new Error(
      "用法：--dry-run --only <id> 或 --all；生圖用 --only／--all；上線用 --approve <id> --run <run-id>",
    );
  }
  return {
    mode: seen.has("--dry-run") ? "dry-run" : "generate",
    ids: knownIds(ids),
    run: null,
  };
}

async function generateRawLineArt(page: ColoringPage): Promise<Buffer> {
  requireKey();
  const { default: OpenAI, toFile } = await import("openai");
  const client = new OpenAI({ maxRetries: 0 });

  const refFsPaths = [
    join(PUBLIC_DIR, page.sourcePath),
    ...(page.referencePaths ?? []).map((p) => join(PUBLIC_DIR, p)),
  ].filter((p) => existsSync(p));
  if (refFsPaths.length === 0) throw new Error(`${page.id}: 找不到來源圖 ${page.sourcePath}`);

  const files = await Promise.all(
    refFsPaths.map((p, i) =>
      toFile(readFileSync(p), `ref${i}.jpg`, { type: "image/jpeg" }),
    ),
  );
  const res = await client.images.edit({
    model: getImageModel(),
    image: files,
    prompt: lineArtPromptFor(page.kind),
    size: "1024x1024",
  });
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) throw new Error(`${page.id}: 圖像模型未回傳影像`);
  return Buffer.from(b64, "base64");
}

async function buildContactSheet(runDir: string, entries: ManifestEntry[]): Promise<void> {
  const thumb = 320;
  const label = 28;
  const cols = 3; // 原彩圖｜現行 line.png｜AI post
  const rows = entries.length;
  const sheet = sharp({
    create: {
      width: thumb * cols,
      height: (thumb + label) * rows,
      channels: 3,
      background: "#ffffff",
    },
  });

  const composites: sharp.OverlayOptions[] = [];
  for (let r = 0; r < entries.length; r += 1) {
    const entry = entries[r]!;
    const top = r * (thumb + label) + label;
    const page = pageById(entry.id);
    const sources = [
      publicFile(page.sourcePath),
      join(PUBLIC_DIR, "coloring", page.id, "line.png"),
      containedFile(runDir, entry.lineFile),
    ];
    for (let c = 0; c < sources.length; c += 1) {
      if (!existsSync(sources[c]!)) continue;
      composites.push({
        input: await sharp(sources[c]!)
          .resize(thumb, thumb, { fit: "contain", background: "#ffffff" })
          .png()
          .toBuffer(),
        top,
        left: c * thumb,
      });
    }
    const gateText = entry.gate.ok ? "gate PASS" : `gate FAIL: ${entry.gate.problems.join("; ")}`;
    const svg =
      `<svg width="${thumb * cols}" height="${label}">` +
      `<text x="4" y="20" font-size="16" font-family="sans-serif" fill="${entry.gate.ok ? "#166534" : "#b42318"}">` +
      `${entry.id} ｜ 原彩圖 → 現行線稿 → AI 新線稿 ｜ ${gateText}</text></svg>`;
    composites.push({ input: Buffer.from(svg), top: top - label, left: 0 });
  }

  await sheet
    .composite(composites)
    .jpeg({ quality: 88 })
    .toFile(join(runDir, "contact-sheet.jpg"));
}

function latestRunId(): string {
  if (!existsSync(STAGING_ROOT)) throw new Error(`無 staging：${STAGING_ROOT}`);
  const runs = readdirSync(STAGING_ROOT)
    .filter((name) => {
      try {
        return existsSync(join(runDirFor(name), "manifest.json"));
      } catch {
        return false;
      }
    })
    .sort();
  const last = runs[runs.length - 1];
  if (!last) throw new Error("staging 內沒有任何 run（先跑生成）");
  return validateRunId(last);
}

function readManifest(runId: string): Manifest {
  return JSON.parse(
    readFileSync(join(runDirFor(runId), "manifest.json"), "utf8"),
  ) as Manifest;
}

async function runGenerate(ids: readonly string[]): Promise<void> {
  const pages = COLORING_PAGES.filter((p) => ids.includes(p.id));
  if (pages.length === 0) throw new Error("--only 未匹配任何頁");

  const runId = validateRunId(new Date().toISOString().replace(/[:.]/g, "-"));
  const runDir = runDirFor(runId);
  mkdirSync(runDir, { recursive: true });

  let apiCalls = 0;
  let halt = false;
  const entries: ManifestEntry[] = [];

  for (const page of pages) {
    let attempts = 0;
    let line: Buffer | null = null;
    let raw: Buffer | null = null;
    let gate: LineArtGateResult | null = null;

    while (attempts < MAX_ATTEMPTS_PER_PAGE) {
      if (apiCalls >= MAX_API_CALLS) {
        console.error(`✗ 成本硬閘：已達 ${MAX_API_CALLS} 次 API 呼叫，停止`);
        halt = true;
        break;
      }
      attempts += 1;
      apiCalls += 1;
      console.log(`→ ${page.id} images.edit（第 ${attempts} 次）…`);
      raw = await generateRawLineArt(page);
      line = await postprocessAiLineArt(raw);
      const sourceFs = publicFile(page.sourcePath);
      const referenceBuffer = existsSync(sourceFs) ? readFileSync(sourceFs) : undefined;
      gate = await evaluateLineArtGate(line, page.kind, { referenceBuffer });
      const scoreNote =
        gate.compositionScore === undefined
          ? ""
          : ` composition=${gate.compositionScore.toFixed(3)}`;
      console.log(
        `  ${gate.ok ? "✓" : "✗"} gate ${formatLineArtQuality(gate.quality)}${scoreNote}` +
          (gate.ok ? "" : `\n  - ${gate.problems.join("\n  - ")}`) +
          (gate.warnings.length ? `\n  ! ${gate.warnings.join("\n  ! ")}` : ""),
      );
      break;
    }

    if (halt || !raw || !line || !gate) break;
    const rawFile = `${page.id}.raw.png`;
    const lineFile = `${page.id}.line.png`;
    writeFileSync(join(runDir, rawFile), raw);
    writeFileSync(join(runDir, lineFile), line);
    entries.push({
      id: page.id,
      kind: page.kind,
      sourcePath: page.sourcePath,
      referencePaths: page.referencePaths ?? [],
      rawFile,
      lineFile,
      sha256: sha256(line),
      gate: {
        ok: gate.ok,
        problems: gate.problems,
        metrics: formatLineArtQuality(gate.quality),
      },
      attempts,
    });
    if (!gate.ok) {
      console.error(`✗ ${page.id} 品質未過，停止。不自動重抽，也不再呼叫下一頁。`);
      break;
    }
  }

  const manifest: Manifest = {
    runId,
    createdAt: new Date().toISOString(),
    model: getImageModel(),
    apiCalls,
    entries,
  };
  writeFileSync(join(runDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  await buildContactSheet(runDir, entries);

  const rel = runDir.replace(`${ROOT}/`, "");
  console.log(`\n✓ staging：${rel}（API 呼叫 ${apiCalls} 次）`);
  console.log(`  請人工審 ${rel}/contact-sheet.jpg（建議同時開原尺寸 *.line.png）`);
  console.log(`\n${formatColoringReviewChecklist()}`);
  console.log(
    `  通過後：npm run generate:coloring-ai-lineart -- --approve <id,...> --run ${runId}`,
  );
}

/** gate 常數調整後：對既有 staging 重算 gate、覆寫 manifest、重建 contact sheet（不呼叫 API）。 */
async function runRegate(runIdArg: string | null): Promise<void> {
  const runId = runIdArg ? validateRunId(runIdArg) : latestRunId();
  const runDir = runDirFor(runId);
  const manifest = readManifest(runId);

  for (const entry of manifest.entries) {
    const page = pageById(entry.id);
    const buf = readFileSync(containedFile(runDir, entry.lineFile));
    const sourceFs = publicFile(page.sourcePath);
    const referenceBuffer = existsSync(sourceFs) ? readFileSync(sourceFs) : undefined;
    const gate = await evaluateLineArtGate(buf, page.kind, { referenceBuffer });
    entry.gate = {
      ok: gate.ok,
      problems: gate.problems,
      metrics:
        formatLineArtQuality(gate.quality) +
        (gate.compositionScore === undefined
          ? ""
          : ` composition=${gate.compositionScore.toFixed(3)}`),
    };
    console.log(
      `${gate.ok ? "✓" : "✗"} ${entry.id} ${entry.gate.metrics}` +
        (gate.ok ? "" : `\n  - ${gate.problems.join("\n  - ")}`) +
        (gate.warnings.length ? `\n  ! ${gate.warnings.join("\n  ! ")}` : ""),
    );
  }
  writeFileSync(join(runDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  await buildContactSheet(runDir, manifest.entries);
  console.log(`✓ regate 完成：${runDir.replace(`${ROOT}/`, "")}`);
}

async function runApprove(ids: readonly string[], runIdArg: string): Promise<void> {
  const runId = validateRunId(runIdArg);
  const runDir = runDirFor(runId);
  const manifest = readManifest(runId);
  const staged: { id: string; linePath: string; dest: string; note: string }[] = [];

  for (const id of ids) {
    const page = pageById(id);
    const entry = manifest.entries.find((item) => item.id === page.id);
    if (!entry) throw new Error(`${page.id}: 不在 run ${runId} 的 manifest`);
    const linePath = containedFile(runDir, entry.lineFile);
    const buf = readFileSync(linePath);
    if (sha256(buf) !== entry.sha256) {
      throw new Error(`${page.id}: staging 檔已變動（sha256 不符），拒絕上線`);
    }
    const sourceFs = publicFile(page.sourcePath);
    const referenceBuffer = existsSync(sourceFs) ? readFileSync(sourceFs) : undefined;
    const gate = await evaluateLineArtGate(buf, page.kind, { referenceBuffer });
    if (!gate.ok) throw new Error(`${page.id}: approve 前 gate 未過：${gate.problems.join("; ")}`);
    if (gate.warnings.length) console.warn(`! ${page.id}: ${gate.warnings.join("; ")}`);
    const dest = containedFile(join(PUBLIC_DIR, "coloring", page.id), "line.png");
    const scoreNote =
      gate.compositionScore === undefined ? "" : ` composition=${gate.compositionScore.toFixed(3)}`;
    staged.push({
      id: page.id,
      linePath,
      dest,
      note: `${formatLineArtQuality(gate.quality)}${scoreNote}`,
    });
  }

  for (const item of staged) {
    mkdirSync(join(PUBLIC_DIR, "coloring", item.id), { recursive: true });
    copyFileSync(item.linePath, item.dest);
    console.log(`✓ ${item.id} → ${item.dest.replace(`${ROOT}/`, "")}（${item.note}）`);
  }
  console.log(`\n${formatColoringReviewChecklist()}`);
}

function printDryRun(ids: readonly string[]): void {
  console.log("dry-run：不會呼叫 images.edit");
  for (const id of ids) console.log(`- ${id}`);
  console.log(`共 ${ids.length} 頁`);
}

async function main(): Promise<void> {
  const args = parseLineartArgs(process.argv.slice(2));
  if (args.mode === "dry-run") {
    printDryRun(args.ids);
    return;
  }
  if (args.mode === "regate") {
    await runRegate(args.run);
    return;
  }
  if (args.mode === "approve") {
    await runApprove(args.ids, args.run!);
    return;
  }
  await runGenerate(args.ids);
}

const invoked = process.argv[1] ?? "";
if (invoked.endsWith("generate-coloring-ai-lineart.ts")) {
  main().catch((err) => {
    console.error(`✗ ${err instanceof Error ? err.message : err}`);
    process.exit(1);
  });
}
