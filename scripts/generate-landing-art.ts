#!/usr/bin/env tsx
/**
 * Landing Hub segment hero 生圖（gpt-image-2，獨立於 illustrate 管線）。
 *
 * 用法：
 *   npm run generate:landing-art -- --dry-run --only health
 *   npm run generate:landing-art -- --only health
 *   npm run generate:landing-art -- --portrait --only health
 *   npm run generate:landing-art -- --approve --run <run-id> --only health
 *
 * --approve 只複製該次 run 目錄裡、sha256 對得上 manifest 的圖。
 * 不帶 --run 不能核准，也不能默認最新一批或共用 staging。
 */

import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import sharp from "sharp";
import {
  characterRefFsPath,
  CLAY_NEGATIVE,
  CLAY_STYLE_PREFIX,
  getImageModel,
  readCharacters,
} from "./lib/illustrate-core";

import { ROOT } from "./lib/transcribe-core";
const STAGING = join(ROOT, "public/.landing-staging");
const OUT_DIR = join(ROOT, "public/landing");

const VEHICLE_FACE_RULE =
  "Each vehicle has exactly ONE face on the FRONT windshield only; side windows are plain tinted glass with NO face; bumpers and grilles have NO eyes or mouth; headlights are small plain lamps that do NOT look like eyes.";

const LANDING_VEHICLE_NEGATIVE =
  "No face on bumper. No face on grille. Headlights must NOT look like eyes. No duplicate facial features anywhere on the vehicle body.";

const BANNER_SUFFIX =
  "Wide 16:9 hero banner composition for a children's website section header. No text, no logos, no watermark.";

const PORTRAIT_SUFFIX =
  "Vertical 2:3 portrait hero for a mobile website. Main subjects sit in the upper 60% of the frame. The bottom 30% stays simple with little detail, at the same brightness as the rest of the ground. Do not darken it and do not add a grey fog or gradient. No text, no letters, no logos, no watermark.";

type Orientation = "landscape" | "portrait";

type LandingArtSpec = {
  id: string;
  cast: readonly string[];
  /** 相對專案根目錄。只借公園、光線與黏土質感，不借構圖。 */
  styleRef?: string;
  /** 接在通用禁令之後，避免通用臉部規則蓋掉定裝。 */
  faceExtra?: string;
  landscape: { file: string; scene: string };
  portrait: { file: string; scene: string };
};

const STORIES_STYLE =
  "STYLE FUSION: one claymation world, not a collage. Keep the matte plasticine, rounded forms, gentle shadows and toddler-safe softness of the character portraits, and set them in the amusement-park daylight of the final reference image: bright blue sky, chubby white clouds, warm brick path, a clay ferris wheel and a clay carousel built from the same pastel clay colors (blush pink, warm yellow, mint, sky blue, lilac). Do not use a blank off-white studio background. The final reference image is park, light and clay texture only — do not copy its framing, and do not redraw the vehicles from it. Every vehicle must match its own earlier portrait. Do not include the blue toothbrush prop.";

const STORIES_FACE =
  "Face lock, overriding earlier face rules for this group only: the dinosaur car's eyes and open mouth stay on the dinosaur head, and its side window has no face. The ambulance and the excavator keep the windshield faces from their portraits. The red race car keeps big round blue eyes only on the white windshield, separate round blue headlights on the front fenders, and a soft closed smile on the lower front bumper; solid red hood with no racing stripe and no hood number; the number 2 only in a white circle on the side door; blue tires with white hubcaps.";

/**
 * cast = data/characters.json canonical 名；定裝照 → images.edit（on-model）。
 * scene 只描述動作／構圖／氛圍，外觀交給定裝照 + desc。
 */
