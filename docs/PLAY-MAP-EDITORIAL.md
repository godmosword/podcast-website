# 親子遊樂地圖 — Editorial 規範

> canonical 路徑：`/for-parents/play-map`  
> 資料 sidecar：`data/playgrounds.ts`  
> 與虛構「宇宙地圖」（`/adventures`）完全分離，不得共用命名或資料來源。

## 目的

提供家長可長期維運的**真實世界親子景點** editorial 地圖：合法來源、可驗證、可分批覆蓋全台；**不以**自動爬取社群或論壇為資料管道。

## 收錄邊界（CRITICAL-2 B）

### 收

- 公園、遊具場、親子友善綠地
- 博物館、科學館、農場、親子體驗農場
- **審核過的商業室內樂園、觀光工廠**等明確親子取向場館（以 `type`／`tags` 區隔，例如 `室內樂園`、`觀光工廠`）
- 具固定親子設施、可獨立規劃半日行程的場域

### 不收

- 一般餐廳、咖啡廳、商場（除非**本身即明確親子景點**，例如以親子遊樂設施為主打的專屬場域，且經 editorial 審核）
- 僅有兒童餐或偶發活動、無固定親子設施的店家
- 未經審核的社群貼文、論壇爆料、UGC 候選

### 商業場館特別規則

審核過的商業室內樂園／觀光工廠可收錄，但維護成本較高：

- 必填 `officialUrl`（官網或官方購票頁），且**須為可連通的有效網址**
- 固定提示「票價與營業時間易變動，出發前請以官網為準。」**由 UI 元件統一渲染**（`PlayMap` 依 `free === false` 自動加上）。**`tips` 不得再重複這句**——重複會讓同一段話在詳情面板出現兩次；契約由 `data/playgrounds.test.ts` 把關
- `tips` 只寫該場館專屬資訊（動線、排隊、攜帶物品等）
- 分層收費（幼童免票、常設展免費／特展另收費等）寫入 `feeNote`，不要塞進 `tips`
- `lastVerified` 週期較公園／免費場域更短；過期須優先複核

## 資料來源與禁止事項

| 來源類型 | 角色 | 可否進 repo |
|----------|------|-------------|
| IG／Threads／PTT／論壇／Facebook 社團 | **僅候選**（人工初篩後另找官方來源） | **禁止** |
| 官方網站、公部門開放資料、場館官網 | 主要依據 | 允許（寫入 `sources[]`） |
| Google Maps／付費 Places API | Wave 0 不用 | 禁止自動匯入 |
| 自動爬蟲（含 headless、RSS 聚合） | — | **禁止** |

社群內容僅作 editorial 研究筆記，**不得**以貼文 URL、截圖或未驗證座標直接寫入 `data/playgrounds.ts`。可讀近一年 IG／Dcard／FB／親子論壇當候選，寫入前必須對到官網或政府頁；`tips` 只陳述已核對的 `facilities`／現場規則，不發明未核對的超商或周邊店家。

## 必填欄位與 provenance

每筆收錄至少具備：

| 欄位 | 說明 |
|------|------|
| `id` | 穩定 slug，不重複 |
| `name`、`city`、`lat`、`lng`、`address` | 基本定位。`name` 是場館身分（見下節），導航 destination **預設**為 `${name}, ${city}`；不可把兩個場館黏在同一筆名稱裡，也不可為了搜尋好解析而改名 |
| `mapsQuery`（選填） | 覆寫導航／搜尋字串。僅在 `name` 正確但搜尋不穩時填（例：顯示「卡司‧蒂菈樂園」、`mapsQuery: "卡司蒂菈樂園 中壢"`）。分工見下節 |
| `placeId`（選填） | Google Place ID；有值時導航 URL 加 `destination_place_id`。免 API Key；**不要為了填而呼叫 Places API** |
| `type` | 場館家族（`PlaygroundType`）；與 `indoor` 獨立，勿混用 |
| `ageRange`、`free`、`indoor` | 家長篩選；`indoor` 表物理室內條件（雨天備案），非 type 別名 |
| `free` 判準 | **以「一般家庭是否需付費入場」為準**，不以「是否有人可免費」為準。成人需購票即 `free: false`（例：兒童新樂園全票 30 元、十三行博物館全票 80 元），縱使幼童免票亦然 |
| `feeNote`（選填） | 分層收費細節：幼童免票門檻、常設展免費／特展另收費、遊樂券另計等 |
| `coverageNote`（選填） | **資料涵蓋範圍或可信度的誠實聲明**。不是遊玩建議（那是 `tips`）。無值則不渲染。**版位：** full variant 在「帶小孩時」之後、收費／來源之前；compact variant 沒有帶小孩時段落，落在地址與操作按鈕之間。「導航指向鄰近地標而非場館本身」屬本欄（例：`hc-nanliao` 導航落點為南寮漁港旅遊服務中心），不寫進 `tips`。其他例：幼童遊具待現場確認（`hcx-hukou-sports`）、跨區園區的導航入口（`nt-metro-park`） |
| `sources[]` | 公開可點的依據 URL（官網、縣市政府、觀光局等） |
| `lastVerified` | ISO 日期（`YYYY-MM-DD`），最後人工複核日；契約測試要求在 365 天內 |

