import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Story } from "../../data/content";
import type { WorkflowProbes } from "./episode-workflow";
import {
  RELEASE_QUALITY_COMMAND,
  approvedQualityCheck,
  checkReleaseQuality,
  formatApprovalBlocked,
  formatApprovalCommitHint,
  formatApprovalPassed,
  formatGuardFailure,
  formatRevokeQuality,
  releaseBlockerCount,
  releaseBlockerSlugs,
  releaseNextStep,
  revokedQualityCheck,
  tryCheckReleaseQuality,
  type ReleaseQualityResult,
} from "./release-quality";

// 用不存在的集數：字幕校對檢查會去讀真檔，這些 slug 沒有側車檔，一律略過。
function story(slug: string, pageCount = 1): Story {
  return {
    slug,
    ep: Number(slug.slice(3)),
    title: `測試 ${slug}`,
    date: "2026-01-01",
    vehicle: "其他",
    emoji: "🚗",
    color: "#7048e8",
    audio: "audio.mp3",
    pageCount,
    kind: "story",
  };
}

function probes(overrides: Partial<WorkflowProbes> & { noTheme?: string[] } = {}): WorkflowProbes {
  const { noTheme = [], ...rest } = overrides;
  return {
    hasSubtitles: () => true,
    hasScenes: () => false,
    imageCount: () => 1,
    sceneCount: () => 0,
    hasProofreadMarker: () => true,
    hasTheme: (slug) => !noTheme.includes(slug),
    englishStatus: () => "ok",
    ...rest,
  };
}

const catalog = [story("ep-9001"), story("ep-9002"), story("ep-9004")];

describe("checkReleaseQuality", () => {
  it("新加進清單的集也會被檢查，問題分在這次要核准的那組", () => {
    const result = checkReleaseQuality({
      catalog,
      slugs: ["ep-9001", "ep-9002"],
      targetSlug: "ep-9002",
      probes: probes({ noTheme: ["ep-9002"] }),
    });

    expect(result.storyCount).toBe(2);
    expect(result.targetIssues.map((issue) => [issue.slug, issue.code])).toEqual([
      ["ep-9002", "theme-pending"],
    ]);
    expect(result.otherIssues).toEqual([]);
    expect(result.acceptedWarningCount).toBe(2);
    expect(releaseBlockerCount(result)).toBe(1);
  });

  it("沒有英文版或英文過期，都不能上官網", () => {
    for (const [status, code] of [["missing", "english-missing"], ["stale", "english-stale"]] as const) {
      const result = checkReleaseQuality({
        catalog,
        slugs: ["ep-9001", "ep-9002"],
        targetSlug: "ep-9002",
        probes: probes({ englishStatus: (item) => (item.slug === "ep-9002" ? status : "ok") }),
      });
      expect(result.targetIssues.map((issue) => issue.code)).toEqual([code]);
      expect(formatApprovalBlocked(result, { slug: "ep-9002", reapproval: false })).toContain("英文版");
    }
  });

  it("只有已在官網上的集有問題時也會擋，而且分在其他集那組", () => {
    const result = checkReleaseQuality({
      catalog,
      slugs: ["ep-9001", "ep-9002"],
      targetSlug: "ep-9002",
      probes: probes({ noTheme: ["ep-9001"] }),
    });

    expect(result.targetIssues).toEqual([]);
    expect(result.otherIssues.map((issue) => issue.slug)).toEqual(["ep-9001"]);
    expect(releaseBlockerSlugs(result)).toEqual(["ep-9001"]);
  });

  it("清單裡有、目錄找不到的集算問題，不會靜默略過", () => {
    const result = checkReleaseQuality({
      catalog,
      slugs: ["ep-9001", "ep-9003"],
      targetSlug: null,
      probes: probes(),
    });

    expect(result.storyCount).toBe(2);
    expect(result.otherIssues.map((issue) => [issue.slug, issue.code])).toEqual([
      ["ep-9003", "not-in-catalog"],
    ]);
  });

  it("不在清單裡的目錄集不檢查", () => {
    const result = checkReleaseQuality({
      catalog,
      slugs: ["ep-9001"],
      targetSlug: null,
      probes: probes({ noTheme: ["ep-9004"] }),
    });

    expect(releaseBlockerCount(result)).toBe(0);
    expect(result.acceptedWarningCount).toBe(1);
  });

  it("全幕集缺插圖是 blocker；單圖集待補插圖只算可接受的件數", () => {
    const result = checkReleaseQuality({
      catalog: [story("ep-9001"), story("ep-9005", 3)],
      slugs: ["ep-9001", "ep-9005"],
      targetSlug: null,
      probes: probes({ hasScenes: (slug) => slug === "ep-9005", sceneCount: () => 3 }),
    });

    expect(result.acceptedWarningCount).toBe(1);
    expect(result.otherIssues.every((issue) => issue.slug === "ep-9005")).toBe(true);
    expect(result.otherIssues.map((issue) => issue.code)).toContain("image-count");
  });
});