const LANDING_ART_SPECS: LandingArtSpec[] = [
  {
    id: "stories",
    cast: ["恐龍車多多", "安安救護車", "東東挖土機", "小紅賽車"],
    styleRef: "assets/landing/segment-stories/style-ref.jpg",
    faceExtra: STORIES_FACE,
    landscape: {
      file: "segment-stories.jpg",
      scene:
        "Wide horizontal lineup of the four vehicle friends on a brick path, all facing the camera. The red race car is closest and slightly in front, just left of center. The dinosaur car, the ambulance and the excavator stand beside it and a half-step behind, every face and every wheel fully visible. Paint the park into the frame: a clay ferris wheel and rounded trees fill the upper left but sit inset from the left edge, and a clay carousel fills the right background. Keep faces and the door number away from the far left and right edges. The lower-left path is a little simpler and darker, for a button. " +
        STORIES_STYLE,
    },
    portrait: {
      file: "segment-stories-portrait.jpg",
      scene:
        "Vertical group of the same four vehicle friends, stacked and shifted into the upper 60 percent of the frame. Dinosaur car on top, ambulance and excavator side by side in the middle, red race car in front at the bottom of the stack. All four faces and wheels fully visible, none cropped. The bottom 35 percent is only a simpler, slightly darker brick path with no characters, for a button overlay. A clay ferris wheel peeks in the upper left and a clay carousel in the upper right. " +
        STORIES_STYLE,
    },
  },
  {
    id: "bedtime",
    cast: ["藍色小巴士"],
    landscape: {
      file: "segment-bedtime.jpg",
      scene:
        "Wide cozy night scene matching the portrait bedtime art direction: the provided blue minibus parked on a soft green hill, viewed from a slight front angle facing camera; deep blue-violet night sky with a crescent moon and tiny scattered stars (no fluffy clouds); two or three fluffy white clay sheep sleeping peacefully near the bus wheels on the grass; calm sleepy mood, low saturated night palette with soft moonlight on the hilltop; wide 16:9 composition with the bus and sheep grouped in the center-right, moon and stars in the upper-left, leave clean negative space in the upper-left sky for a title overlay. " +
        VEHICLE_FACE_RULE,
    },
    portrait: {
      file: "segment-bedtime-portrait.jpg",
      scene:
        "Cozy night vertical scene: the provided blue minibus parked on a soft green hill, viewed from a slight front angle. Crescent moon and tiny stars in a deep blue-violet sky above. Two or three fluffy clay sheep sleeping peacefully near the bus wheels. Calm, sleepy mood, low saturated night palette with soft moonlight.",
    },
  },
  {
    id: "clay",
    cast: ["恐龍車多多"],
    landscape: {
      file: "segment-clay.jpg",
      scene:
        "Child-friendly hands gently shaping the provided clay vehicle on a craft table; rainbow clay blobs and simple sculpting tools around; playful hands-on craft mood; bright studio light; leave clean negative space on one side for a title overlay. " +
        VEHICLE_FACE_RULE,
    },
    portrait: {
      file: "segment-clay-portrait.jpg",
      scene:
        "Vertical craft-table scene: child's hands gently shaping the provided dinosaur clay vehicle on a wooden table. Rainbow clay blobs and simple sculpting tools arranged around the workspace. Bright warm studio light from above-left. Playful hands-on mood, focus on the clay car and hands in the upper frame.",
    },
  },
  {
    id: "health",
    cast: ["安安救護車", "亮亮警車"],
    landscape: {
      file: "segment-health.jpg",
      scene:
        "Sunny outdoor neighborhood under the same bright blue sky as the amusement-park stories, with chubby white clouds. The ambulance and the police car sit on a brick path, both fully visible, facing the camera, with no arms, no hands and no legs. A clay toothbrush stands still in a cup on a low board; nobody holds it. Between them a simple four-icon health board shows a tooth, soap, an apple and a bandage, pictures only. A small zebra crossing and one clay traffic light sit beside the police car. Fill the frame with the path, sky and props; do not leave a blank upper wall. The bottom 30% is the same sunlit path with fewer props. " +
        VEHICLE_FACE_RULE,
    },
    portrait: {
      file: "segment-health-portrait.jpg",
      scene:
        "Vertical sunny neighborhood health scene under a bright blue sky. The ambulance and the police car sit in the upper 60%, both fully visible, facing the camera, with no arms, no hands and no legs. A clay toothbrush stands still in a cup on a low board; nobody holds it. A four-icon health board between them shows a tooth, soap, an apple and a bandage, pictures only. The police car waits beside a small zebra crossing and one clay traffic light. Neither vehicle has a license plate; the bumpers are plain clay with no numbers, digits or letters anywhere on either vehicle. The bottom 30% is the same sunlit path, simpler but not darker.",
    },
  },
  {
    id: "picture-books",
    cast: ["水泥車阿尼"],
    landscape: {
      file: "segment-picture-books.jpg",
      scene:
        "Sunny outdoor clay construction site under a bright blue sky with two chubby white clouds. One sharp scene across the full width: no blurred side bars, no stretched borders, no smeared edges. The provided yellow cement mixer is the only vehicle, three-quarter front view facing the camera, placed center-right with every wheel fully visible and inset from the right edge. Left of the mixer: one open matte-clay picture book lying on the grass, pages with pictures only and absolutely no letters, numbers or scribbles that look like text. A fictional colorful clay tower (lilac, pink, orange, yellow, mint, sky blue, a small yellow star) pops up out of the open pages; it is not a separate building and not a line-art coloring page. Behind the book, one faceless yellow tower crane. Do NOT depict Taipei 101 or any real landmark. No brick piles. Green clay grass in front and a few orange-white cones. The lower-left grass is simpler, same brightness, empty of the truck. " +
        VEHICLE_FACE_RULE,
    },
    portrait: {
      file: "segment-picture-books-portrait.jpg",
      scene:
        "Vertical sunny clay construction site, one sharp scene with no blurred side bars. Bright blue sky and chubby white clouds at the top. A faceless yellow tower crane stands upper-left. An open matte-clay picture book lies on the grass; its pages have pictures only and absolutely no letters, numbers or fake writing. A fictional colorful clay tower (lilac, pink, orange, yellow, mint, sky blue, a small yellow star) pops up out of the book, not a separate building and not a coloring-page line drawing. Do NOT depict Taipei 101 or any real landmark. The provided yellow cement mixer sits in the middle band, fully visible, facing the camera. The bottom 30% is simpler green grass at the same brightness, with no truck.",
    },
  },
];

