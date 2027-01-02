# 《車車遊樂園》英文版 `/en` Overall Plan v2.2

- 日期：2026-12-22（台北時間），取代同日的 v2.1
- 對照版本：`godmosword/podcast-website` `main` `2d1a13a`
- 正式站：`https://carcarplayground.com`（Vercel `podcast-website-official`，`release` 分支，`npm run build:official`）
- 定位：給**海外華語／雙語家庭**。沿用中文 Podcast 原音與中文字幕，讀懂整站後以自然英文重寫網頁文案與家長導讀。
- 狀態：**Approved（2026-12-22）**。三審完成，必改項已併入，決定全部拍板。M2a、M2b、M2c 已完成；附錄 B 文案負責人 2026-12-29 決定不先看稿。M2b 與 M2c 合成一個 PR。

---

## 一、已拍板決策

1. **受眾與音檔**：海外華語／雙語家庭，中文收聽無礙。沿用 `public/stories/ep-N/` 的音檔與插圖，不搬移、不複製、不重錄。
2. **內容原則**：讀懂每頁與每集用途後以自然英文重寫，不逐字翻譯。
3. **角色英文名**：羅馬拼音＋英文車種（例：`Lingling the Street Sweeper`），卡片並列中文圖鑑名（例：`Lingling 鈴鈴`）。兩個例外：
   - 小紅豆金龜車叫 **`Little Red Bean`**，不用 `Dudu`。
   - 噗噗豬叫 **`Puffy`**，不用 `Pupu`。
   - 原因：`Dudu`、`Pupu` 聽起來像英文幼兒說的「便便」。完整定名表見附錄 A。
4. **播放頁**：不做英文字幕。沿用中文原音與中文字幕，只把播放器按鈕與 `aria-label` 改成英文。
5. **首次正式上線範圍**：Phase 1 頁面＋**16 集**。
   - 試點 5 集：`ep-4`、`6`、`8`、`27`、`42`，先在預覽環境驗證。
   - 第一批 11 集：`ep-1`、`2`、`3`、`5`、`9`、`14`、`15`、`16`、`19`、`24`、`29`。
   - 其餘 27 集與之後的新集，等 M6 達標再開始分批補。沒達標就停在 16 集。（已改：2026-12-31 決定 45 集一次寫完，2027-01-01 決定不設門檻。）
   - **2026-12-31 負責人改決定**：看過 5 集試點後，全部集數（到 ep-45）一次寫完，先放實驗站。正式站上線幾集，M5 前再決定；下文提到「16 集」「其餘 27 集」的地方以這條為準。
6. **`<html lang>`**：用輕量 script 在 `/en` 切成 `en`，不搬動中文路由檔；另由伺服器輸出 `lang="en"` 容器，不靠 JS 也正確（4.3）。
7. **`/en` 首頁**：第一段 CTA 上方加一行可見短說明。首次上線只有前兩段，第三段（繪本）先不顯示，因為英文版還沒有繪本頁。
8. **隱私與條款**：先連到中文頁，連結標明 `(in Chinese)`，不擋上線。同時請適任人員判斷是否需要英文版；AI 不代寫法律文案，也不代判法規義務。
9. **發行開關**：`/en` 由 `EN_OFFICIAL_ENABLED` 控制。沒打開之前，正式站完全看不到英文版，`/en` 網址會轉到對應的中文頁（4.6）。
10. **`English` 入口**：中文版只放在選單抽屜第一列。頂欄與頁尾不放（4.5）。**2027-01-01 負責人改定**：改成中英切換膠囊，≥768 放頂欄、手機放抽屜最上面，規格見 `DESIGN.md`；4.5 與附錄裡「只放抽屜」的寫法以這條為準。

---

## 二、現況盤點基準

- **集數**：43 集。EP1–6 在 `data/stories.ts`，EP7–43 在 `data/apple-synced.json`，核准清單 `data/official-release.json` 共 43 集。
- **音檔與中文字幕**：43 集全齊。`data/scenes/` 有 27 集；缺的 16 集（`ep-25`～`28`、`31`、`33`～`43`）只有封面圖。
- **角色**：`data/characters.json` 35 個，圖鑑名稱與個性在 `data/characters.ts`。
- **角色出場資料有缺**：14 集沒有任何角色（`ep-25`、`26`、`31`～`38`、`40`～`43`）。另外 `ep-4` 缺阿樂、`ep-9` 缺小藍、`ep-27` 缺點點。
- **路由**：Next.js 16.4.6 App Router，37 個公開頁面，sitemap 240 筆，其中 `/for-parents/*` 130 筆。
- **篩選**：7 個主題（`data/episode-themes.ts`）、17 種車種。`?tag=生活好習慣` 可直接沿用。
- **發行方式**：實驗站追 `main`，正式站追 `release`。`release` 每次帶上整個 `main`，中文新集約每週一集。

### 必須先修的既有行為

以下是在暫存副本加上最小 `/en` 路由後，用瀏覽器實測的結果：

| 現象 | 原因 |
|---|---|
| `/en/story/ep-4/play` 的關閉鈕被導覽列蓋住，按不到 | `lib/is-story-play-route.ts:3` 只認 `^/story/` |
| `/en/stories` 選主題後跳到 `/?tag=生活好習慣`（中文首頁） | `components/StoryFilter.tsx:48` 只認 `/stories` 與 `/picture-books` |
| `/en` 的原始 HTML 是 `lang="zh-Hant"`，標題尾巴是「· 車車遊樂園」 | 根 `app/layout.tsx` 寫死 |
| `/en/nope` 顯示中文 404 | 只有 `app/en/not-found.tsx` 接不到不存在的網址 |
| 實驗站固定網址的 `/en` 會 308 到正式網域 | `lib/lab-production-redirects.ts` 的規則 |

三審另外從程式碼查到，照原寫法會出錯的三處：

| 會發生什麼 | 原因 |
|---|---|
| 在中文站收藏過沒有英文的集數，`/en/stories` 會出現中文卡片，點進去是 404 | `components/FavoritesSection.tsx` 在瀏覽器端直接查中文全集 |
| 中文頁會下載整份英文稿，開關關著也一樣 | `FavoritesSection` 與 `lib/character-catalog.ts` 在 client 端 import `data/content` |
| 英文單集頁的 `Home` 也被標成目前頁 | `SiteNavBar.tsx` 的 `matchesPath` 用前綴比對，`/en` 會命中 `/en/story/*` |

---

## 三、頁面範圍

### Phase 1（首次上線）

| 路由 | 內容 |
|---|---|
| `/en` | 沿用 `LandingHub` 的前兩段大圖；第一段加一行可見英文說明；不掛 3D 開場 |
| `/en/stories` | 英文故事列表＋主題／車種篩選，只列有英文的集數 |
| `/en/story/[slug]` | 英文標題、About this story、故事大綱或重點場景、出場角色、Talk about it together |
| `/en/story/[slug]/play` | 中文原音、原插圖、原中文字幕；播放器 UI 改英文 |
| `/en/characters` | 35 角色英文圖鑑，中英名並列、英文個性介紹、有英文版的出場集數 |
| `/en/about` | 馬米的信＋家長 FAQ（新增 `Is Car Car Playground in English?`） |
| 共用 | 英文頂欄、選單抽屜、頁尾、404、錯誤頁 |

### Phase 2（M6 觀察後決定）

`/en/picture-books`、`/en/topic`、`/en/topic/[tag]`、`/en/vehicles/[vehicle]`、`/en/games` 與著色本、`/en/adventures`、`/en/feedback`。

### Phase 3（看流量再決定）

`candy-match`、`dino-sushi`、`orange-express` 遊戲內文字。

### 不做

- `/for-parents/*`、`/newsletter`、`/subscribe`、`/feed.xml` 的英文版
- 英文配音與英文字幕
- `/legal`、`/privacy` 的英文版（依決策 8，除非適任人員判斷需要）
- 完播事件加語系欄位（隱私頁寫明「只記集數編號與天數區間」，加欄位就得先改隱私頁）

---

## 四、技術與資料架構

### 4.1 路由

- 新增獨立 `app/en/`，沿用 `ep-N` slug。檔案含 `layout.tsx`、`not-found.tsx`、`error.tsx`，以及只呼叫 `notFound()` 的 `[...rest]/page.tsx`（沒有它，不存在的英文網址會顯示中文 404）。
- 中文路由的網址、版面與文案不變。只允許增加 `alternates.languages`，以及抽屜裡的 `English` 入口。
- 語言切換的對應：

| 目前頁面 | 切換後 |
|---|---|
| `/`、`/stories`、`/characters`、`/about` | 對應的 `/en` 頁 |
| `/story/ep-N`，有英文 | `/en/story/ep-N` |
| `/story/ep-N`，沒有英文 | `/en/stories` |
| 其他中文頁 | `/en` |
| `/en`、`/en/stories`、`/en/characters`、`/en/about`、`/en/story/ep-N` | 對應的中文頁 |
| 不認得的 `/en` 路徑 | `/` |

切換只對應路徑，不帶篩選參數。語言連結用一般 `<a hreflang lang>` 整頁載入，不走站內換頁，避免被點的連結隨導覽列重繪而遺失焦點。

### 4.2 語系工具與共用元件

- 新增 `lib/i18n/locale.ts`：`localeFromPath(pathname)` 與 `localePath(locale, path)`。站內連結一律經過 `localePath`。
- 新增 `lib/i18n/zh.ts`、`lib/i18n/en.ts`：按鈕、篩選器、播放器控制項字典。
- `app/en/layout.tsx` 掛 `LocaleProvider`，英文字典由這裡傳入，中文頁的 client 元件不 import 它。Client 元件用 context 取語系，預設 `zh`；Server 元件用明確的 `locale` 參數。
- `SiteNavBar` 與「跳到主內容」在根 `app/layout.tsx`，在 `/en` 的 layout 之外，改由 `usePathname()` 判斷語系，並在自己的外層標 `lang="en"`。`SiteNavBar` 內部自己包一層 `LocaleProvider`，裡面的日夜切換才拿得到英文；導覽列只帶自己用的少量英文字串。
- 有英文版的 slug 清單由根 layout 以參數傳給 `SiteNavBar`，只傳 slug，不傳文案。
- 必改的路由判斷，都要補單元測試：`isStoryPlayRoute`、`StoryFilter` 的 `filterBase`、`SiteNavBar` 的 `onLandingHome`，以及 `Home` 只在 `pathname === "/en"` 時標 `aria-current`。
- 必改的寫死連結：`StoryEndScreen.tsx`、`StoryCard.tsx`、`LatestHero.tsx`、`CharacterCastBar.tsx`、`CharacterEpisodeSelect.tsx`、`AboutParentFaq.tsx`、`SiteFooter.tsx`、`FavoritesSection.tsx`、`lib/share-story.ts`、`data/landing-segments.ts`（CTA）、`lib/for-parents.ts`（About 推薦集會取到全部中文集）。
- `lib/character-catalog.ts` 會去掉空白並截成 10 字，英文標題會變成 `LinglingKe`。英文版用完整標題，不走這個函式。
- `FilterSelect.tsx` 的 `aria-label` 蓋掉了目前選項，讀屏聽不到選了什麼。英文版改成 `Vehicle: {目前選項}`、`Theme: {目前選項}`。
- 這些在 `/en` 不顯示：樂園地圖徽章（`ZoneBadge` → `/adventures`）、字幕對時工具、頁尾「節目數據」、品牌大圖下方的三個表單按鈕（合作聯繫、許願投稿、留言給我）。
- 角色卡的出場故事下拉要繼承品牌字型。現在英文字會落到系統字型，和旁邊的 `See EP 1` 不一致。車種固定自成一行；現在短名字會讓車種接在名字後面，長名字才換行。