`officialUrl` 對商業場館為必填；公園等免費場域建議填縣市開放資料或管理單位頁面。

## `tips` 品質標準（取代已廢除的字數門檻）

`tips` 是「帶小孩時的實用提醒」。判準只有一條：

> **每一筆至少要有一件「不到現場不會知道、且只適用於這個場館」的事實。**

可用的事實類型：休館日／最後入園或售票時間／中午清館／需預約或分場次／
分區另計票／免費年齡或身高門檻／無遮蔭／館際距離與推車地形／身高限制。

**禁止：**

1. **設施列舉尾句**（「場內有 X、Y、Z。」）。與 `facilities` 重複，卡片層的
   `composeParentBlurb` 本來就會過濾。
2. **通用句。** 判準：把場館名換成任何其他場館後這句話依然成立，就是通用句
   （「假日人潮多，建議提早到」「記得帶水」）。
3. **資料可信度聲明。** 那是 `coverageNote`，不是 `tips`。
4. **內部編輯語言。** `feeNote`／`coverageNote` 會原樣渲染給家長，不得出現
   欄位名、「查無」、「待定稿」等寫給編輯看的字樣。

### 為什麼不用字數門檻

歷史上契約曾要求 `tips` 必須包含某個 `facilities`／`tags` 名稱，用意是逼出場館
專屬敘述。實際效果相反：作者寫不出自然帶到設施名的句子，就在句尾接
「場內有 X、Y、Z。」湊過去——73 筆全中，47 筆離開尾句就過不了契約。
契約自己製造了它要防的東西（見 commit `6a7d39f`）。

後續評估詳情頁「完備度 gate」時也重複踩到同一個坑：以 `tips` 字數 ≥25 當
分級門檻，實測門檻正好壓在中位數上，判別的是一兩個字的雜訊；而被篩掉的
清一色是免費公園——那不是品質差，是免費公園沒有票價分層、場次與休館日
可寫。**用可量測的代理指標當品質閘門，會篩出場館類型而不是品質，並誘導
補套話。**

因此：**不設字數門檻，也不用完備度分級決定詳情頁是否收錄。** 品質由上面
那條「至少一件現場才知道的事實」把關，靠人審，不靠數字。

### 待清理的既有資料

設施列舉尾句筆數以 `computePlaygroundBaseline().tipsDebt` 為準（見 [PLAYGROUND-BASELINE.md](./PLAYGROUND-BASELINE.md)），
屬待改寫 backlog。改寫時事實查證可外包，但**中文成稿一律由 Sonnet 或 Leader 定稿**
（見 `docs/AGENT-WORKFLOW.md` 路由表）。

## name 與 mapsQuery 的分工

- **`name` 是場館身分，不是搜尋字串。** 家長在現場招牌或 Google Maps 上會認得的場館名稱，同時是卡片標題、地圖針名稱、`aria-label` 與 SEO 標題的來源。不得為了讓導航好解析而更動。
- **導航預設**仍是 `${name}, ${city}`；`name` 正確且 Maps 搜得到時，不要填 `mapsQuery`。
- **`mapsQuery` 只用在「name 正確但搜尋字串不穩」**：同名場館需加地名消歧、顯示名含間隔號或特殊符號、場館位於大園區內（Maps 用園區名才穩）等。它只覆寫導航 destination／搜尋 query，不改卡片上看到的名字。
- **導航只能指向鄰近地標、而非場館本身時**：`name` 保留場館本名，`mapsQuery` 指向地標，`coverageNote` 聲明導航落點（例：`hc-nanliao`「導航落點為南寮漁港旅遊服務中心，實際遊戲區在旁邊步行可達。」）。**不得把 `name` 改成地標名**（那會把場館身分換成一棟建築或路口）。