function usage(): never {
  console.log(`用法:
  generate-landing-art.ts [--dry-run] [--portrait] --only stories,health
  generate-landing-art.ts --approve --run <run-id> [--portrait] --only stories,health

  橫版：segment-{id}.jpg（1536×864）
  直版：segment-{id}-portrait.jpg（1024×1536，行動 ≤768px）

環境: .env.local 的 OPENAI_API_KEY（與 npm run illustrate 相同）
流程: 生圖到 public/.landing-staging/<run-id>/ → 審該次 contact sheet → 帶同一個 --run --approve`);
  process.exit(1);
}

type LandingArgs = {
  dryRun: boolean;
  approve: boolean;
  portrait: boolean;
  onlyIds: string[];
  run: string | null;
};

type StagedFile = { id: string; file: string; sha256: string };

function sha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function validateRunId(runId: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(runId)) {
    throw new Error(`run-id 格式無效：${runId}`);
  }
  return runId;
}

function createRunId(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

/** run 目錄必須落在 staging 底下；run-id 本身也不准含路徑。 */
function runDirFor(runId: string): string {
  const dir = resolve(STAGING, validateRunId(runId));
  const root = resolve(STAGING);
  if (dir !== root && !dir.startsWith(root + sep)) {
    throw new Error(`run 目錄超出 staging：${runId}`);
  }
  return dir;
}

function parseArgs(argv: readonly string[]): LandingArgs {
  const seen = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i]!;
    if (seen.has(flag)) throw new Error(`旗標重複：${flag}`);
    if (flag === "--dry-run" || flag === "--approve" || flag === "--portrait") {
      seen.set(flag, true);
    } else if (flag === "--only" || flag === "--run") {
      const value = argv[++i]?.trim();
      if (!value || value.startsWith("-")) throw new Error(`${flag} 後面要接值`);
      seen.set(flag, value);
    } else {
      throw new Error(`不認得的參數：${flag}`);
    }
  }
  if (seen.has("--dry-run") && seen.has("--approve")) {
    throw new Error("--dry-run 與 --approve 不能一起用");
  }
  if (seen.has("--run") && !seen.has("--approve")) {
    throw new Error("--run 只能跟 --approve 一起用");
  }
  const only = seen.get("--only");
  if (typeof only !== "string") {
    throw new Error(
      "必須指定 --only <id>，例如 --only picture-books,health。不帶 --only 會一次生出或覆蓋全部段落。",
    );
  }
  const run = seen.get("--run");
  return {
    dryRun: seen.has("--dry-run"),
    approve: seen.has("--approve"),
    portrait: seen.has("--portrait"),
    onlyIds: only.split(",").map((id) => id.trim()).filter(Boolean),
    run: typeof run === "string" ? validateRunId(run) : null,
  };
}