describe("tryCheckReleaseQuality", () => {
  it("檢查本身出錯時：終端機拿清洗過的一行，清單只拿錯誤種類", () => {
    const root = "/Users/someone/repo";
    const outcome = tryCheckReleaseQuality(
      {
        catalog,
        slugs: ["ep-9001"],
        targetSlug: null,
        probes: probes({
          imageCount: () => {
            const error = new Error(
              `EACCES: permission denied, scandir '${root}/public/stories/ep-9001' (/Users/other/x)\n    at stack`,
            );
            Object.assign(error, { code: "EACCES" });
            throw error;
          },
        }),
      },
      root,
    );

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.reason).toBe("EACCES: permission denied, scandir 'public/stories/ep-9001' (~/x)");
    expect(outcome.kind).toBe("EACCES");
  });

  it("沒有錯誤碼時用錯誤名稱當種類", () => {
    const outcome = tryCheckReleaseQuality(
      {
        catalog,
        slugs: ["ep-9001"],
        targetSlug: null,
        probes: probes({
          sceneCount: () => {
            throw new SyntaxError('Unexpected token "x" in JSON');
          },
          hasScenes: () => true,
        }),
      },
      "/repo",
    );
    expect(outcome.ok ? null : outcome.kind).toBe("SyntaxError");
  });
});

function result(overrides: Partial<ReleaseQualityResult> = {}): ReleaseQualityResult {
  return {
    storyCount: 42,
    targetSlug: "ep-42",
    targetIssues: [],
    otherIssues: [],
    acceptedWarningCount: 14,
    ...overrides,
  };
}

const unproofread = {
  slug: "ep-42",
  code: "subtitle-unproofread",
  message: "字幕為 Whisper 草稿，尚未 proofread --mark",
};
const themeMissing = { slug: "ep-30", code: "theme-pending", message: "還沒歸主題" };

describe("qualityCheck 紀錄", () => {
  it("核准通過記結構化結果，command 固定帶官網版", () => {
    expect(approvedQualityCheck(result(), { slug: "ep-42", uncommitted: false })).toEqual({
      status: "passed",
      command: RELEASE_QUALITY_COMMAND,
      storyCount: 42,
      blockerCount: 0,
      acceptedWarningCount: 14,
      blockerSlugs: [],
      note: "核准 ep-42 時檢查。",
    });
    expect(RELEASE_QUALITY_COMMAND).toBe("SITE_EDITION=official npm run verify:release-content");
  });

  it("算進未提交的改動時，note 提醒要一起提交", () => {
    expect(approvedQualityCheck(result(), { slug: "ep-42", uncommitted: true }).note).toBe(
      "核准 ep-42 時檢查；當時算進了還沒提交的內容改動，應和這份清單在同一個 commit。",
    );
  });

  it("有 blocker 不能產生核准紀錄", () => {
    expect(() =>
      approvedQualityCheck(result({ targetIssues: [unproofread] }), {
        slug: "ep-42",
        uncommitted: false,
      }),
    ).toThrow();
  });

  it("下架後剩下的集有問題記 failed，有問題的集全列", () => {
    const record = revokedQualityCheck(
      {
        ok: true,
        result: result({
          storyCount: 40,
          targetSlug: null,
          otherIssues: [
            { slug: "ep-20", code: "theme-pending", message: "" },
            { slug: "ep-17", code: "theme-pending", message: "" },
            { slug: "ep-17", code: "subtitle-unproofread", message: "" },
          ],
        }),
      },
      { slug: "ep-41" },
    );

    expect(record).toEqual({
      status: "failed",
      command: RELEASE_QUALITY_COMMAND,
      storyCount: 40,
      blockerCount: 3,
      acceptedWarningCount: 14,
      blockerSlugs: ["ep-17", "ep-20"],
      note: "下架 ep-41 後檢查清單剩下的 40 集：ep-17、ep-20 有問題。ep-41 已從清單拿下；failed 指的是剩下的集。",
    });
  });

  it("下架後檢查通過記 passed", () => {
    const record = revokedQualityCheck(
      { ok: true, result: result({ storyCount: 40, targetSlug: null }) },
      { slug: "ep-41" },
    );
    expect(record.status).toBe("passed");
    expect(record.note).toBe("下架 ep-41 後檢查清單剩下的 40 集。");
  });

  it("下架時檢查沒跑完記 not-run，清單只寫錯誤種類", () => {
    expect(
      revokedQualityCheck(
        { ok: false, reason: "EACCES: permission denied, scandir 'public/stories/ep-3'", kind: "EACCES" },
        { slug: "ep-41" },
      ),
    ).toEqual({
      status: "not-run",
      command: RELEASE_QUALITY_COMMAND,
      note: "下架 ep-41 後檢查沒跑完（EACCES）。ep-41 照樣從清單拿下。",
    });
  });
});

