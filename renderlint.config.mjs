/**
 * renderlint 試用（@yitec/renderlint，只放 devDependencies）。
 *
 * 不要跑 `renderlint init`：它會把檢查接到 `build`、改 AGENTS.md，並裝上會擋下 agent 的 hook。
 * 這個檔只給 `npm run lint:render`。該指令先 `next build`，再由 renderlint 啟動 `next start`。
 * 頁面程式不 import 這個套件，所以它不會進正式 bundle，也不進 CI。
 *
 * 對照 docs/VISUAL-ACCEPTANCE.md：
 * - contrastLevel "AA"：一般文字至少 4.5:1；大字（≥18.66px 粗體或 24px）至少 3:1。
 * - minTapTarget 48：兒童可點目標。全站地板仍是 44px；窄於 360px 的遊戲抬頭、
 *   寬度 <340px 的著色色票等例外見 docs/STYLE-BIBLE.md。這裡用 48 當門檻，
 *   所以那些 44px 的合法例外也會被列出，不代表這一輪都要改。
 *
 * 320 / 768 / 1280 對應窄手機、平板、桌面。預設 sweep 也會從 320 再掃一輪版面規則。
 * crawl 與 routes 關掉，只查下面這些主路徑。
 */

const config = {
  serve: "npm run start -- --hostname 127.0.0.1 --port 4319",
  url: "http://127.0.0.1:4319",
  pages: [
    "/",
    "/stories",
    "/story/ep-1",
    "/characters",
    "/about",
    "/subscribe",
    "/legal",
    "/feedback",
  ],
  crawl: false,
  routes: false,
  viewports: [320, 768, 1280],
  colorSchemes: ["light"],
  contrastLevel: "AA",
  minTapTarget: 48,
  rules: {
    contrast: "error",
    "tap-target": "error",
  },
  serverTimeout: 120000,
  timeout: 90000,
  concurrency: 2,
};

export default config;