function selectedSpecs(onlyIds: readonly string[]) {
  const known = new Set(LANDING_ART_SPECS.map((spec) => spec.id));
  const unknown = onlyIds.filter((id) => !known.has(id));
  if (onlyIds.length === 0 || unknown.length > 0) {
    throw new Error(
      `無效的 --only${unknown.length > 0 ? `：${unknown.join(", ")}` : ""}。可選：${LANDING_ART_SPECS.map((spec) => spec.id).join(", ")}`,
    );
  }
  return LANDING_ART_SPECS.filter((spec) => onlyIds.includes(spec.id));
}

function requireApiKey(): void {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "缺 OPENAI_API_KEY。請在 .env.local 設定（可複製 .env.example），與 npm run illustrate 相同。",
    );
  }
  if (key === "sk-..." || key.endsWith("...")) {
    throw new Error(
      "OPENAI_API_KEY 仍是 .env.example 占位符。請改成 platform.openai.com 的有效 key。",
    );
  }
}

type ResolvedCast = { refPaths: string[]; descs: string[]; missing: string[] };

function resolveCast(cast: readonly string[]): ResolvedCast {
  const roster = readCharacters();
  const byName = new Map(roster.map((c) => [c.name, c] as const));
  const refPaths: string[] = [];
  const descs: string[] = [];
  const missing: string[] = [];
  for (const name of cast) {
    const char = byName.get(name);
    if (!char) {
      missing.push(`${name}（名冊無此角色）`);
      continue;
    }
    const refPath = char.ref
      ? join(ROOT, "public", char.ref)
      : characterRefFsPath(name);
    if (!existsSync(refPath)) {
      missing.push(`${name}（缺定裝照 ${refPath}）`);
      continue;
    }
    refPaths.push(refPath);
    if (char.desc) descs.push(`${name}: ${char.desc}`);
  }
  return { refPaths, descs, missing };
}

function buildPrompt(
  scene: string,
  descs: string[],
  orientation: Orientation,
  faceExtra?: string,
): string {
  const onModel =
    descs.length > 0
      ? ` Keep these characters exactly on-model — match their colors, proportions, faces and silhouettes from the provided reference image(s): ${descs.join("; ")}. Only change pose, grouping, composition, lighting and background as described.`
      : "";
  const suffix =
    orientation === "portrait" ? PORTRAIT_SUFFIX : BANNER_SUFFIX;
  const faceRule =
    orientation === "portrait" ? ` ${VEHICLE_FACE_RULE}` : "";
  const extra = faceExtra ? ` ${faceExtra}` : "";
  return `${CLAY_STYLE_PREFIX}${scene}.${onModel} ${suffix}${faceRule} ${LANDING_VEHICLE_NEGATIVE} ${CLAY_NEGATIVE}${extra}`;
}

async function toOutputJpeg(
  buf: Buffer,
  orientation: Orientation,
): Promise<Buffer> {
  if (orientation === "portrait") {
    return sharp(buf)
      .resize(1024, 1536, { fit: "cover" })
      .jpeg({ quality: 88 })
      .toBuffer();
  }
  return sharp(buf)
    .resize(1536, 864, { fit: "cover" })
    .jpeg({ quality: 88 })
    .toBuffer();
}