Phase 1 會用到的共用元件約有 40 個含中文字串或寫死路徑，所以這一步獨立成一個 PR（M2a）。

### 4.3 語言標記與標題

- 根 `app/layout.tsx` 加 inline script，`/en` 開頭時把 `<html lang>` 設為 `en`；站內換頁由 client effect 更新，離開 `/en` 時還原 `zh-Hant`。
- `app/en/layout.tsx` 外層輸出 `<div lang="en">`。
- `aria-label`、圖片 alt、`title` 一律只用英文名，因為屬性裡的中文沒辦法標語言。
- 英文頁裡的中文（字幕、中文角色名、「中文」連結、404 內文的「中文」）標 `lang="zh-Hant"`，否則螢幕閱讀器會用英文語音念中文。並列的中文角色名另加 `white-space: nowrap`，手機上才不會斷成「暖暖老／師」。
- 標題 template 為 `%s · Car Car Playground`；首頁用 `title.absolute`。各頁標題本身不再帶站名。

### 4.4 資料層

- `data/en/site.ts`：首頁、About、導覽列、頁尾文案。
- `data/en/characters.ts`：35 個角色的英文名、並列名、個性介紹。
- `data/en/stories.ts`：各集標題、副標、卡片一句說明、導讀、提問、大綱或重點場景；選填親子小活動與家長指引。**寫進這個檔就代表已審**，草稿不放進來。
- `data/en/release.ts`：發行開關。
- **`englishStories()`**＝`getStories()` 與 `data/en/stories.ts` 的交集，是 `/en` 唯一的故事來源。列表、篩選選項、集數文字、相關故事、下一集、角色出場集數、sitemap、hreflang 都只用它。
  - 沒有英文的集數，`/en/story/ep-N` 回 404。
  - 篩選器只列目前有故事的主題與車種。
  - 角色圖鑑列出已有英文的角色，首次上線是 35 位；沒有英文集數的角色不顯示集數選單。之後新增的中文角色要在同一個 PR 補英文（2027-01-01 起），不再略過。原規則：先略過，不擋中文上架。
- `data/en/stories.ts` 標 `server-only`，任何 client 元件 import 它就 build 失敗。收藏區與角色出場選單改由 Server 傳入精簡清單（slug、集數、英文標題），收藏區只顯示有英文的集數。
- **英文過期要有人知道**：每集英文記下審稿當時的中文標題與字幕雜湊。中文之後改過就列出該集，要在同一個 PR 重看英文（2027-01-01 起）。`ep-15`、`ep-16` 正排著重聽改字幕，兩集都在第一批。
- 每集英文自帶審定日期，sitemap 的 `lastmod` 用它。`/en` 的固定頁加進 `scripts/generate-page-freshness.ts` 的來源表。
- 角色出場資料補在中文來源 `data/characters.json`，不在英文資料另寫名單。中文頁會一起變完整。
- 親子小活動與家長指引目前只有 `ep-1`、`ep-5` 有。英文還沒寫時，這兩塊在 `/en` 不顯示，不會露出中文。
- 圖、音檔與播放頁的離線快取沿用。離線時 `sw.js` 目前一律退回中文首頁，改成 `/en` 頁優先退回 `/en`；不升 `CACHE_NAME`。

### 4.5 導覽列與頁尾

- `/en` 頂欄只有品牌名、`Home`、`Stories`、`中文` 與選單鈕。頻道、社群、留言不放頂欄；收聽平台與社群連結在頁尾。設計審同意這個組合。
- `/en` 抽屜順序：`中文` → `All Stories` → `Characters` → `About` → 日夜切換。兩個版本的語言列都在第一列；中文版那一列做成靠右小列（高 44px），避免孩子誤點。
- 窄螢幕：手機上品牌名會收成車子圖示，沿用現有做法。`/en` 的收合門檻由 420px 提高到 480px，360px 以下改用 `space-between`，項目間距維持 8px 以上。
- M3 要請家長從中文首頁自己找到英文版。多數人找不到，就把入口加進頁尾。
- 中文版的 `English` 入口只放抽屜第一列。抽屜連結常駐在 HTML 裡，不打開選單也存在。
- 不放頁尾與頂欄的原因：視覺基準是整頁截圖，頁尾出現在其中至少 7 頁，改了約有 28 張要重拍；只改抽屜是 2 張。

### 4.6 發行開關

`data/en/release.ts` 放 `EN_OFFICIAL_ENABLED = false`。「英文版是否輸出」＝不是正式版，或開關已打開。

| 狀態 | 正式站 | 實驗站 |
|---|---|---|
| `false` | `release-prune` 刪掉 `app/en`；`/en/*` 用 307 轉到對應的中文頁；sitemap、hreflang、語言入口都不輸出 | `/en` 可看 |
| `true` | 全部輸出，拿掉 307 | `/en` 可看 |

- **開關關閉時用 307**：從 M2a 起就這樣，所以回滾走的是上線前已經測過的路。沒有這條轉址，正式站的中文 404 頁會配上英文導覽列，因為導覽列是看網址判斷語系。
- **實驗站的 `/en` 不轉址**：`en` 放進 `LAB_REDIRECT_EXCLUDED_ROOTS`，和開關脫鉤，M6 結束前不動。308 會被瀏覽器長期記住，太早開的話，回滾後去過的人仍會被帶走。

正式上線就是把開關改成 `true` 的那一個 PR。

### 4.7 SEO 與分享

- 每個 `/en` 頁有自指 `canonical`。播放頁維持 `noindex`，canonical 指回 `/en/story/[slug]`。
- hreflang 必須雙向：中英成對頁面互指 `zh-Hant`、`en`，`x-default` 指中文。中文頁只在英文版有輸出、且該頁有英文版時才加。
- `app/sitemap.ts` 加入 4 個固定頁與 `englishStories()`。16 集時是 20 筆。
- `pageSocialMetadata` 的 `zh_TW`、`lib/json-ld.ts` 的 `zh-Hant` 改成可帶語系。英文網頁的 `inLanguage` 是 `en`；音檔與 PodcastEpisode 仍是中文。
- 英文單集的分享圖直接用封面 `/stories/ep-N/01.jpg`，因為動態分享圖會畫中文標題。首頁沿用 `og-home-v2.jpg`（圖上沒有文字）。
- 複製連結與 LINE 分享用 `/en/story/...` 和英文標題。

---

## 五、里程碑

整案屬 **L3**（跨模組、涉及發行）。M2 拆成 3 個 PR，依序合併。發行開關一定要在 M2a 先進 `main`：`app/en/` 一旦合併，下一次中文發行就會把它帶上正式站（12 月 13 日到 20 日就從 `main` 發行了 6 次）。

| 階段 | 內容 | 驗收標準 |
|---|---|---|
| **M1.5 定案** | 三審、所有決定、加入 `TODOS.md` 現役隊列 | 計畫標為 Approved（已完成） |
| **M2a 開關與語系基礎** | `EN_OFFICIAL_ENABLED=false`、prune、307、實驗站轉址排除；`lib/i18n/*`、`localePath`、路由判斷；`englishStories()` 的型別、函式與空資料；共用元件接語系；CI 的官網版檢查 | 既有測試全過；中文視覺基準零差異；開關兩種狀態的 sitemap、metadata、轉址都有單元測試；共用元件以 `en` render 時沒有非預期中文，站內連結都以 `/en` 開頭 |
| **M2b 英文頁面** | 附錄 B 文案先由負責人看過；`app/en/` 全部 Phase 1 路由、`data/en/*` 內容、`ep-4`／`27`／`42` 角色資料、英文 e2e、`/en` 視覺基準與幾何測試 | 開關關閉時，官網版 build 沒有任何 `/en` 頁面；第六節的英文檢查通過；`/en` 除字幕、中文角色名、品牌聲明、「中文」連結外沒有中文 |
| **M2c 入口與 SEO** | 抽屜語言入口、hreflang、sitemap、分享與 JSON-LD | 開關關閉時，官網版 build 也沒有任何 `/en` 連結、hreflang 或 sitemap 項目 |
| **M3 預覽驗證** | 試點 5 集，手機與桌機實測。**只用分支預覽或單次部署網址**：實驗站固定網址的中文頁會 308 到正式站，按「中文」就回不來 | 先確認家長免登入打得開；瀏覽、篩選、播放、關閉、切換語言都正常；2–3 位海外家長試用過，並試過從中文首頁找英文版 |
| **M4a 第一批 11 集** | 見附錄 C。寫稿只需要 M2b 的資料格式，可和 M3 同時進行；同時補 `ep-9` 角色資料，以及 `ep-1`、`ep-5` 的英文親子小活動與家長指引 | 每集對照完整字幕審過；7 個主題各至少 2 集 |
| **M5 正式上線** | 開關改 `true`，合併後推 `release`；提交 sitemap | 正式網域 `/en` 正常；canonical、雙向 hreflang、sitemap 都在正式網域驗過 |
| **M6 觀察 4 週** | 自 M5 起算，看下列三個數字，不設門檻（2027-01-01 負責人決定） | 由負責人看過數字後決定是否進 Phase 2，以及何時讓實驗站的 `/en` 轉到正式站 |
| **M4b 其餘集數** | 2026-12-31 已提前寫完到 ep-45；之後的新集另外補 | 和中文新集同一次發行上官網；缺英文時 `release:approve` 會擋（負責人 2027-01-01 決定） |

M3 的網址是 `noindex`，canonical 也不是正式網域，所以 SEO 只能等 M5 上線後再驗。

### M6 的判斷指標

用 Vercel Analytics 的頁面路徑統計，看三個數字。**2027-01-01 負責人決定不設門檻**，數字只供參考，不擋上線：

| 指標 | 算法 |
|---|---|
| `/en` 每週訪客 | `/en` 開頭路徑的訪客數 |
| 進入播放的比例 | `/en/story/*/play` 瀏覽 ÷ `/en/story/*` 單集頁瀏覽 |
| 瀏覽深度 | `/en` 瀏覽數 ÷ 訪客數 |

---

## 六、檢查

### PR 必過（CI 會擋）

