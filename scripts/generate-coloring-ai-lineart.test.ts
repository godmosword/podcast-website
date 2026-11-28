import { describe, expect, test } from "vitest";
import {
  containedFile,
  parseLineartArgs,
  runDirFor,
} from "./generate-coloring-ai-lineart";

describe("著色線稿生圖閘門", () => {
  test("run-id 不能是路徑", () => {
    expect(() => runDirFor("../tmp")).toThrow(/格式無效/);
    expect(() => runDirFor("/tmp/out")).toThrow(/格式無效/);
    expect(() => runDirFor("..")).toThrow(/格式無效/);
    expect(runDirFor("2026-11-28T11-16-10-675Z")).toMatch(
      /public\/\.coloring-staging\/2026-11-28T11-16-10-675Z$/,
    );
  });

  test("manifest 檔名不能跳出 run 目錄", () => {
    expect(() => containedFile("/tmp/run", "../../.env.local")).toThrow(/路徑/);
    expect(() => containedFile("/tmp/run", "/etc/passwd")).toThrow(/路徑/);
    expect(containedFile("/tmp/run", "char-小紅賽車.line.png")).toBe(
      "/tmp/run/char-小紅賽車.line.png",
    );
  });

  test("--dry-run 只列出頁面，--approve 必須帶合法 run 與已知頁", () => {
    expect(parseLineartArgs(["--dry-run", "--only", "char-小紅賽車"])).toEqual({
      mode: "dry-run",
      ids: ["char-小紅賽車"],
      run: null,
    });
    expect(parseLineartArgs(["--dry-run", "--all"]).mode).toBe("dry-run");
    expect(parseLineartArgs(["--dry-run", "--all"]).ids.length).toBeGreaterThan(1);
    expect(() => parseLineartArgs(["--foo"])).toThrow(/不認得的參數/);
    expect(() => parseLineartArgs(["--dry-run", "--approve", "char-小紅賽車", "--run", "abc"])).toThrow(
      /不能一起用/,
    );
    expect(() => parseLineartArgs(["--approve", "char-小紅賽車"])).toThrow(/必須帶 --run/);
    expect(() => parseLineartArgs(["--approve", "../../outside", "--run", "abc"])).toThrow(/未知的著色頁/);
    expect(() => parseLineartArgs(["--regate", "--run", "/tmp/out"])).toThrow(/格式無效/);
    expect(() => parseLineartArgs(["--regate", "--run", ".."])).toThrow(/格式無效/);
  });
});