## 台／臺用字

- **`city`、`address`、縣市 chip**：一律「台」（台北市、台中市），方便篩選與常見搜尋。
- **`name`**：對官方全銜用「臺」（臺北市立動物園、臺中公園、國立臺灣科學教育館）。不要為了跟 `city` 一致而把官名改成「台」。
- **來源機構名**可跟官網用「臺」（臺中市政府、臺北旅遊網）。
- 麗寶樂園渡假區多入口維持一針，不拆成多筆。

## 分類契約（type 與 indoor）

- **`type`**：場館家族，供類型 chip 篩選；合法值：`公園`、`室內樂園`、`主題樂園`、`博物館`、`動物園`、`農場`、`其他`
- **`indoor`**：物理上是否以室內為主（雨天備案）；與 `type` **獨立**
- **主題樂園**：戶外或混合式主題／遊樂園（如六福村、兒童新樂園）；通常 `indoor: false`
- **室內樂園**：以室內遊樂設施為主的商業場館（如卡司‧蒂菈樂園）；須 `indoor: true`
- **動物園**：以動物展示為主的園區（如臺北市立動物園、新竹市立動物園）；不再歸入 `其他`
- **Invariant**：`type` 字串含「室內」者必須 `indoor: true`；每個 `PlaygroundType` 至少一筆資料
- **`tags`** 可保留「室內放電」等描述性標籤；**不得**再作為 `type` 值

## 分級覆蓋門檻（Wave 1+）

以**縣市**為單位追蹤覆蓋；達標後可在 UI 標示該縣「已覆蓋」或「部分覆蓋」。

| 分級 | 定義 | 覆蓋門檻 |
|------|------|----------|
| **Tier A** | 六都＋新竹縣市 | ≥ 8 筆有效收錄 |
| **Tier B** | 其他縣市（非離島） | ≥ 5 筆 |
| **Tier C** | 離島、人口較少縣市 | ≥ 3 筆，或標示 **partial**（≥1 筆且 editorial 認定已足供起步） |

未達門檻的縣市：地圖可顯示「涵蓋建置中」，不捏造 filler 點位。

## 覆蓋 ledger 概念

`coverage ledger` 為 editorial 追蹤表（可放 issue／試算表／後續 `data/playground-coverage.ts`，Wave 0 先以文件＋ TODOS 登記），每列一縣市：

- `tier`（A／B／C）
- `count`（repo 內有效筆數）
- `status`（`none`／`partial`／`met`）
- `lastWave`（最近一次資料波次，如 `wave-0`、`wave-1`）
- `notes`（缺什麼類型、待複核場館）

ledger **不**進使用者-facing UI 細節；PlayMap 僅顯示摘要狀態（由 `coverageHeadline()` 從可造訪場館現算，勿把舊 Wave 的縣市／筆數當現況）。合輯與 census 以 [`lib/play-map/playground-baseline.ts`](../lib/play-map/playground-baseline.ts) 為準，摘要見 [PLAYGROUND-BASELINE.md](./PLAYGROUND-BASELINE.md)。

### 波次對照（摘要）

| 波次 | 縣市 | 狀態 |
|------|------|------|
| Wave 1 | 台北市、新北市、基隆市、桃園市 | 達標 |
| Wave 2 | 新竹市、新竹縣、苗栗縣、台中市、彰化縣、南投縣、雲林縣 | 達標 |
| Wave 3+ | 嘉義以南西台灣／宜花東／離島 | 待擴充 |

**Wave 3 併行目標 — 室內／雨天備案覆蓋**：室內／免費／合輯現況以 [`lib/play-map/playground-baseline.ts`](../lib/play-map/playground-baseline.ts) 重算為準，不要抄舊 Wave 的 indoor 比例。`室內樂園` type 全站仍僅 1 筆；彰化縣與苗栗縣 indoor 仍為 0。合輯 registry 目前沒有 indoor family。依「不捏造 filler 點位」原則，先不要為了合輯硬標室內。各縣至少 2 筆室內為下一階段門檻。