async function generateOne(
  spec: LandingArtSpec,
  orientation: Orientation,
): Promise<Buffer> {
  requireApiKey();
  const { default: OpenAI, toFile } = await import("openai");
  const client = new OpenAI({ maxRetries: 0 });
  const { refPaths, descs, missing } = resolveCast(spec.cast);
  if (missing.length > 0) {
    throw new Error(
      `${spec.id} 選角無法對齊定裝照：${missing.join("、")}。請確認 data/characters.json 與 public/characters/。`,
    );
  }
  const variant = orientation === "portrait" ? spec.portrait : spec.landscape;
  const prompt = buildPrompt(variant.scene, descs, orientation, spec.faceExtra);
  const apiSize = orientation === "portrait" ? "1024x1536" : "1536x1024";
  const stylePath = spec.styleRef ? join(ROOT, spec.styleRef) : null;
  if (stylePath && !existsSync(stylePath)) {
    throw new Error(`${spec.id} 缺風格參考 ${stylePath}`);
  }
  const uploadPaths = stylePath ? [...refPaths, stylePath] : refPaths;
  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const files = await Promise.all(
        uploadPaths.map((p, i) =>
          toFile(readFileSync(p), `ref${i}.jpg`, { type: "image/jpeg" }),
        ),
      );
      const res = await client.images.edit({
        model: getImageModel(),
        image: files,
        prompt,
        size: apiSize,
      });
      const b64 = res.data?.[0]?.b64_json;
      if (!b64) throw new Error("圖像模型未回傳影像");
      return toOutputJpeg(Buffer.from(b64, "base64"), orientation);
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("401") || /Incorrect API key/i.test(msg)) {
        throw new Error(
          "OpenAI 401：API key 無效或已撤銷。請到 platform.openai.com/account/api-keys 重新建立，更新 .env.local 的 OPENAI_API_KEY 後再跑。",
        );
      }
      const timedOut =
        (err instanceof Error && err.name === "APIConnectionTimeoutError") ||
        /timed? ?out/i.test(msg);
      if (!timedOut || attempt === 2) throw err;
      console.warn(`${spec.id} 逾時，同一張再試 1 次（前一次可能已計費）`);
    }
  }
  throw lastError;
}

async function writeContactSheet(
  runDir: string,
  files: readonly string[],
  orientation: Orientation,
): Promise<string> {
  if (files.length === 0) throw new Error("staging 無圖可審");

  const portrait = orientation === "portrait";
  const tileW = portrait ? 270 : 480;
  const tileH = portrait ? 480 : 270;
  const cols = 2;
  const rows = Math.ceil(files.length / cols);
  const canvas = sharp({
    create: {
      width: cols * tileW,
      height: rows * tileH,
      channels: 3,
      background: "#ffffff",
    },
  });

  const composites = await Promise.all(
    files.map(async (file, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const input = await sharp(join(runDir, file))
        .resize(tileW, tileH, { fit: "cover" })
        .toBuffer();
      return { input, left: col * tileW, top: row * tileH };
    }),
  );

  const sheetName =
    orientation === "portrait"
      ? "contact-sheet-portrait.jpg"
      : "contact-sheet.jpg";
  const out = join(runDir, sheetName);
  await canvas.composite(composites).jpeg({ quality: 90 }).toFile(out);
  return out;
}

async function runGenerate(
  onlyIds: readonly string[],
  orientation: Orientation,
): Promise<void> {
  const specs = selectedSpecs(onlyIds);
  const runId = createRunId();
  const runDir = runDirFor(runId);
  mkdirSync(runDir, { recursive: true });
  const label = orientation === "portrait" ? "直版" : "橫版";
  const staged: StagedFile[] = [];
  for (const spec of specs) {
    const variant =
      orientation === "portrait" ? spec.portrait : spec.landscape;
    const out = join(runDir, variant.file);
    console.log(
      `生圖 ${label} ${spec.id}（選角：${spec.cast.join("、")}）→ ${out}`,
    );
    const buf = await generateOne(spec, orientation);
    writeFileSync(out, buf);
    staged.push({ id: spec.id, file: variant.file, sha256: sha256(buf) });
  }
  writeFileSync(
    join(runDir, "manifest.json"),
    JSON.stringify(
      {
        runId,
        createdAt: new Date().toISOString(),
        orientation,
        files: staged,
      },
      null,
      2,
    ),
  );
  const sheet = await writeContactSheet(
    runDir,
    staged.map((file) => file.file),
    orientation,
  );
  const onlyFlag = `--only ${specs.map((spec) => spec.id).join(",")}`;
  const portraitFlag = orientation === "portrait" ? " --portrait" : "";
  console.log(`完成。請審 contact sheet: ${sheet}`);
  console.log(
    `通過後只覆蓋這次的段落: npm run generate:landing-art -- --approve --run ${runId} ${onlyFlag}${portraitFlag}`,
  );
}

