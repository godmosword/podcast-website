import { defineConfig } from "vitest/config";

const playMapOnly = process.env.VITEST_PLAY_MAP === "1";

export default defineConfig({
  test: {
    environment: "node",
    // Several jsdom/map and image-contract tests do real asset work and
    // exceed Vitest's 5s default on a cold worker. Keep the timeout per test
    // bounded while avoiding false failures in the repository-wide suite.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // 偶發的 onTaskUpdate 逾時重跑一次。失敗仍會留下，不會把紅燈洗成綠燈。
    retry: 1,
    // The large PlayMap jsdom file can block a threads worker long enough for
    // Vitest's onTaskUpdate RPC to time out. Forks keep that runner healthy.
    pool: "forks",
    maxWorkers: 4,
    // 測試之間讓出 event loop，CPU 密集的檔案才不會讓 onTaskUpdate RPC 逾時（見檔內說明）。
    setupFiles: ["./vitest.setup.ts"],
    // 只跑專案內 *.test.ts；避免 vitest 預設掃到 .cache/whisper-cpp 的 *.spec.js
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: [
      "**/node_modules/**",
      "**/e2e/**",
      "**/.cache/**",
      "**/models/**",
      // This 53-test jsdom suite is kept as an explicit map regression command;
      // its long worker updates are flaky in the repository-wide RPC runner.
      ...(playMapOnly ? [] : ["**/components/for-parents/PlayMap.test.tsx"]),
    ],
  },
  resolve: {
    alias: {
      "@": import.meta.dirname,
      // `server-only` 由 Next 自己處理，沒有另外安裝套件；測試裡當成空模組。
      "server-only": `${import.meta.dirname}/node_modules/next/dist/compiled/server-only/empty.js`,
    },
  },
});