## 發現路徑（CRITICAL-R A）

| 裝置 | 行為 |
|------|------|
| **桌面 Top bar** | 主列含「親子景點」→ `/for-parents/play-map`（路徑不另開 `/play-map`） |
| **行動抽屜 · 家長組** | 「📍 親子景點」→ `/for-parents/play-map` |
| **桌面輔助** | `/for-parents` 工具卡仍可進景點地圖 |

## UI 與 DESIGN 對齊

- 導覽稱「**親子景點**」；頁內 H1「**親子遊樂地圖**」（工具頂列，非行銷 hero）
- 「宇宙地圖」僅指 `/adventures`，三者不互換
- 瀏覽模式互斥：**卡片**（預設目錄）｜**地圖**（Leaflet／OSM）；桌面亦不並陳雙面板
- 篩選面：首屏 **一列主控制**（離我最近／免費放電／室內＋次要「篩選」）；點篩選才展開縣市／類型。預設**不鎖縣市**（全部已收錄）。室內／免費不在篩選面板重複。
- 詳情 Sheet：地圖點選先精簡（名稱＋標籤＋導航），卡片點選開完整（「帶小孩時」＋核對年月）；來源預設收合。「在地圖看」放在完整 sheet，不與卡片主按鈕並列。
- 地圖／儀表板工具頁寬度上限 1100px（豁免一般 640px 單欄）
- 真實地圖 overlay（縮放鍵／cluster／mapHint）可用 `--map-chip*`；頁面層 chip／Sheet **不**共用。OSM tile **禁止** invert（含夜間主題）

## Editorial SOP（新增／更新一筆）

1. 從官方或公部門來源確認名稱、地址、座標、適齡、收費、營業時間；**`name` 須為現場招牌／官方場館本名**（具名導航不再靠座標自我糾錯）。通用名（如青青草原）搜尋不穩時填 `mapsQuery` 消歧，**不要改 `name`**；不可把兩個場館黏成一筆（如紙教堂＋新桃花源農莊）。`city`／`address` 用「台」，官名用「臺」（見「台／臺用字」）
2. 若僅有社群候選 → 找到官網或政府頁面後才可寫入
3. 商業場館：填 `officialUrl`（**先實際開啟確認可連通**）；票價／營業易變提示交給 UI，勿寫進 `tips`；分層收費寫 `feeNote`
4. 寫入 `sources[]` 與當日 `lastVerified`（須在 365 天內）；`sources[]` 與 `officialUrl` 的每個 URL 都須實際點開驗證。`tips` 必填，寫「帶小孩時」會問的場館專屬資訊，並對到 `facilities`／tags，不寫全站套話。
5. `name` 正確但搜尋不穩時才填 `mapsQuery`；有把握的 Place ID 才填 `placeId`（本輪可不填）。導航只能指到鄰近地標時，見「name 與 mapsQuery 的分工」

> **連通性稽核（2026-08-11）**：全量 60 個 URL 實測後修正 10 筆地點的死連結，其中 4 個網域已不存在（多為拼字錯誤，如 `tmoca` 應為 `tmofa`、`puhsin` 應為 `pushin`）。
> 連通性無法進 CI（不打外網），改由 `data/playgrounds.test.ts` 的 `RETIRED_DOMAINS` 清單擋住回歸；**新增或搬遷網域時請一併更新該清單**。
> 建議每次 Wave 收尾各做一次全量連通性稽核。注意部分政府站台（`*.tycg.gov.tw`）有 HiNet bot 防護，自動化會回 428，需人工確認。
6. 更新該縣 coverage ledger 計數
7. `npm test -- data/playgrounds.test.ts` 通過後合併

## 相關文件

- 視覺與命名：[DESIGN.md](../DESIGN.md)
- 資料型別：`data/playgrounds.ts`
- 合輯／census：[`PLAYGROUND-BASELINE.md`](./PLAYGROUND-BASELINE.md)、`lib/play-map/playground-baseline.ts`
- 家長端其他資料：[FOR-PARENTS-DATA.md](./FOR-PARENTS-DATA.md)