- 既有的 lint、typecheck、`npm test`、build、public e2e。
- 英文資料檢查寫成 vitest（`data/en/*.test.ts`）；`npm run verify:en` 只是單獨執行的捷徑。CI 不跑 `npm run check`，只加 script 擋不住 PR。
  - **有英文條目但欄位不完整：失敗。**
  - **整集還沒寫：同步時只列 warn，上官網時擋。** 2027-01-01 負責人決定新內容中英同步推出，取代原本的「英文進度不擋中文上架」。
  - 角色是人寫的，缺英文條目就失敗（2027-01-01 起，原本只列清單）。
  - slug 都存在於 `getStories()`。
- **官網版 build 固定檢查開關關閉的狀態**：現在 CI 只 build 預設版，英文永遠是開的，漏判開關不會被發現。在既有的 `build-and-public-e2e` 裡用暫存副本跑 `build:official`，掃產物不得出現 `/en` 連結；另開 job 不是必過項，擋不住 PR。
- `app/en` 以外的檔案（含測試）不得 import `@/app/en`，否則刪掉 `app/en` 後型別檢查失敗，中文發行會一起卡住。
- `verify:geo-live` 依開關檢查正式站：關閉時 `/en` 是 307，打開時是 200。
- `/en`、`/en/stories`、`/en/story/ep-4`、`/en/characters`、`/en/about` 加進 `e2e/public-smoke.spec.ts` 與 `e2e/public-a11y.spec.ts`。
- 新增 e2e，都寫在 `public-smoke.spec.ts`（CI 只跑指定的檔案，另開新檔不會執行）：
  1. 英文播放頁的關閉鈕點得到。
  2. `/en/stories` 選篩選後仍在 `/en/stories`。
  3. 從 `/en` 走站內連結，只有「中文」、條款與中文逐字稿連結會離開 `/en`。
  4. 先塞一集沒有英文的收藏，`/en/stories` 不會出現它。
  5. 320、390、480、980 四種寬度：頂欄不重疊、觸控至少 44px、沒有橫向捲動、首頁短說明最多 2 行。

### 本機檢查

- **視覺基準只能在 Mac 上跑**：`npm run test:visual:trusted`。中文頁在 M2a、M2b 應零差異；M2c 只有抽屜 2 張會變，逐張目檢後一起提交。
- **M2b 新增 `/en` 的基準圖**：首頁、列表、`ep-4`、角色、播放器、抽屜，寬 390，日夜各一；首頁另加寬 320。首頁短說明是小字，要實測對比達 4.5:1，現有遮罩是照大字的 3:1 設計的。
- 動到 `app/`、`components/` 時，pre-push 會要求基準圖有變更。確認零差異後才用 `SKIP_VISUAL_GATE=1`，並在 PR 寫明理由。
- `npm run build:official` 會從工作目錄刪檔，請在另一個 worktree 跑。開關 `false` 與 `true` 各跑一次。
- M5 前跑一次完整 `npm run check`。

---

## 七、風險與回滾

| 風險 | 處理 |
|---|---|
| 半成品隨中文新集上正式站 | 發行開關預設 `false`，在 `app/en/` 之前先合併（M2a）；CI 每次都檢查官網版 |
| 共用元件改動影響中文頁 | M2a 獨立 PR，不含任何英文頁；中文測試與視覺基準零差異才合併 |
| 轉址被瀏覽器記住，回滾後仍把人帶走 | 實驗站的 `/en` 在 M6 結束前不轉址；正式站關閉時用 307，不用 308 |
| 中文改了，英文沒跟著改 | 字幕雜湊不符就列出，已上官網的集會讓測試紅，要在同一個 PR 重看英文 |
| 審稿成本先花完才看到數據 | 已不適用：45 集都已寫完，負責人決定不設門檻 |
| 新集同步被英文檢查擋住 | 同步到實驗站時缺英文只列 warn；只有上官網那一關會擋 |
| 英文導讀與劇情不符 | 每集對照完整字幕，由負責人審過才寫進 `data/en/stories.ts` |
| 隱私條款只有中文，而 `/en` 同樣會跑 Vercel Analytics 與 Sentry | 連結標明 `(in Chinese)`；2027-01-01 負責人決定不另外處理 |

**回滾分兩種：**

- **英文內容或英文頁出問題**：`EN_OFFICIAL_ENABLED` 改回 `false` 後重新發行。已分享或被收錄的 `/en` 網址會用 307 轉到對應的中文頁。
- **共用元件改壞中文頁**（M2a 影響約 40 個元件）：關開關沒有用，要 revert 該 PR。用 Vercel Instant Rollback 應急的話，之後的新部署不會自動上線，要記得 Undo Rollback，否則會卡住下一次中文發行。

---

## 八、審查狀態與待辦

| 項目 | 狀態 |
|---|---|
| 決策（第一節） | 已拍板，2026-12-22（含三審後的 4 項） |
| 工程審 | 完成，2026-12-22：修改後可核准，必改 6 項已併入 |
| 對抗審 | 完成，2026-12-22：修改後可核准，必改 6 項已併入 |
| 設計審 | 完成，2026-12-22：修改後可核准，必改 5 項已併入 |
| `TODOS.md` 加入現役隊列 | 完成 |
| 附錄 A、E 文案 | 已審，2026-12-22；三審後的 8 處小改也已同意並寫入 |
| 附錄 B 文案（About、列表、5 集試點） | 負責人 2026-12-29 決定不先看稿，直接製作 |
| 中文站 `ep-1` 家長指引與劇情不符 | 已更正，`2d1a13a`（#422） |
| M6 三個門檻 | 2027-01-01 負責人決定不設 |
| 隱私條款是否需要英文版、`/en` 的 Google Analytics 是否先徵求同意 | 2027-01-01 負責人決定不處理，維持連到中文條款 |
| M3 海外家長試用 | 2027-01-01 負責人決定不做 |
| M5 正式上線 | 2027-01-01 負責人同意打開開關，和新頂欄同一次發行 |

### M5 前盤點（2027-01-01）

在暫存副本把 `EN_OFFICIAL_ENABLED` 改成 `true`，跑官網版 build 後逐頁檢查；repo 裡的開關沒有動。

| 檢查 | 結果 |
|---|---|
| sitemap 的英文網址 | 49 筆（4 個固定頁＋45 集），全部 200 |
| canonical、`zh-Hant`／`en`／`x-default` | 49 頁都正確，中英互指一致 |
| 分享圖、`og:locale`、結構化資料 | 都讀得到、格式正確 |
| 站內連結 | 沒有壞連結；`/privacy` 照舊轉到條款頁 |
| 第一屏播放鍵 | 45 集在 320×568、375×667、390×664 都看得到整顆 |
| 中文改過、英文沒跟上的集數 | 0 |
| 沒標語言的中文 | 8 種畫面、手機與桌機都沒有 |

這次補的：320px 手機從 `Everyday Habits` 進來時，第一張卡會超出第一屏，已修；關於頁「英文導讀陸續增加」改成依集數自動顯示。

盤點時還缺的 M3 家長試用與隱私負責人，負責人 2027-01-01 決定都不處理，直接上線（45 集一起、不設 M6 門檻）。

### 三審後的決定（2026-12-22）

1. 單集頁主按鈕用 `Listen in Mandarin`，按播放前就知道故事是中文。
2. 首頁第三段（繪本）首次上線不顯示。
3. 其餘 27 集等 M6 達標再開始。（已改，見 M4b 與 M6。）
4. 已審文案的 8 處小改全部採用，已寫進附錄 A、E。

### 三審紀錄

| 審查 | 執行者 | 備註 |
|---|---|---|
| 工程審 | 獨立審查者，唯讀代跑 | 規定的 Codex 缺席：這次的雲端環境沒有安裝，也沒有金鑰 |
| 對抗審 | 獨立審查者，唯讀代跑 | 規定的 Grok 缺席，原因同上 |
| 設計審 | 規定的設計審查者，唯讀 | 看的是把英文套進現有頁面的截圖，不是成品 |

沒有採用的建議：`Listen next`／`Up next` 等其餘用詞統一。現在的 `Next: {title}` 和 `Listen next` 已經看得懂，不為了統一再動已審文案。

### 主要會動到的檔案

- 新增：`app/en/**`、`data/en/**`、`lib/i18n/**`
- 路由與連結：`lib/is-story-play-route.ts`、`components/StoryFilter.tsx`、`components/landing/SiteNavBar.tsx`、`components/SiteFooter.tsx`、4.2 列出的元件、`lib/share-story.ts`
- 根 layout：`app/layout.tsx`
- 三審新增：`components/FavoritesSection.tsx`、`components/FilterSelect.tsx`、`lib/character-catalog.ts`、`lib/for-parents.ts`、`data/landing-segments.ts`、`next.config.ts`（307）、`public/sw.js`、`scripts/generate-page-freshness.ts`、`scripts/verify-geo-live.ts`、`.github/workflows/ci.yml`
- 規範：`DESIGN.md` 要登記 `/en` 的例外。它規定首頁可見前景只留 CTA，也寫死了頂欄與抽屜的組成；`SiteNavBar.test.tsx` 的「抽屜首列為全部故事」要一起改
- 發行與 SEO：`scripts/lib/release-prune.ts`、`lib/lab-production-redirects.ts`、`app/sitemap.ts`、`lib/page-social-metadata.ts`、`lib/json-ld.ts`、有英文版的中文頁 metadata
- 資料：`data/characters.json`（只補 `alsoIn`）
- 測試：`e2e/public-smoke.spec.ts`、`e2e/public-a11y.spec.ts`、抽屜的 2 張視覺基準
- **不碰**：同步 workflow、`data/apple-synced.json`、`data/subtitles/`、`app/legal/`、`DISCLAIMER.md`、`data/official-release.json` 的 `stories` 與 `qualityCheck`

---

## 附錄 A：定名表、台灣詞彙、首頁／導覽／頁尾文案

### A1. 拼音規格

1. 用漢語拼音，不加聲調符號。
2. 疊字名（兩個字相同）連寫、不加連字號：Lingling、Duoduo、Dongdong、Mengmeng、Xiangxiang、Liangliang、Gaogao、Quanquan、Diandian、Penpen、Zhizhi、Nuannuan。
3. 兩個音節相接處是母音、容易被英文讀者拆錯時，加連字號：An-An（避免讀成 A-nan）。
4. 「阿」開頭的名字，「阿」與後字之間加連字號：A-Le、A-Ku、A-Ni。
5. 「小」開頭的名字，「小」與後字之間空一格：Xiao Hong、Xiao Ju、Xiao Nan、Xiao Fei、Xiao Rou、Xiao Chong、Xiao Lan。這和場景 prompt 既有寫法「Xiao Hong」一致。
6. 已有固定英文拼法的沿用：Bonbon、Mami、Watt。
7. 場景 prompt 裡 Duoduo 與 Duo Duo 混用，統一寫 Duoduo。
8. 例外：小紅豆金龜車與噗噗豬不用拼音，分別叫 Little Red Bean、Puffy（決策 3）。

### A2. 卡片並列格式

- 角色圖鑑卡片：英文名在前、中文圖鑑名在後，中間一個空格，例如 Lingling 鈴鈴。
- 內文第一次提到某角色時用完整寫法「英文名＋英文車種」，例如 Lingling the Street Sweeper；之後只寫英文名。
- 中文圖鑑名取自 data/characters.ts 的 shortName 規則（CATALOG_NAME_BY_ID 優先），下表「中文圖鑑名」欄即為卡片上目前顯示的中文。