describe("下一步", () => {
  it("未校對字幕要先逐句校對，不能為了過檢查先 --mark", () => {
    const step = releaseNextStep("subtitle-unproofread", "ep-42");
    expect(step).toContain("逐句校對");
    expect(step).toContain("npm run proofread:subtitles -- ep-42 --mark");
    expect(step).toContain("不能為了過檢查先 --mark");
  });

  it("插圖做到一半：做完或暫停都先問負責人，不給付費命令，也不建議 git stash", () => {
    const step = releaseNextStep("illustrate-incomplete", "ep-30");
    expect(step).toContain("先問負責人");
    expect(step).toContain("docs/illustration-paused/ep-30.scenes.json");
    expect(step).not.toContain("npm run illustrate");
    expect(step).not.toContain("stash");
  });

  it("缺圖時不能拿別張頂替，重新生圖先問負責人", () => {
    expect(releaseNextStep("mvp-missing-cover", "ep-7")).toContain("不要拿別張圖頂替");
    expect(releaseNextStep("image-count", "ep-7")).toContain("先問負責人");
  });

  it("下架由負責人決定，不讓 agent 自己 revoke", () => {
    expect(releaseNextStep("not-in-catalog", "ep-7")).toContain("請負責人決定");
  });

  it("每個已知 code 都有下一步", () => {
    for (const code of [
      "theme-pending",
      "english-missing",
      "english-stale",
      "mvp-missing-cover",
      "mvp-missing-subtitles",
      "missing-subtitles",
      "image-count",
      "scene-count",
      "not-in-catalog",
      "something-new",
    ]) {
      expect(releaseNextStep(code, "ep-7")).not.toBe("");
    }
  });
});