function runApprove(
  runId: string,
  orientation: Orientation,
  onlyIds: readonly string[],
): void {
  const runDir = runDirFor(runId);
  const manifestPath = join(runDir, "manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error(
      `找不到 ${runId} 的 manifest。--approve 不能從共用 staging 挑舊圖。`,
    );
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    runId?: unknown;
    orientation?: unknown;
    files?: unknown;
  };
  if (manifest.runId !== runId || manifest.orientation !== orientation) {
    throw new Error(
      `${runId} 的 manifest 與這次旗標不符（方向應為 ${String(manifest.orientation)}）。`,
    );
  }
  if (!Array.isArray(manifest.files)) {
    throw new Error(`${runId} 的 manifest 沒有檔案清單。`);
  }
  const files = manifest.files as StagedFile[];
  const specs = selectedSpecs(onlyIds);
  mkdirSync(OUT_DIR, { recursive: true });
  for (const spec of specs) {
    const variant =
      orientation === "portrait" ? spec.portrait : spec.landscape;
    const entry = files.find(
      (file) => file.id === spec.id && file.file === variant.file,
    );
    if (!entry || !/^[0-9a-f]{64}$/.test(entry.sha256)) {
      throw new Error(
        `${runId} 沒有 ${spec.id} 的${orientation === "portrait" ? "直版" : "橫版"}，拒絕改用別輪的圖。`,
      );
    }
    if (basename(entry.file) !== entry.file) {
      throw new Error(`${runId} 的檔名不是單一檔案：${entry.file}`);
    }
    const src = join(runDir, entry.file);
    const bytes = readFileSync(src);
    if (sha256(bytes) !== entry.sha256) {
      throw new Error(`${runId} 的 ${entry.file} 跟 manifest sha256 對不上。`);
    }
    const dest = join(OUT_DIR, entry.file);
    copyFileSync(src, dest);
    console.log(`approve ${dest}`);
  }
}

function runDryRun(
  onlyIds: readonly string[],
  orientation: Orientation,
): void {
  const specs = selectedSpecs(onlyIds);
  for (const spec of specs) {
    const variant =
      orientation === "portrait" ? spec.portrait : spec.landscape;
    const { descs, missing } = resolveCast(spec.cast);
    console.log(
      `\n## ${spec.id} → ${variant.file} (${orientation === "portrait" ? "9:16" : "16:9"})`,
    );
    console.log(`選角：${spec.cast.join("、")}`);
    if (missing.length > 0) console.log(`⚠ 缺定裝照：${missing.join("、")}`);
    console.log(
      buildPrompt(variant.scene, descs, orientation, spec.faceExtra),
    );
    if (spec.styleRef) console.log(`風格參考：${spec.styleRef}`);
  }
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.includes("--help") || argv.includes("-h")) usage();
  const args = parseArgs(argv);
  const orientation: Orientation = args.portrait ? "portrait" : "landscape";
  if (args.dryRun) {
    runDryRun(args.onlyIds, orientation);
    return;
  }
  if (args.approve) {
    if (!args.run) {
      throw new Error("--approve 必須帶這次印出的 --run <run-id>，不能默認最新一批。");
    }
    runApprove(args.run, orientation, args.onlyIds);
    return;
  }
  await runGenerate(args.onlyIds, orientation);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