### A3. 定名表

| # | id | 中文正式名 | 中文圖鑑名 | 英文名（完整寫法） | 卡片並列顯示 | 備註 |
|---|---|---|---|---|---|---|
| 1 | bong-bong | Bonbon | Bonbon | Bonbon | Bonbon | 主持人，小男孩；沿用原拼法 |
| 2 | mami | 馬米 | 馬米 | Mami | Mami 馬米 | 主持人；沿用原拼法 |
| 3 | ling-ling | 鈴鈴清潔車 | 鈴鈴 | Lingling the Street Sweeper | Lingling 鈴鈴 | |
| 4 | duo-duo | 恐龍車多多 | 多多 | Duoduo the Dinosaur Car | Duoduo 多多 | 造型是 T-rex 頭；統一 Duoduo 寫法 |
| 5 | an-an | 安安救護車 | 安安 | An-An the Ambulance | An-An 安安 | 依規則 3 加連字號 |
| 6 | xiao-hong | 小紅賽車 | 小紅 | Xiao Hong the Race Car | Xiao Hong 小紅 | |
| 7 | xiao-hong-dad | 紅爸 | 紅爸 | Papa Hong, Xiao Hong's Dad | Papa Hong 紅爸 | 稱謂類 |
| 8 | xiao-hong-baby | 小紅賽車年幼版 | 小小紅 | Baby Xiao Hong | Baby Xiao Hong 小小紅 | |
| 9 | lan-ba-shi | 藍色小巴士 | 小藍 | Xiao Lan the Blue Minibus | Xiao Lan 小藍 | 依規則 5 空一格 |
| 10 | huang-ji-cheng | 黃色計程車 | 阿樂 | A-Le the Taxi | A-Le 阿樂 | 別名有「阿樂」，圖鑑用此名 |
| 11 | monster-truck | 猛猛 | 猛猛 | Mengmeng the Monster Truck | Mengmeng 猛猛 | |
| 12 | dong-dong | 東東挖土機 | 東東 | Dongdong the Excavator | Dongdong 東東 | |
| 13 | diao-che | 吊車阿公 | 吊車阿公 | Grandpa Crane | Grandpa Crane 吊車阿公 | 稱謂類 |
| 14 | xiao-ju-hsr | 小橘高鐵 | 小橘 | Xiao Ju the High-Speed Train | Xiao Ju 小橘 | 台灣高鐵列車；和車種篩選同一種寫法 |
| 15 | xiao-nan | 小南 | 小南 | Xiao Nan the Metro Train | Xiao Nan 小南 | 捷運 |
| 16 | san-lun-che | 三輪車小捷 | 三輪車小捷 | Xiao Jie the Tricycle | Xiao Jie 三輪車小捷 | ep-44 起有名字；ep-6 音檔沒有念名字，內文仍寫 the Tricycle |
| 17 | xiang-xiang | 香香餐車 | 香香 | Xiangxiang the Food Truck | Xiangxiang 香香 | |
| 18 | watt | 沃特 | 沃特 | Watt the Little Robot | Watt 沃特 | 原本就是英文名 |
| 19 | xiao-fei | 小飛 | 小飛 | Xiao Fei the Drone | Xiao Fei 小飛 | |
| 20 | gao-gao | 高高摩天輪 | 高高 | Gaogao the Ferris Wheel | Gaogao 高高 | |
| 21 | xiao-rou | 小柔露營車 | 小柔 | Xiao Rou the Camper Van | Xiao Rou 小柔 | |
| 22 | xiao-chong | 小衝賽車 | 小衝 | Xiao Chong the Race Car | Xiao Chong 小衝 | |
| 23 | liang-liang | 亮亮警車 | 亮亮 | Liangliang the Police Car | Liangliang 亮亮 | |
| 24 | a-ku | 阿酷鑽地車 | 阿酷 | A-Ku the Drill Truck | A-Ku 阿酷 | |
| 25 | dudu | 小紅豆金龜車 | 小紅豆汽車 | Little Red Bean the Beetle | Little Red Bean 小紅豆汽車 | 直譯；43 集字幕都叫小紅豆，沒有叫嘟嘟。`id` 不變 |
| 26 | quan-quan | 消防車圈圈 | 圈圈 | Quanquan the Fire Truck | Quanquan 圈圈 | 雙胞胎哥哥 |
| 27 | dian-dian | 消防車點點 | 點點 | Diandian the Fire Truck | Diandian 點點 | 雙胞胎弟弟 |
| 28 | popcorn-truck | 老爺爺爆米花餐車 | 爆米花老爺爺 | Grandpa Popcorn | Grandpa Popcorn 爆米花老爺爺 | 稱謂類 |
| 29 | pen-pen | 消毒車噴噴 | 噴噴 | Penpen the Spray Truck | Penpen 噴噴 | |
| 30 | dirty-germs | 髒髒小怪獸 | 髒髒的小怪獸 | the Germy Little Monsters | Germy Little Monsters 髒髒的小怪獸 | 沒有人名，用描述性稱呼 |
| 31 | pu-pu-pig | 噗噗豬 | 噗噗豬 | Puffy the Pig Tour Car | Puffy 噗噗豬 | 豬造型的遊園車。`id` 不變 |
| 32 | nuan-nuan-turtle | 海龜老師暖暖 | 暖暖老師 | Teacher Nuannuan the Sea Turtle | Teacher Nuannuan 暖暖老師 | |
| 33 | a-ni | 水泥車阿尼 | 阿尼 | A-Ni the Cement Mixer | A-Ni 阿尼 | |
| 34 | zhi-zhi | 自動駕駛計程車知知 | 知知 | Zhizhi the Self-Driving Taxi | Zhizhi 知知 | |
| 35 | da-huang | 大黃 | 大黃 | Dahuang the Stake Truck | Dahuang 大黃 | |

repo 裡沒有「望望」，這張表不含望望。日後若加入，英文名可寫 Wangwang the Dinosaur Car，造型避開長頸龍。

### A4. 台灣文化與生活詞彙

原則：
1. 海外華語家庭多半知道這些詞的中文，英文導讀保留大家熟悉的專有名詞（Taipei 101），其餘用海外讀者看得懂的英文說法。
2. 第一次出現時可在括號補中文，例如 "the Hsuehshan Tunnel (雪山隧道)"，同一頁之後只用英文。
3. 節日寫國際通用名稱，台灣特有的習俗用一句話說明。
4. 拼音地名用台灣通行的拼法（Hsuehshan、Yilan），不用漢語拼音。

| 中文詞 | 出現集數（例） | 英文導讀寫法 | 範例句子 |
|---|---|---|---|
| 高鐵 | ep-7 | Taiwan's high-speed rail, or just "the high-speed train" | When Xiao Ju's high-speed train runs late, Bonbon and Mami learn to stay calm and find another way. |
| 捷運 | ep-7 | the Taipei Metro (MRT) | Xiao Nan is the Metro train who helps everyone change lines. |
| 雪山隧道 | ep-23、ep-25 | the Hsuehshan Tunnel, a long mountain tunnel on the way to Yilan | Xiao Hong drives through the Hsuehshan Tunnel for the first time and hears a mysterious voice. |
| 宜蘭 | ep-23、ep-29、ep-30 | Yilan, on Taiwan's east coast | |
| 宜蘭林場 | ep-29、ep-30 | the old forest railway park in Yilan | Dahuang has to carry six big logs to the forest railway park in Yilan. |
| 台北 101 | ep-20 | Taipei 101 | A-Ni helps with the Taipei 101 job and learns that every job matters. |
| 夜市 | 故事中常見 | a Taiwanese night market | |
| 便利商店 | 故事中常見 | a convenience store | |
| 端午節、粽子 | ep-10 | the Dragon Boat Festival; zongzi (sticky rice dumplings) | Xiangxiang's zongzi food truck rolls in for the Dragon Boat Festival. |
| 中秋節、烤肉、月餅 | ep-31 | the Mid-Autumn Festival; a barbecue; mooncakes | |
| 中元節 | ep-26 | the Ghost Festival, told here as a gentle story about sharing food | |
| 聖誕節 | ep-43 | Christmas | |
| 父親節 | ep-24 | Father's Day | |
| 幼兒園 | ep-27 | preschool | It's Little Red Bean's first day of preschool. |
| 小松（日本巨型挖土機） | ep-40 | Komatsu, the Japanese machinery maker | Dongdong meets a Komatsu excavator as tall as a three-story building. |
| 車車遊樂園 | 全站 | Car Car Playground | |
| 看圖聽故事 | 全站 | picture stories you can listen to | |

### A5. 原站首頁結構（對照用）

- app/page.tsx 只渲染 LandingHub。LandingHub 依 data/landing-segments.ts 直向排列 3 個全螢幕段落，最後接首頁版頁尾。
- 每段是一張背景大圖，下方一排按鈕：一個主要 CTA，加一個往下一段的圓形箭頭鈕（最後一段回到第一段）。
- 段落標題（h2）用 titleHidden 樣式，畫面上不顯示；首段另有一段 sr-only 網站導言，畫面上也不顯示。**畫面上實際看得到的文字只有 CTA 按鈕文字。**
- 三段內容：

| 段 | 隱藏標題 | 畫面 CTA | 連到 |
|---|---|---|---|
| 1 stories | 車車與遊樂園的故事 | 車車遊樂園的故事 | /stories |
| 2 health | 陪孩子建立好習慣 | 好習慣故事 | /stories?tag=生活好習慣 |
| 3 picture-books | 聽聽看繪本 | 看繪本故事 | /picture-books |

- 三段都沒有設定 playCta，所以首頁目前沒有「播放」按鈕。
- 英文首頁不掛 3D 開場覆蓋層。
- 第一段可見短說明用 `LandingSegment` 既有的 `subtitle` 欄位，位置就在 CTA 上方，不必新增版面。

### A6. `/en` 首頁文案

**Meta**
- Title: Car Car Playground · Mandarin Car Stories for Kids
- Description: Original Mandarin car stories from Taiwan for kids ages 3–7. Listen to the original Chinese audio, with English guides for parents.

**隱藏 h1（sr-only）**
Car Car Playground: Mandarin Car Stories for Kids

**sr-only 網站導言**
Car Car Playground is a Mandarin-language children's podcast and picture-story site made in Taiwan by Bonbon and Mami, for kids ages 3 to 7. Every story is in the original Chinese audio. This English site helps parents living abroad find stories and read a short guide for each one.

**第一段（stories）**
- 隱藏標題：Stories from Car Car Playground
- 可見短說明：Stories in Mandarin, guides in English.
- CTA：See All Stories → /en/stories

**第二段（health）**
- 隱藏標題：Stories That Help Build Good Habits
- CTA：Everyday Habits → `/en/stories?tag=生活好習慣`