describe("終端機訊息", () => {
  it("新集本身被擋：先說沒核准、清單沒改，最後給重跑命令", () => {
    const text = formatApprovalBlocked(
      result({ targetIssues: [unproofread, { ...themeMissing, slug: "ep-42" }] }),
      { slug: "ep-42", reapproval: false },
    );
    const lines = text.split("\n");

    expect(lines[0]).toBe("✗ 沒有核准 ep-42：官網內容檢查有 2 個問題要先處理。");
    expect(lines[1]).toBe("  發行清單、素材表、sw.js 都沒改。");
    expect(text).toContain("這次要核准的 ep-42\n");
    expect(text).toContain("下一步：照 docs/SUBTITLE-PROOFREAD.md 逐句校對");
    expect(text).not.toContain("已在官網上的集");
    expect(text).not.toContain("14");
    expect(lines.at(-1)).toBe("修好後再跑一次：npm run release:approve -- ep-42");
  });

  it("舊集擋住新集：講清楚新集沒問題、問題在已上官網的集", () => {
    const text = formatApprovalBlocked(result({ targetSlug: "ep-43", otherIssues: [themeMissing] }), {
      slug: "ep-43",
      reapproval: false,
    });

    expect(text.split("\n")[0]).toBe(
      "✗ 沒有核准 ep-43：ep-43 本身沒有問題，但官網上已有的 ep-30 有 1 個問題。",
    );
    expect(text).toContain("官網上的集有問題時，哪一集都不能核准。");
    expect(text).toContain("已在官網上的集（不是這次核准的）");
    expect(text).toContain("[ep-30]");
    expect(text).not.toContain("這次要核准的 ep-43");
  });

  it("重新核准已在清單裡的集時標出來", () => {
    const text = formatApprovalBlocked(result({ targetIssues: [unproofread] }), {
      slug: "ep-42",
      reapproval: true,
    });
    expect(text).toContain("這次要核准的 ep-42（重新核准）");
  });

  it("訊息裡的 <slug> 換成實際集數", () => {
    const text = formatApprovalBlocked(
      result({
        targetIssues: [{ slug: "ep-42", code: "mvp-missing-cover", message: "缺 public/stories/<slug>/01.jpg" }],
      }),
      { slug: "ep-42", reapproval: false },
    );
    expect(text).not.toContain("<slug>");
    expect(text).toContain("public/stories/ep-42/01.jpg");
  });

  it("通過時說集數與單張封面的件數", () => {
    expect(formatApprovalPassed(result())).toBe(
      "✓ 官網內容檢查通過：42 集沒有要先處理的問題（14 集還是單張封面，照規則可以上）。",
    );
    expect(formatApprovalPassed(result({ acceptedWarningCount: 0 }))).toBe(
      "✓ 官網內容檢查通過：42 集沒有要先處理的問題。",
    );
  });

  it("核准寫完檔後：還沒上官網、要一起提交哪些檔、誰推 release", () => {
    const text = formatApprovalCommitHint({
      slug: "ep-42",
      written: ["data/official-release.json", "data/official-release-assets.json"],
      uncommitted: ["data/episode-themes.ts"],
    });
    expect(text.split("\n")).toEqual([
      "ep-42 已寫進發行清單，還沒上官網。",
      "請一起提交：data/official-release.json、data/official-release-assets.json、data/episode-themes.ts（這次檢查算進了這些還沒提交的改動）。",
      "合併進 main 後，由負責人把 release 快轉到那個 commit。15 分鐘的 Apple sync 只更新 main，不會更新官網。",
    ]);
  });

  it("下架的檢查結果用「另外：」開頭，先推下架、再處理別集，並預告 CI 會紅", () => {
    const failed = formatRevokeQuality(
      { ok: true, result: result({ storyCount: 40, targetSlug: null, otherIssues: [themeMissing] }) },
      "ep-41",
    );
    expect(failed.startsWith("另外：官網清單剩下的 40 集裡，ep-30 有 1 個問題。")).toBe(true);
    expect(failed).toContain("這不影響下架，請先把下架推出去");
    expect(failed).toContain("下一步：");
    expect(failed).toContain("由負責人 bypass CI 合併");
    expect(failed).not.toContain("已完成");

    expect(formatRevokeQuality({ ok: true, result: result({ storyCount: 40, targetSlug: null }) }, "ep-41")).toBe(
      "另外：官網清單剩下的 40 集內容檢查通過。",
    );
    expect(formatRevokeQuality({ ok: false, reason: "EACCES: denied", kind: "EACCES" }, "ep-41")).toBe(
      "另外：內容檢查沒跑完（EACCES: denied）。ep-41 照樣從清單拿下了，qualityCheck 記成 not-run（沒檢查）。",
    );
  });

  it("守門測試失敗時說怎麼修，也說不能手改清單讓它變綠", () => {
    const text = formatGuardFailure(result({ targetSlug: null, otherIssues: [themeMissing] }));
    expect(text).toContain("[ep-30]");
    expect(text).toContain("下一步：");
    expect(text).toContain("由負責人決定");
    expect(text).toContain("不要手改 data/official-release.json（qualityCheck、stories）");
  });
});

describe("release:revoke 的退路", () => {
  it("檢查模組載入失敗時寫的 command 和共用常數一致", () => {
    const source = readFileSync(join(process.cwd(), "scripts/release-revoke.ts"), "utf8");
    expect(source).toContain(`command: "${RELEASE_QUALITY_COMMAND}"`);
  });
});
