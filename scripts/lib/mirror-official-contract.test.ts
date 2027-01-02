import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load as parseYaml } from "js-yaml";
import { expect, it } from "vitest";

type Workflow = {
  on: { push?: { branches?: string[] }; workflow_dispatch?: unknown };
  jobs: Record<string, { if?: string; environment?: string; steps: { run?: string }[] }>;
};

/** 官網只認鏡像的 release：別的分支推得進去，就等於跳過發行 PR 直接上官網。 */
it("mirror-official 只同步 release，而且不強制覆蓋", () => {
  const { on, jobs } = parseYaml(
    readFileSync(join(process.cwd(), ".github/workflows/mirror-official.yml"), "utf8"),
  ) as Workflow;
  expect(Object.keys(on).sort()).toEqual(["push", "workflow_dispatch"]);
  expect(on.push).toEqual({ branches: ["release"] });
  expect(Object.keys(jobs)).toEqual(["mirror"]);
  expect(jobs.mirror?.if).toBe("github.ref == 'refs/heads/release'");
  expect(jobs.mirror?.environment).toBe("official-mirror");
  const pushes = jobs.mirror?.steps
    .flatMap((step) => step.run?.split("\n") ?? [])
    .filter((line) => /\bgit\b.*\bpush\b/.test(line));
  // 整行比對：多了 --force、換了分支都會紅。
  expect(pushes).toEqual(['git -C "$RUNNER_TEMP/src" push "$MIRROR" "$GITHUB_SHA:refs/heads/release"']);
});