**第三段（picture-books）**：首次上線不顯示。Phase 2 有英文繪本頁時再開，標題與 CTA 用 `Picture-Book Stories`。

**圓形箭頭鈕 aria-label**
- 往下一段：Scroll to the next section
- 回到第一段：Back to the first section

### A7. 導覽列文案

**頂欄**：`Car Car Playground`（品牌名，連 `/en`）、`Home`、`Stories`、`中文`、選單鈕。

**選單抽屜**

| 中文 | 英文 | 連結 | Phase 1 |
|---|---|---|---|
| 語言切換 | 中文 | 對應的中文頁 | 顯示，第一列 |
| 全部故事 | All Stories | `/en/stories` | 顯示 |
| 角色圖鑑 | Characters | `/en/characters` | 顯示 |
| 關於我們 | About | `/en/about` | 顯示 |
| 遊樂園 | Playground | `/en/games` | Phase 2 |
| 宇宙地圖 | World Map | `/en/adventures` | Phase 2 |
| 留言 | Feedback | `/en/feedback` | Phase 2 |
| 親子景點、給爸媽 | — | — | 不做 |

- 跳到主內容：Skip to main content
- 選單鈕 `aria-label`：固定用 `Menu`，開關狀態交給 `aria-expanded`（和中文版做法一致）
- 抽屜 `aria-label`：Site menu
- 中文版抽屜第一列：`English`

### A8. 頁尾文案

頁尾保留收聽平台與社群連結（Apple Podcasts、Spotify、KKBOX、YouTube、Instagram、Threads、Facebook、Email），平台名稱不翻譯。

| 位置 | 英文 |
|---|---|
| 關於我們 | About |
| 聯絡我們 | Contact |
| 使用條款、隱私與免責聲明 | Terms, Privacy & Disclaimer (in Chinese)（連到中文頁，網址同中文頁尾） |
| 版權 | © Car Car Playground™ · Bonbon & Mami |
| 品牌聲明 | "Car Car Playground" and "看圖聽故事" are brand names of Bonbon & Mami. Audio, illustrations, and subtitles are for personal listening only. Please don't repost, download, or share them without written permission. |
| 語言說明 | Stories are in Mandarin Chinese. Page guides are in English. |

---

## 附錄 B：`/en/about`、`/en/stories`、5 集試點文案

### B1. 原站結構（寫稿依據）

**/about**

1. 返回連結「回故事屋」
2. h1「關於車車遊樂園」
3. 主持人照片：馬米 ＆ Bonbon
4. 馬米第一人稱的信：嗨嗨，我是馬米；Bonbon 現在就讀幼兒園、非常喜歡車子；把生活裡有趣的事、第一次的體驗、讓爸媽頭疼的事變成車車故事；三個例子（第一次上學好想媽媽、不愛刷牙、遇到困難找誰幫忙）；陪孩子找到自己的方法、說出感受；結尾標語「小小車車，大大冒險。我們一起出發去《車車遊樂園》」
5. 給家長的常見問題：
   - 三格事實：目前集數 43 集、語言 繁體中文、適合年齡 約 3–7 歲
   - 顯示順序：如何陪孩子一起聽？（含三個步驟，並說明每集故事頁下方有「給爸媽：一起聊聊」）→ 有哪些適合 3–7 歲的中文車車 Podcast？→ 車車遊樂園是什麼？（35 位角色）→ 多久更新？（Podcast 上架後通常 15 分鐘內同步到網站）
   - 可以先從哪幾集開始？：最新 4 集，加上手選的 ep-16、ep-15、ep-14、ep-6

**/stories**

- 可見 h1「全部故事」；導言只給螢幕閱讀器與搜尋引擎（sr-only）。
- 內容依序：最新一集、篩選（車種、主題下拉）、故事列表、品牌大圖、頁尾。
- 主題下拉只有 7 個，來自 data/episode-themes.ts 的 STORY_FINDER_THEMES，每集只歸一個主題。browse-index.json 的 18 個 topics 是每集的細節標籤，篩選不用它。
- **首頁第二段 tag 參數確認**：/stories?tag=生活好習慣 是正確的。「生活好習慣」是 7 個篩選主題之一，browse-index.json 裡沒有它是因為那份清單是細節標籤。/en 沿用同一個參數值即可。

**故事詳情頁 /story/[slug]（由上到下）**

1. 返回「回故事屋」
2. h1 可見主標（標題第一段）；副標＝標題「｜」後面的段落
3. 封面、集數／長度等資訊
4. 播放按鈕「開始看故事」；只有封面的集數（ep-27、ep-42）顯示「播放時畫面不會換頁」
5. 分享、收藏
6. 「本集介紹」：一段固定句型的摘要
7. 收合區：有場景字幕的集數顯示「故事大綱」（ep-4、ep-6、ep-8）；沒有的集數顯示「重點場景」＋說明文字（ep-27、ep-42）
8. 「出場角色」
9. 「給爸媽：一起聊聊」：可能包含親子小活動、家長指引、聽完提問（給孩子的一題＋給家長的延伸）。5 集試點都只有聽完提問；ep-27、ep-42 的提問是通用句「聽完這個故事，你心裡最先想到什麼？」
10. 相關故事、下一集

英文版對應：「本集介紹」→ About this story；「給爸媽：一起聊聊」→ Talk about it together。原站 ep-27、ep-42 的通用提問在英文版改寫成針對該集的具體問題。

### B2. `/en/about` 文案

**Meta**
- Title: About（站名由 template 補上）
- Description: Car Car Playground is Bonbon & Mami's Mandarin podcast and picture-story site for kids ages 3–7. Who it's for, how to listen together, and where to start.

**Back link**: Back to stories

**H1**: About Car Car Playground

**Photo caption**: Mami & Bonbon

**Mami's letter**

Hi, I'm Mami!

I'm Bonbon's mom, and I tell the stories on Car Car Playground.

Bonbon is in preschool and loves anything with wheels. A lot of our stories start with something from Bonbon's day: something fun that happened, a first-time experience, or one of those moments that leave parents stuck and kids unsure what to do. We turn those into car stories.

What if it's your first day of school and you really miss Mom?
What if you don't want to brush your teeth?
When things get hard, who can you ask for help?

We hope the stories help kids slowly find their own way. They learn to use what's around them, to say how they feel, and to speak up when they have something to say.

Kids don't have to get everything right. We just hope that with each little adventure, they learn to think, give things a try, and get to know themselves a little better.

We start from kindness, warmth, and courage, and we grow up alongside our kids.

Little cars, big adventures.
Come ride along to Car Car Playground!

**H2: Questions parents ask**

Facts row:
| Label | Value |
|---|---|
| Episodes | `{全站集數}` |
| Story language | Mandarin Chinese |
| Ages | About 3–7 |

**How can I listen with my child?**
Pick a story your child is curious about, look at the cover together, and guess what might happen. While it plays, pause now and then and ask how a character is feeling. Afterward, ask which character or choice they liked best, then connect it to something in their own day, like washing hands, working with a friend, or asking for help.
- Let your child choose an episode by its cover or by the kind of vehicle.
- Pause during the story and ask how a character feels right now.
- After the story, come back to everyday moments like brushing teeth, sharing, or meeting someone new.

Each story page has a "Talk about it together" section near the bottom with questions for that episode.

Since your child already understands Mandarin, or is learning it, you don't need to follow every line yourself. The English guide on each story page tells you what the story is about and gives you a couple of questions to ask.

**Is Car Car Playground in English?**
The stories are told in Mandarin, exactly as they air on the podcast. This English part of the site is for parents: it helps you browse the stories, read a short guide for each one, and find questions to talk about with your child.

**What is Car Car Playground?**
Car Car Playground is a Mandarin children's podcast and story website from Taiwan, made by Bonbon and Mami. Original car characters help kids explore feelings, safety, courage, and everyday habits. The site has `{全站集數}` episodes and `{角色數}` characters so far, and we're adding English guides a few at a time.

**How often are new stories added?**
New episodes come out on the podcast first. English guides are added a few at a time, so the newest stories may not be here yet.

**H3: Where should we start?**
The newest stories come first. After those, here are a few good episodes to begin with, and you can follow your child's favorite vehicles from there.

（卡片沿用原頁邏輯，但只從 `englishStories()` 取：最新 4 集＋`ep-16`、`ep-15`、`ep-14`、`ep-6`，連到 `/en/story/[slug]`。首次上線時這 4 集手選都已有英文；預覽階段只會顯示已有英文的集數。）

### B3. `/en/stories` 文案

**Meta／H1**
- Title: All Stories（站名由 template 補上）
- Description: Browse Mandarin car stories by vehicle or theme. Each one comes with a short English guide for parents.
- H1: All Stories

**頁頭導言（sr-only）**
`{英文集數}` Car Car Playground stories with English guides, told in Mandarin for kids ages 3–7. Filter by vehicle or by theme, and open any story to read a short guide for parents.

**可見導言（設計審：顯示，只留一句）**
Stories in Mandarin, guides in English.

**主題篩選英文標籤（key 為程式用的 tag 參數值）**

| tag key（data/episode-themes.ts） | 英文標籤 | 適合的情境 |
|---|---|---|
| 成長勇氣 | Growing Brave | 第一次嘗試、害怕但願意試 |
| 責任品格 | Promises & Responsibility | 說到做到、闖了禍要負責 |
| 生活好習慣 | Everyday Habits | 刷牙、洗手、睡覺、少吃糖 |
| 情緒管理 | Big Feelings | 生氣、害怕、不想說再見、不是第一名 |
| 交友與合作助人 | Friends & Teamwork | 認識新朋友、一起合作、幫助別人 |
| 安全與自我保護 | Staying Safe | 開車門、隧道、飛行安全 |
| 思考與創造 | Curiosity & Ideas | 怎麼搬木頭、汽車怎麼做出來、畫畫 |

故事卡原本顯示的中文細標籤（守信用、負責等），`/en` 改顯示上表的英文主題名。

**車種英文標籤（篩選器的 17 種）**

| 中文 key | 英文 | 首次上線有故事 |
|---|---|---|
| 恐龍車 | Dinosaur Car | ✓ |
| 賽車 | Race Car | ✓ |
| 挖土機 | Excavator | ✓ |
| 消防車 | Fire Truck | ✓ |
| 救護車 | Ambulance | ✓ |
| 清潔車 | Street Sweeper | ✓ |
| 怪獸卡車 | Monster Truck | ✓ |
| 電動車 | Electric Car | ✓ |
| 無人機 | Drone | ✓ |
| 金龜車 | Beetle | ✓ |
| 遊園車 | Tour Car | ✓ |
| 計程車 | Taxi | |
| 警車 | Police Car | |
| 餐車 | Food Truck | |
| 高鐵 | High-Speed Train | |
| 蒸汽火車 | Steam Train | |
| 其他 | Other | |

**篩選 UI 文字**
- 車種下拉：All vehicles
- 主題下拉：All themes
- 清除篩選：Clear filters

### B4. 5 集試點

#### ep-4 守信用的鈴鈴清潔車

- 原文資訊：4:21，14 張翻頁圖，主題「責任品格」，標籤 守信用／負責
- English Title: Lingling Keeps a Promise
- Subtitle: —
- Card Blurb: For talking about keeping promises, even when something goes wrong.
- About this story: Every morning, Lingling the Street Sweeper plays a cheerful song to wake everyone up, with a promise to always be on time. Then one rainy night, something happens to the music speaker. What will Lingling do when morning comes?
- Talk about it together:
  1. When Lingling's speaker stopped working, what else could Lingling have used to wake everyone up?
  2. Has anyone ever kept a promise to you? How did it make you feel?
  - For parents (對應原站「給家長」延伸): Share a small promise someone in your family kept, and let your child tell you about a promise of their own.
- 出場角色: Lingling 鈴鈴（Lingling the Street Sweeper）、Xiao Hong 小紅、An-An 安安、A-Le 阿樂（黃色計程車）
- 故事大綱（Story outline，原站 14 幕）:
  1. Meet Lingling the Street Sweeper
  2. The morning song in the square
  3. Xiao Hong and An-An wake up
  4. Lingling makes a promise
  5. The speaker breaks, and Lingling panics
  6. Lingling decides to go out anyway
  7. Flashing headlights wake Xiao Hong
  8. Xiao Hong hears about the promise
  9. Swishing wipers wake An-An
  10. Everyone goes with Lingling to the repair shop
  11. The speaker just had water in it
  12. Xiao Hong says Lingling kept the promise
  13. Everyone trusts Lingling even more
  14. A few words about keeping promises, and goodbye

#### ep-6 安安救護車｜勇敢說出我需要幫忙

- 原文資訊：5:48，20 張翻頁圖，主題「交友與合作助人」，標籤 勇氣／合作／求助
- English Title: An-An the Ambulance Learns to Ask for Help
- Subtitle: It's brave to say "I need help"
- Card Blurb: For kids who'd rather do everything themselves than ask for help.
- About this story: When the Tricycle gets stuck in the mud on the hill, An-An the Ambulance rushes over to help. But pulling the Tricycle out turns out to be harder than An-An expected. What should a rescue vehicle do when one try isn't enough?
- Talk about it together:
  1. Why do you think An-An didn't want to call anyone at first?
  2. Who can you ask for help at home or at school?
  - For parents: Let your child know that asking for help is brave, and talk about who they can go to.
- 出場角色: An-An 安安、the Tricycle 三輪車、Dongdong 東東、Xiao Lan 小藍、Xiao Hong 小紅
- 故事大綱（Story outline，原站 20 幕）:
  1. Meet An-An the Ambulance
  2. What An-An looks like
  3. A sunny day at the playground
  4. An urgent announcement
  5. An-An heads out to help
  6. The Tricycle is stuck
  7. An-An tries to pull it out
  8. Another big pull
  9. An-An starts to worry
  10. The Tricycle asks if An-An is okay
  11. An-An calms down and asks for help
  12. Calling Dongdong
  13. Dongdong digs away the mud
  14. Xiao Lan and Xiao Hong help out
  15. Everyone works together
  16. The Tricycle is free, and says thank you
  17. What An-An learned
  18. The park director says well done
  19. Encouraging kids to ask for help
  20. A warm goodbye

#### ep-8 怪獸卡車輕輕開｜學會顧及別人的感受

- 原文資訊：4:54，13 張翻頁圖，主題「責任品格」，標籤 情緒／勇氣／成長／睡前
- English Title: Mengmeng Drives Softly
- Subtitle: Thinking about how others feel
- Card Blurb: A gentle bedtime story about being loud and strong, and learning when to be quiet.
- About this story: Mengmeng the Monster Truck loves roaring through the mud. One night, Mengmeng gets a special job in Moonlight Forest, where the fireflies light the way for little animals. The catch? This job has to be done quietly.
- Talk about it together:
  1. If you were Mengmeng, how would you drive past the fireflies?
  2. When is a good time to use a quiet voice at home?
  - For parents: Help your child describe what "slower and quieter" looks like, and connect it to times at home when noise bothers someone.
- 出場角色: Mengmeng 猛猛
- 故事大綱（Story outline，原站 13 幕）:
  1. Bonbon and Mami introduce Mengmeng the Monster Truck
  2. Mengmeng loves mud and big, rumbling sounds
  3. A special job in Moonlight Forest
  4. The job: move quietly
  5. Moonlight Forest and the fireflies
  6. Mengmeng drives gently into the forest
  7. A dry branch snaps, and the fireflies hide
  8. A very quiet "sorry"
  9. Practicing around stones and dry leaves
  10. The fireflies light up the forest again
  11. A bunny and a kitten find their way home
  12. Today's little challenge: brave and gentle
  13. A little chat, and goodbye

#### ep-27 小紅豆汽車勇敢上學｜想媽媽的時候怎麼辦？｜幼兒園分離焦慮兒童情緒故事

- 原文資訊：7:53，只有封面，主題「情緒管理」，標籤 情緒／勇氣；開頭是回應一位聽眾媽媽的留言
- English Title: Little Red Bean's Brave First Day of Preschool
- Subtitle: What to do when you miss Mom
- Card Blurb: For the first weeks of school, when drop-off ends in tears.
- About this story: It's the first day of preschool, and Little Red Bean would much rather stay with Mom. Mom says three little missions are waiting at school, and promises to come back after snack time. Will Little Red Bean make it through the day?
- Talk about it together:
  1. What were Little Red Bean's three missions? Which one would you like best?
  2. Do you have a comfort buddy, like Little Red Bean's little deer blanket?
  - For parents: If your child misses you at school, name the feeling first, then think together of one small thing that helps, like a comfort item or a goodbye routine.
- 出場角色: Little Red Bean 小紅豆汽車、Diandian 點點、Teacher Nuannuan 暖暖老師、Little Red Bean's Mom（小紅豆的媽媽，不在角色圖鑑內）
- 播放提示: Audio + cover. The picture won't change during playback.
- 重點場景（Key scenes，原站從字幕抽出，英文版改寫為 9 句）:
  - 說明文字: Here are a few key moments to give you an idea of the story. For the full story, listen together.
  1. A listener's mom asks for a story about starting school.
  2. On the first day of preschool, Little Red Bean doesn't want to leave Mom.
  3. Mom says three missions are waiting and promises to be back after snack time.
  4. Mission one: Little Red Bean finds the cubby with the little red car picture.
  5. Mission two: Diandian asks to play, and they build a three-story parking garage.
  6. At nap time, Little Red Bean misses Mom, and Teacher Nuannuan suggests a comfort buddy.
  7. Little Red Bean hugs the little deer blanket and falls asleep.
  8. Mission three: at snack time, Little Red Bean finishes the cake and milk.
  9. Mom comes back as promised, and Little Red Bean proudly shares the day.

#### ep-42 恐龍車多多不想睡覺｜再等一下下！｜生活好習慣故事

- 原文資訊：10:35，只有封面，主題「生活好習慣」，標籤 好習慣／助人
- English Title: Duoduo Doesn't Want to Go to Bed
- Subtitle: Just five more minutes!
- Card Blurb: For bedtime stalling: one more drink, one more question, one more hug.
- About this story: Every night at bedtime, Duoduo the Dinosaur Car suddenly has lots of things left to do: a drink of water, a trip to the bathroom, a question about where giraffes put their necks when they sleep. The next morning, though, Duoduo can hardly get up. Duoduo's mom has an idea to help.
- Talk about it together:
  1. What do you like to do right before bed?
  2. Where do you think a giraffe puts its long neck when it sleeps?
  - For parents: Ask what makes bedtime hard for your child, and try a short bedtime checklist together, like Duoduo's three tasks.
- 出場角色: Duoduo 多多、Xiao Hong 小紅、Duoduo's Mom（恐龍媽媽，不在角色圖鑑內）
- 播放提示: Audio + cover. The picture won't change during playback.
- 重點場景（Key scenes，8 句）:
  - 說明文字: Here are a few key moments to give you an idea of the story. For the full story, listen together.
  1. Bonbon and Mami chat about not wanting to go to bed.
  2. At bedtime, Duoduo asks for water, then the bathroom, then a back scratch.
  3. Duoduo asks where giraffes put their necks when they sleep, and stays up late.
  4. In the morning, Duoduo doesn't want to get up and is late to meet Xiao Hong.
  5. Sleepy Duoduo bumps into a pillar.
  6. That night, Duoduo tells Mom: I wasn't done playing, and I love chatting with you.
  7. Mom compares rest to charging an electric car and brings out a bedtime checklist.
  8. Duoduo finishes the three tasks, hears the giraffe answer, and says good night.

### B5. 寫稿注意

1. `ep-27` 開頭提到留言的聽眾叫「拉拉」，英文稿不寫出這個名字，只寫 "A listener's mom"。
2. 多多的媽媽、小紅豆的媽媽不在角色圖鑑，英文寫 Duoduo's Mom、Little Red Bean's Mom。
3. 角色不標性別，用名字稱呼，不寫 he／she。
4. 集數與角色數一律由程式帶入，不寫死。

---

## 附錄 C：首次上線 16 集清單

| 集 | 中文標題（主標） | 主題 | 車種 | 內容型式 | 開工前要補 |
|---|---|---|---|---|---|
| ep-4 | 守信用的鈴鈴清潔車 | 責任品格 | 清潔車 | 故事大綱 | 角色：阿樂 |
| ep-6 | 安安救護車 | 交友與合作助人 | 救護車 | 故事大綱 | |
| ep-8 | 怪獸卡車輕輕開 | 責任品格 | 怪獸卡車 | 故事大綱 | |
| ep-27 | 小紅豆汽車勇敢上學 | 情緒管理 | 金龜車 | 重點場景（僅封面） | 角色：點點 |
| ep-42 | 恐龍車多多不想睡覺 | 生活好習慣 | 恐龍車 | 重點場景（僅封面） | 角色：多多、小紅 |
| ep-1 | 神奇的未來電動車 | 思考與創造 | 電動車 | 故事大綱 | 家長指引的中文已改正（#422） |
| ep-2 | 小小無人機出任務 | 安全與自我保護 | 無人機 | 故事大綱 | |
| ep-3 | 小紅賽車不是第一名也沒關係 | 情緒管理 | 賽車 | 故事大綱 | |
| ep-5 | 東東挖土機的勇氣任務 | 成長勇氣 | 挖土機 | 故事大綱 | |
| ep-9 | 刷牙故事 | 生活好習慣 | 恐龍車 | 故事大綱 | 角色：小藍 |
| ep-14 | 雙胞胎消防車合作任務 | 交友與合作助人 | 消防車 | 故事大綱 | |
| ep-15 | 恐龍車多多洗手故事 | 生活好習慣 | 恐龍車 | 故事大綱 | |
| ep-16 | 噗噗豬來介紹水上樂園 | 交友與合作助人 | 遊園車 | 故事大綱 | |
| ep-19 | 恐龍車多多闖禍了 | 安全與自我保護 | 恐龍車 | 故事大綱 | |
| ep-24 | 小紅賽車與爸爸的故事 | 成長勇氣 | 賽車 | 故事大綱 | |
| ep-29 | 大黃卡車的運送任務 | 思考與創造 | 挖土機 | 故事大綱 | |

前 5 列是試點，後 11 列是第一批。7 個主題各有 2–3 集。

角色缺漏是用圖鑑的名字與別名比對字幕找出來的，只能抓到「有念出名字」的角色。寫稿讀字幕時仍要人工再核一次。

**其餘 27 集（M4b）**：`ep-7`、`10`、`11`、`12`、`13`、`17`、`18`、`20`、`21`、`22`、`23`、`25`、`26`、`28`、`30`～`41`、`43`。其中 13 集目前沒有任何角色資料：`ep-25`、`26`、`31`～`38`、`40`、`41`、`43`。

---

## 附錄 D：v1 → v2 變更對照

| 項目 | v1 | v2 |
|---|---|---|
| 首次正式上線 | 決策寫 5 集，M5 卻排在 43 集之後 | 16 集 |
| 小紅豆、噗噗豬 | `Dudu`、`Pupu` | `Little Red Bean`、`Puffy` |
| 小藍 | `Xiaolan` 與 `Xiao Lan` 混用 | 統一 `Xiao Lan` |
| 隱私與條款 | 直接連中文頁 | 標明 `(in Chinese)`，並請適任人員判斷 |
| 共用元件 | 只加 `locale` 換文字 | 加上語系路由、修三個路由判斷與寫死連結 |
| 發行控制 | 無 | `EN_OFFICIAL_ENABLED`，在 `app/en/` 之前先合併 |
| 故事來源 | `getStories()` | `englishStories()` |
| 中文路由 | 完全不動 | 網址、版面、文案不變；可加 hreflang 與抽屜入口 |
| 英文版入口 | 導覽列的 `EN` | 只放抽屜第一列，寫 `English` |
| `<html lang>` | 只有 script | 加伺服器輸出的 `lang="en"`、中文標 `zh-Hant`、英文標題 template |
| 英文 404 | 只列「404 頁」 | 加 `[...rest]/page.tsx` |
| 檢查 | `verify:en` script，要求 43 集全齊 | 進 vitest；缺集只列清單；加三條 e2e |
| 角色出場資料 | 未提 | 試點補 3 集、第一批補 `ep-9`，其餘隨批次補 |
| M6 | 依數據決定 | 三個指標供參考，不設門檻 |
| 角色介紹與介面文案 | 未附稿 | 附錄 E |
| 小橘 | `Bullet Train`，篩選卻是 `High-Speed Train` | 統一 `High-Speed Train` |
| 文案 | — | `ep-4` 去掉 `she`／`her`，標題改為 `Lingling Keeps a Promise`；`ep-27` 補第三個任務；刪 `Bus` 與搜尋框；集數改由程式帶入；首頁短說明縮短；選單鈕名稱固定 `Menu` |

---

## 附錄 E：角色介紹與介面文案（已審，2026-12-22）

寫法：角色不標性別，不寫 he／she；`{…}` 由程式帶入。

### E1. 角色介紹（35 個）

每句最多 62 個字元。已套進真實卡片檢查，手機寬度 390 最多 4 行，沒有溢出。

| # | id | 卡片名稱 | 車種欄 | 中文介紹 | 英文介紹 |
|---|---|---|---|---|---|
| 1 | `bong-bong` | Bonbon | Kid Host | 活潑充滿好奇心 | Full of energy and curious about everything. |
| 2 | `mami` | Mami 馬米 | Host | 溫暖引導與小朋友聊天 | Warm and gentle, and loves chatting with kids. |
| 3 | `ling-ling` | Lingling 鈴鈴 | Street Sweeper | 守信用、說到做到 | Makes a promise and keeps it. |
| 4 | `duo-duo` | Duoduo 多多 | Dinosaur Car | 愛吃糖、學習好習慣 | Loves candy and is learning good habits. |
| 5 | `an-an` | An-An 安安 | Ambulance | 勇敢、願意開口求助 | Brave enough to ask for help. |
| 6 | `xiao-hong` | Xiao Hong 小紅 | Race Car | 熱愛比賽、學會面對挫折 | Loves to race, and is learning it's okay not to win. |
| 7 | `xiao-hong-dad` | Papa Hong 紅爸 | Race Car | 溫柔耐心、陪小紅安全完成第一次穿越大山 | Gentle and patient on Xiao Hong's first big mountain drive. |
| 8 | `xiao-hong-baby` | Baby Xiao Hong 小小紅 | Baby Race Car | 小小軟軟、愛吸香草奶嘴、需要爸爸陪伴 | Small and cuddly, with a vanilla pacifier and Dad close by. |
| 9 | `lan-ba-shi` | Xiao Lan 小藍 | Minibus | 溫柔安慰、鼓勵朋友完成比賽 | Comforts friends and cheers them on to the finish line. |
| 10 | `huang-ji-cheng` | A-Le 阿樂 | Taxi | 開朗努力、贏了也會感謝對手 | Cheerful and hardworking, and a gracious winner. |
| 11 | `monster-truck` | Mengmeng 猛猛 | Monster Truck | 大聲勇敢但願意學習溫柔 | Loud and brave, and learning to be gentle. |
| 12 | `dong-dong` | Dongdong 東東 | Excavator | 有點膽小但願意嘗試 | A little timid, but willing to try. |
| 13 | `diao-che` | Grandpa Crane 吊車阿公 | Crane Truck | 溫柔鼓勵、教東東一小步一小步來 | Teaches Dongdong to take one small step at a time. |
| 14 | `xiao-ju-hsr` | Xiao Ju 小橘 | High-Speed Train | 溫柔說明狀況、把安全放在第一位 | Explains delays calmly and always puts safety first. |
| 15 | `xiao-nan` | Xiao Nan 小南 | Metro Train | 可靠載送、溫暖陪伴轉乘 | A steady ride and good company when you change trains. |
| 16 | `san-lun-che` | Xiao Jie 三輪車小捷 | Tricycle | 需要幫忙時會害怕，但事後會感謝大家一起合作 | Gets scared when stuck, then thanks everyone for helping. |
| 17 | `xiang-xiang` | Xiangxiang 香香 | Food Truck | 溫柔分享、把故事和祝福送給大家 | Shares good food, old stories, and warm wishes. |
| 18 | `watt` | Watt 沃特 | Little Robot | 客氣有禮、車內小幫手 | Polite and helpful, looking after everyone in the car. |
| 19 | `xiao-fei` | Xiao Fei 小飛 | Drone | 樂於助人、遵守飛行安全規則 | Loves to help, and always follows the flying safety rules. |
| 20 | `gao-gao` | Gaogao 高高 | Ferris Wheel | 溫柔慢轉、帶大家看風景 | Turns slowly so everyone can enjoy the view. |
| 21 | `xiao-rou` | Xiao Rou 小柔 | Camper Van | 需要安靜與安慰、溫柔貼心 | Sweet and thoughtful, and sometimes needs some quiet. |
| 22 | `xiao-chong` | Xiao Chong 小衝 | Race Car | 愛速度、說話直接 | Loves speed and says exactly what comes to mind. |
| 23 | `liang-liang` | Liangliang 亮亮 | Police Car | 冷靜穩重、守護大家安全 | Calm and steady, keeping everyone safe. |
| 24 | `a-ku` | A-Ku 阿酷 | Drill Truck | 外表酷酷、專心工作、其實溫柔體貼 | Looks tough and works hard, but has a soft heart. |
| 25 | `dudu` | Little Red Bean 小紅豆汽車 | Beetle | 表情超豐富、活潑愛打招呼 | Makes all kinds of faces and loves to say hello. |
| 26 | `quan-quan` | Quanquan 圈圈 | Fire Truck | 有點好強、後來學會和弟弟合作 | The older twin. Competitive, but learning to team up. |
| 27 | `dian-dian` | Diandian 點點 | Fire Truck | 不服輸、需要哥哥一起完成任務 | The younger twin. Hates to lose, and works best with Quanquan. |
| 28 | `popcorn-truck` | Grandpa Popcorn 爆米花老爺爺 | Popcorn Truck | 親切分享、偶爾需要救援 | Shares popcorn with everyone, and sometimes needs a rescue. |
| 29 | `pen-pen` | Penpen 噴噴 | Spray Truck | 驕傲愛逞強、後來學會酒精不能取代洗手 | A show-off who learns that spray can't replace handwashing. |
| 30 | `dirty-germs` | Germy Little Monsters 髒髒的小怪獸 | （不顯示） | 調皮躲藏、怕肥皂和清水 | Sneaky hiders who are scared of soap and water. |
| 31 | `pu-pu-pig` | Puffy 噗噗豬 | Tour Car | 歡樂開朗、愛帶大家認識新地方 | Cheerful, and loves showing everyone new places. |
| 32 | `nuan-nuan-turtle` | Teacher Nuannuan 暖暖老師 | Sea Turtle | 擅長游泳、很有耐心的教小朋友 | A great swimmer and a very patient teacher. |
| 33 | `a-ni` | A-Ni 阿尼 | Cement Mixer | 認真負責、默默把地基打穩 | Quietly works hard to build strong foundations. |
| 34 | `zhi-zhi` | Zhizhi 知知 | Self-Driving Taxi | 溫柔提醒、陪大家平安到達想去的地方 | Gives gentle reminders and gets everyone there safely. |
| 35 | `da-huang` | Dahuang 大黃 | Stake Truck | 認真送貨、學會不用一次裝完 | Takes every delivery seriously, and learns to make two trips. |

小怪獸不顯示車種欄，因為名稱已經說明，和中文版做法一致。

### E2. `/en/characters` 頁面

| 位置 | 中文 | 英文 |
|---|---|---|
| Title | 角色圖鑑 | Characters |
| Meta description | 車車遊樂園原創角色圖鑑：認識 Bonbon、馬米和每一台車車朋友… | Meet Bonbon, Mami, and all the car friends of Car Car Playground. See what each one is like and which stories they're in. |
| H1 | 角色圖鑑 | Characters |
| 導言第一行 | 你最喜歡哪一個角色呢？ | Who's your favorite? |
| 導言第二行 | 聽完故事，你就會認識他哦 | Listen to a story and you'll get to know them. |
| 角色數 | {n} 位角色 | {n} characters |
| 已認識數 | · 已認識 {k} 位 | · You've met {k} |
| 圖上貼紙 | 已認識 | We met! |
| 卡片 `aria-label` | {名稱}，{車種}，已認識 | {name}, {vehicle}, already met |
| 圖片 alt | {名稱} 角色圖 | Picture of {name} |
| 清單 `aria-label` | 角色清單 | Character list |
| 只有一集的按鈕 | 聽 EP {n} | See EP {n} |
| 同上 `aria-label` | 聽 EP {n} {標題}（{名稱}的出場故事） | See EP {n}: {title}, a story with {name} |
| 多集下拉 | 出場故事 | Stories |
| 同上 `aria-label` | {名稱}的出場故事 | Stories with {name} |
| 下拉選項 | EP {n} {標題} | EP {n}: {title} |

**FAQ（只給搜尋引擎的結構化資料，畫面不顯示）**

- **Who are the characters in Car Car Playground?**
  Our hosts, Bonbon and Mami, plus a whole crew of cars with personalities of their own, like a street sweeper, an ambulance, and an excavator.
- **Which stories is each character in?**
  If a character's stories have English guides, you'll find them on the character's card. You can also filter All Stories by vehicle or theme.
- **How can my child get to know the characters?**
  Start with a story, so your child can hear how each character talks and acts. Then come back to this page together, look at the pictures, and match each character to its vehicle.

### E3. 單集頁 `/en/story/[slug]`

| 位置 | 中文 | 英文 |
|---|---|---|
| 返回 | 回故事屋 | Back to stories |
| 封面 alt | {標題} 封面 | Cover of {title} |
| 時長 | 時長 {4:21} | Length {4:21} |
| 主按鈕 | 開始看故事 | Listen in Mandarin |
| 主按鈕 `aria-label` | 開始看故事：{標題} | Listen in Mandarin: {title} |
| 僅封面標籤 | 封面＋字幕 | Audio + cover |
| 僅封面說明 | 播放時畫面不會換頁。 | The picture won't change during playback. |
| 收藏 | 加入最愛／取消收藏 | Add to favorites／Remove from favorites |
| 複製 | 複製連結／已複製連結／請長按複製 | Copy link／Link copied／Press and hold to copy |
| LINE | LINE 分享（`aria-label`：以 LINE 分享） | Share on LINE |
| 按鈕群組 `aria-label` | 故事操作／分享這集 | Story actions／Share this story |
| 區塊 | 本集介紹 | About this story |
| 區塊 | 故事大綱 | Story outline |
| 區塊 | 重點場景 | Key scenes |
| 重點場景說明 | 下面挑了幾個重點片段，方便先看這一集在說什麼。完整內容請一起聽故事。 | Here are a few key moments to give you an idea of the story. For the full story, listen together. |
| 逐字稿 | 下載逐字稿 | Download transcript (in Chinese) |
| 區塊 | 出場角色 | Characters in this story |
| 區塊 | 給爸媽：一起聊聊 | Talk about it together |
| 家長延伸 | 給家長： | For parents: |
| 下一集 | 接著聽 | Listen next |
| 相關 | 相關故事 | More stories |

**親子小活動與家長指引**（目前只有 `ep-1`、`ep-5` 有）：區塊標題先備好，內容在 M4a 依劇情重寫。

| 中文 | 英文 |
|---|---|
| 聽完聊一聊 | After the story |
| 延伸小活動： | Try this: |
| 這集可以聊什麼（家長共讀指引） | What to talk about (a guide for parents) |
| 延伸提問與小活動 | More questions and activities |

**分享與搜尋文字**

| 用途 | 英文 |
|---|---|
| Meta description | {Card Blurb} A Mandarin story for ages 3–7, with an English guide. |
| LINE 分享文字 | Car Car Playground EP {n}: {title}⏎{Card Blurb}⏎{網址} |
| LINE 備用句（沒有說明時） | A Mandarin bedtime story with pictures. Come listen with us! |
| 播放頁 Title | Play: {title} |
| 找不到這集時的 Title | Story not found |

### E4. 播放器

| 位置 | 中文 | 英文 |
|---|---|---|
| 載入播放器 | 載入播放器中 | Loading the player |
| 插圖 alt | {標題} 第 {n} 頁 | {title}, page {n} |
| 翻頁 | 上一頁／下一頁 | Previous page／Next page |
| 關閉 | 關閉 | Close |
| 定時鈕 | 睡前定時 | Bedtime timer |
| 定時選項 | 睡前 {15} 分 | Stop in {15} min |
| 取消 | 取消定時 | Turn off timer |
| 夜晚提示 `aria-label` | 夜晚模式提示 | Night mode |
| 夜晚提示 | 要進入夜晚模式嗎？ | Switch to night mode? |
| 夜晚提示按鈕 | 好呀／不用了 | Yes, please／No, thanks |
| 聲音 `aria-label` | 關閉聲音／開啟聲音 | Turn sound off／Turn sound on |
| 聲音提示 | 聲音：開／聲音：關 | Sound: on／Sound: off |
| 字級 | 字幕字級：{小／中／大}（點擊切換） | Subtitle size: {small／medium／large}. Tap to change. |
| 字幕鈕（桌機可見字） | 字幕 | Subtitles |
| 字幕鈕 `aria-label` | 字幕：開／字幕：關 | Chinese subtitles: on／Chinese subtitles: off |
| 進度 | 播放進度 | Playback position |
| 重複 | 重複播放 | Repeat |
| 換圖 | 上一張插圖／下一張插圖 | Previous picture／Next picture |
| 播放 | 播放／暫停 | Play／Pause |
| 停止 | 停止 | Stop |
| 鎖定畫面的專輯名 | 看圖聽故事 | Picture Stories |

**狀態與錯誤**

| 中文 | 英文 |
|---|---|
| 正在載入故事… | Loading the story… |
| 故事沒有載入成功。請檢查網路後再試一次。 | The story didn't load. Check your connection and try again. |
| 這次沒有播出聲音。請再按一次播放。 | The sound didn't start. Press play again. |
| 插圖沒有載入成功。請稍後再試，或回上一頁。 | The pictures didn't load. Try again in a little while, or go back. |
| 重新嘗試 | Try again |

**聽完畫面**

| 中文 | 英文 |
|---|---|
| 故事聽完了（圖示說明） | Story finished |
| 故事聽完囉 | That's the end of the story! |
| 再聽一次 | Listen again |
| 回故事屋（這顆鈕其實回到單集頁） | Back to the story page |
| 接著聽：{標題} | Next: {title} |
| 想聊一下 | Let's talk about it |
| 一起想想看 | Talk about it together |
| 給家長： | For parents: |

### E5. 故事列表 `/en/stories`

篩選選項與導言在附錄 B3，這裡補其餘字串。

| 位置 | 中文 | 英文 |
|---|---|---|
| 最新一集緞帶 | NEW · EP {n} | EP {n} |
| 最新一集按鈕 | 立即看故事 | See this story |
| 收藏區標題 | 常聽的故事 | Your favorites |
| 收藏區說明 | 在故事頁點「加入最愛」即可收藏。 | Tap the heart on any story page to save it here. |
| 收藏區總數 | 共 {n} 則故事可探索。 | {n} stories to explore. |
| 目錄標題 | 全部 {n} 則故事 | All {n} stories |
| 篩選標題 | 找故事 | Find a story |
| 顯示方式 `aria-label` | 故事列表顯示方式 | Story list view |
| 顯示方式 | 大圖／列表 | Pictures／List |
| 車種下拉 | 車車（`aria-label`：選擇車車） | Vehicle（`Vehicle: {目前選項}`） |
| 主題下拉 | 主題（`aria-label`：選擇主題） | Theme（`Theme: {目前選項}`） |
| 網址帶關鍵字時 | 搜尋「{q}」 | Search: "{q}" |
| 結果數 | {n} 則故事 | {n} stories（1 則時：1 story） |
| 沒有結果 | 沒有符合的故事，試試其他車車或主題吧 | No stories match. Try another vehicle or theme. |
| 年齡 | 約 3–7 歲（提示：建議年齡） | Ages 3–7（Recommended age） |
| 已聽完星章 | 已聽完 | Finished |
| 品牌大圖 alt | 日間遊樂園的黏土車車：摩天輪、小紅賽車與恐龍車 | Clay cars on a sunny day at the playground: a Ferris wheel, a red race car, and a dinosaur car |

### E6. 404 與錯誤頁

**404**

| 位置 | 中文 | 英文 |
|---|---|---|
| Title | — | Page not found |
| 圖示說明 | 找不到這裡 | Nothing here |
| H1 | 這裡還沒有故事 | No story here yet |
| 內文 | 可能是網址打錯了，或這集故事還在準備中。 | The address might be wrong, or this story doesn't have an English guide yet. Tap 中文 at the top to look for it on the Chinese site. |
| 按鈕 | 回故事屋 | Back to stories（連 `/en/stories`） |

中文版只說「故事還在準備中」。英文版多說一句怎麼去中文站找，因為上線時還有 27 集沒有英文，從舊連結或猜網址過來很容易遇到。

**錯誤頁**

| 位置 | 中文 | 英文 |
|---|---|---|
| 圖示說明 | 頁面暫時休息中 | Taking a short break |
| H1 | 這一頁暫時休息中 | This page is taking a little break |
| 內文 | 剛剛遇到一個小狀況，請再試一次，或先回故事屋繼續探索。 | Something went wrong on our end. Try again, or head back to the stories. |
| 按鈕 | 再試一次／回故事屋 | Try again／Back to stories |

### E7. 共用介面

導覽列與頁尾主要文案在附錄 A7、A8，這裡補其餘字串。

| 位置 | 中文 | 英文 |
|---|---|---|
| 頂欄群組 `aria-label` | 常用 | Main links |
| 日夜切換 `aria-label` | 主題模式 | Appearance |
| 日夜切換 | 日／夜／系統 | Day／Night／Auto |
| 日夜切換完整名稱 | 日間模式／夜晚模式／跟隨系統 | Day mode／Night mode／Match my device |
| 日夜切換（單鈕） | 目前：{模式}，點擊切換 | Current: {mode}. Tap to change. |
| 首頁捲動區 `aria-label` | 主題專區，可用方向鍵捲動瀏覽 | Story sections. Use the arrow keys to scroll. |
| 外部連結後綴 | （另開視窗） | (opens in a new window) |
| 頁尾導覽 `aria-label` | 頁尾連結 | Footer links |
| 頁尾平台標題 | 頻道（`aria-label`：收聽平台） | Listen（Listening platforms） |
| 平台連結 | 在 {平台} 收聽 | Listen on {platform} |
| 頁尾社群標題 | 社群（`aria-label`：社群連結） | Follow us（Social links） |
| 社群連結 | 前往 {平台} | Go to {platform} |
| 信箱連結 | 寄信到 {信箱} | Email {address} |
| 贊助連結 | 支持我們繼續說故事 | Help us keep telling stories |

**小紅豆插圖的說明文字**：`Little Red Bean: {表情}`

| 開心 | 好興奮 | 好奇 | 嘟嘴 | 哈哈大笑 | 揮手掰掰 |
|---|---|---|---|---|---|
| happy | excited | curious | pouting | laughing | waving goodbye |

**結構化資料**

| 用途 | 英文 |
|---|---|
| 節目名稱 | Car Car Playground (車車遊樂園) |
| 節目說明 | 沿用首頁 meta description（附錄 A6） |
| 類型 | Kids |
| 逐字稿名稱 | Full transcript (in Chinese) |
| 角色名冊名稱 | Original characters of Car Car Playground |
| 角色名冊說明 | Meet the original characters of Car Car Playground: their personalities, vehicles, and stories. |
| 單一角色說明 | {vehicle}. {英文介紹} |
