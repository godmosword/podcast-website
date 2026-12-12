# TODOS

> **成長主戰場（2026-06 共識）：** **A** Spotify／Apple 平台收聽與訂閱 · **B** Threads／IG 短內容導流。
> 官網定位：每集可分享的落地頁 + 訂閱轉換中心；「看圖聽故事」為差異化體驗，不與平台搶完整收聽。
>
> **產品主戰場（2026-06 STEM roadmap）：** 互動故事 × 車車 STEM 實驗室；詳見 [產品路線圖](#產品路線圖互動--stem--商業)。

> 格式：每項一段，行末標 `優先序 · 工時(人工) · 依賴`。工時 S/M/L。
> **紀律：** 條目打 ✅ 時必須附 commit hash。
> **資料基準（2026-09-22）：** `storiesByNewest()` **31 集**、最新 **`ep-31`**（2026-09-22，MVP 單封面）。
> **出圖落後：** 多頁插圖至 **`ep-29`（15 頁，`77429838`）**；`ep-25`／`ep-26`／`ep-27`／`ep-28`／`ep-30`／`ep-31` 仍為 `pageCount=1` MVP。最新全幕含 **`ep-21`（18 頁）**／**`ep-22`（24 頁）**／**`ep-23`（26 頁）**／**`ep-24`（19 頁）**／**`ep-29`（15 頁）**。
> 完整逐字稿覆蓋至 `ep-31`（ep-1–30 已 `--mark`；`ep-31` 中秋烤肉已校對；`ep-30` 已手切 18 幕，待出圖 `8ad9df05`）。`data/games.ts` 見下表。
>
> **現役遊戲（canon，對齊 `data/games.ts`）：** `candy-match` 車車消消樂 · `dino-sushi` 多多壽司屋 · `coloring-book` 繪本塗塗鴉 · `orange-express` 小橘特快車。`block-drop` 方塊轉轉已下架，`/games/block-drop` 永久導向 `/games`。
> **歷史 slug：** `kart`／`pirate-kart`／`car-star`／`car-mission` 已退役，見 [archive](./docs/archive/TODOS-completed-2026-07-11.md)。

> **商業化切割（2026-07-17）：** 本輪先完成不依賴會員身份的資產、通知、量測與依賴穩定化；家長會員帳號、會員 entitlement、訂閱付款與 Stripe 明確保留在 [STEM-P4 商業化](#stem-p4--商業化) 待辦，不在本輪誤做半套付費牆。

---

## 現役隊列（2026-07-11）

### pending

- **多多壽司屋領獎與進展：工程完成，真機與兒童體驗待驗**（2026-11-06；計畫 `docs/plans/2026-11-06-dino-sushi-progress.md`；試玩項目見 `GAME_PHYSICAL_DEVICE_QA.md`）：自由做送過一盤才能結束，保底不送成就貼紙；通關後主鈕前進下一天；標題只顯示可玩的 4 天；感謝泡泡與貼紙書改用去背貼紙，頭像放大，上一位的謝謝下一單出來 0.6 秒就收。
- ✅ **多多壽司屋存檔失敗與最愛**（2026-11-07 外部審閱）：localStorage 滿了（`QuotaExceededError`）時，第 1–3 天的星星留在記憶體、回報排隊，結算照常、下一天照開，「再存一次」或下一輪存得進去時一起補；提示放進結算對話框，焦點留在主鈕。自由做的最愛改從當輪托盤的家常料挑，種子 1–1000 全部做得出來。`e2e/dino-sushi-save-failure.spec.ts`、`adapter.retry.test.ts`（第 N 次寫入失敗，星星與活動紀錄不重複）守。關掉分頁就沒了，這是記憶體暫存的上限。見本 commit。
- ✅ **其他遊戲存檔滿了也可能跳錯誤頁**（2026-11-07）：三款共用 `SessionOutbox`（`lib/gamekit/progress/session-outbox.ts`），寫不進去就排著、不丟例外；消消樂、小橘結算出「再存一次」（`SaveRetryNotice`），存得進去時補同一筆、不重複發獎。`e2e/game-save-failure.spec.ts` 守。
- ✅ **結算焦點落在「+N」**（2026-11-07）：`GameEndStation` 開啟時明確聚焦主鈕，不再交給 `useFocusTrap` 的「第一顆」。
- ✅ **齒輪操作一致、著色完成面減法、小橘卡片示範**（2026-11-07 外部評估）：家長工具齒輪抽成 `AdultHoldGate`，短按顯示「大人請按住」、右下加小鎖；著色完成面把存圖／分享／列印／開新稿／看故事收進「給大人」；小橘卡片補「滑進停車條、停在綠區」示範。真機與試玩項目見 `GAME_PHYSICAL_DEVICE_QA.md`（同時拿掉已下架的 Block Drop、補小橘專項與四款短時試玩）。
- ✅ **遊樂園大海報仍畫著堆方塊**（2026-11-07 → 11-13）：桌機、手機各生 1 張（`scripts/generate-games-hub-hero.ts`，images.edit＋定裝照參考，使用者在審圖台核可），招牌換成著色本、消消樂、壽司屋、小橘四塊，堆方塊拿掉。桌機版第 3、4 塊招牌擋住拱門中央與星星，使用者看過照收。手機只露出中段，星星與兩台車照舊在畫面外。提示詞紀錄在 `docs/art-prompts/games-hub-hero-*.txt`。設計審（Opus）Approve，留著的小地方：手機露出那條底部還有一小截多多（`object-position` 從 42% 調到 36–38% 可清掉，招牌仍完整）；小橘卡片的小圖示像膠囊，之後可換成車頭臉。`art · S`
- ✅ **遊戲頁夜間 token 沒跟著鎖奶油**（2026-11-08）：`GamePageShell` 夜間區塊照 `:root` 的式子重宣告衍生 token（`--surface-elevated`、`--hairline`／`--line`、`--accent-ink`→`--cta-quiet-fg`、`--cta-soft-*`、`--focus-ring`），結算「回遊樂園」連結與按鈕邊線晚上看得清楚；粉彩、陰影也指回日間，同一組 token 套到 body（portal 的家長工具面板夜間深底深字一併修好），夜間灰紫外框不套在這四款；`GamePageShell.module.css.test.ts` 守。著色完成面遮罩提到 94%。
- **四款短時試玩後再決定**：壽司屋後期玩法（客人喜好、多種可接受配方、主題創作）、小橘新路線／目的地、消消樂第一關長度與任務辨識、小橘城市窗景美術（景深、材質、地標），都等 `GAME_PHYSICAL_DEVICE_QA.md`「四款短時試玩」的記錄。`game · L · 需試玩`
- **多多壽司屋短螢幕舞台：工程完成，真機與兒童體驗待驗**（2026-11-07；計畫 `docs/plans/2026-11-07-dino-sushi-stage-focus.md`）：舞台 ≤240px 多多放大到 100–116px、排隊站到右邊，吃的時候字卡改短句、捲回多多的臉，短手機抬頭單列，結算主鈕帶著下一位朋友、一屏放得下。試玩項目見 `GAME_PHYSICAL_DEVICE_QA.md`。
- **多多壽司屋像一家真的壽司店**（2026-11-08 實玩回饋 7 點；計畫 `docs/plans/2026-11-08-dino-sushi-real-shop.md`）：`game · L`
  - ✅ PR-A 客人吃、輸送帶送餐、朋友坐櫃台同比例、舞台放大、拿掉草莓與布丁（已收集的貼紙保留、不再送）。真機項目見 `GAME_PHYSICAL_DEVICE_QA.md`「櫃台送餐」。
  - PR-A 設計審（Opus，11-09）兩個 MUST 已修（點餐時多多不用愛心眼、愛心改到客人身上；桌機泡泡與謝謝改到客人正上方）。SHOULD 留待下一輪（可併 PR-B 的「好吃」表情一起做）：咬一口改兩口、中間沒有空拍；謝謝至少停 1.2 秒（送餐鎖定拉到約 2.4 秒、點畫面可跳過）；矮舞台謝謝只剩頭像且漂到最右邊；送餐起點在多多嘴前、落點擋住客人的臉；直向排隊第一位比坐著的客人還像主角（橘木台）；同一天排隊有重複的朋友；桌機排隊木台壓在迴轉帶上；裝飾盤從坐著的客人底下經過；320 寬泡泡蓋住客人、客人只有多多的六成；送出鈕上的頭像 34px 太小；舊客人沒有離座就消失。`game · M`
  - PR-B 付費生圖（兩輪、每輪先列清單等確認）：
    - ✅ 第一輪（11-09）：軍艦、手捲、鮪魚沙拉重畫上線（`scripts/generate-dino-sushi-food.ts`，3 次呼叫、使用者核可三張）。手捲前片從新圖切 37%；軍艦飯面跟海苔邊一樣高，不需要前片。鮪魚沙拉偏橘粉，跟鮭魚的區分等試玩再看。
    - 第一輪設計審（Opus，Approve with changes）已套：手捲上的鮭魚放大冒出筒口、三樣料時中間那格抬高（扁的鮪魚沙拉排中間才露得出來）。留待試玩：鮪魚沙拉跟肉鬆顏色接近、托盤又相鄰，3–4 歲可能拿錯（泡泡 28px 小圖最難分）；軍艦只放一樣料時兩側露一圈飯；軍艦三樣時兩側的料略壓到前面海苔（要更寫實再比照手捲切前片，約 47%）；手捲前片切線是直線，大圖上料的下緣切得很平（可加 2–3px 柔邊）。
    - ✅ 第二輪（11-10）：9 張＋重生 4 張（使用者在審圖台逐張決定）。上線：鮭魚卵、鰻魚、干貝三張配料圖（PR-C 才進托盤），小紅、安安、鈴鈴、東東、香香五張「好吃」臉（座位上咬下去到開心那一拍換上）。阿樂的好吃臉使用者選不要，維持原本的臉。第一版教訓：好吃臉要寫明臉在車上的位置，否則會在擋風玻璃多畫一張臉；配料要寫明不要底座、不要飯。
    - 肉鬆跟新的鮪魚沙拉顏色接近：PR-C 排托盤時讓兩者不相鄰，試玩再看要不要重畫肉鬆。
    - 第二輪設計審（Opus，Approve with changes；手機上愛心與星星的位置已修）：干貝在奶油色托盤格與白飯上對比弱，PR-C 進托盤前要加陰影、細描邊或換格子底色；鮭魚卵與玉米都是一堆圓球，只靠顏色分，用灰階檢查一次。
  - ✅ PR-C 真實配方（11-10）：每單都是真實配方（`recipes.ts`）、托盤由訂單決定、第 1–4 天腳本重寫、家常料加入鮭魚卵／鰻魚／干貝、甜點四張貼紙退役（總數 29）。鮪魚沙拉與肉鬆在托盤一頭一尾。
  - 刷牙與甜點反應的程式還留著（`reactions.ts` 的 sweet 分支、`round.ts` 的 brush、多多的牙刷鈕、`ToppingKind` 的 sweet），甜點下架後已經走不到，找時間一起拿掉。`game · S`
- **多多壽司屋後續**（2026-11-06 評估留下）：`game · M · 需試玩`
  - 後期玩法與難度：獨立項目，等兒童試玩後另開計畫，看記錄決定先加挑戰還是先改操作，例如辨認客人喜好、在幾個可接受的料裡選、主題創作，保留沒有倒數、可修正的節奏。`difficulty.ts` 舊檔位要接回或刪除一起決定。長線成就 10-17 決定不做。
  - ✅ 排隊角色懸在牆上：腳下加側視小木台（2026-11-08）。桌面店面上方留白偏多仍在。
  - ✅ 「點成品換飯、點小盤移除配料」：提示指到時冒出角標（成品 ⇄、料位「放回去」↓），平常不畫（2026-11-08）。
  - 「一次做對」只看第一次送出，中途換錯或跟提示也算；星星只當鼓勵，不代表獨立掌握。
  - ✅ 謝謝膠囊蓋住櫃台旁同一位朋友的眼睛：11-07 舞台調整後四種尺寸都沒蓋到臉，`dino-sushi-kitchen.spec.ts`「字卡和謝謝都不蓋住客人（每一單）」守（2026-11-08 截圖確認）。
  - 主鈕閒置提示（手指＋光環）：設計審建議，先看試玩「進展引導」再決定。
  - ✅ 夜間結算的「回遊樂園」連結偏淡：跟著遊戲頁夜間 token 一起修（2026-11-08）。
  - ✅ 下一天朋友的貼紙沒預載：開始第 N 天就先載第 N+1 天的臉（2026-11-08）。
- ✅ **新集上架流程的自動化缺口**（2026-11-04；計畫 `docs/plans/2026-11-04-new-episode-automation.md`）：封面 WebP／AVIF 由同步產生、缺檔擋驗證、播放器退回 JPG；未校對的新集可先沒主題（`theme-pending`），`--mark` 後才擋；字幕覆蓋不足會重試，仍不足就失敗；backfill 只在有開著的 PR 時才接 `sync/apple`，推之前再看一次（轉錄途中 PR 可能已合併）。真的新集還沒走過一輪，下一集上架時確認（見 `docs/EPISODE-WORKFLOW.md`）。見 PR-S1。
- ✅ **舊字幕開頭缺口、只→隻、沒校對的新集沒人提醒**（2026-11-05；計畫 `docs/plans/2026-11-05-subtitle-followups.md`）：`ep-12`、`14`、`15`、`16`、`17` 補回開頭（只往前加）；OpenCC 誤轉修正，同步再處理不再簡轉繁；看門狗維持一張彙整 Issue（`content-pending`）。
- **聽一次補回的開頭**：上面五集的開頭由轉錄稿校對，沒有人聽過。特別聽這幾句：`ep-15` 20.7 秒「長病毒了」、約 30 秒有一句聽不出來先留空、40 秒「我有聽到」；`ep-16` 約 26 秒 Bonbon 的回答先留空；`ep-17` 34.6 秒「然後深呼吸吐氣」、36 秒「我想要找爸爸媽媽」、42.8 秒「可以請爸爸媽媽幫忙」、70.4 秒「貓貓在敲門」。改完重新 `--mark`。`content · S · 需聽音檔`

- **「關於我們」頁內容待 Kaiyi 決定修改方向。**

### 正式站持續改善（2026-12-08）

> 接 11-29 審核看板（批次 1、2 已上官網）。固定巡檢節奏見 [PRODUCTION-RELEASE-GATE「官網持續改善節奏」](./docs/PRODUCTION-RELEASE-GATE.md#官網持續改善節奏)。留言牆「關閉」的定義（看板 2-1）先不處理。

- **R1 ep-40、ep-41 上官網**：歸主題、校對、`release:approve`（#376）。`content · S`
- **P1 量測基準**：`measure:mobile` 加 390×844／CPU 4×／4 Mbps／100 ms 條件，`measure:mobile:official` 對官網量修前基準。`eng · S`
- **P2 播放器先顯示封面**（看板 3-1）：伺服器端先輸出封面，播放器載入前就有圖、不跳版。`eng · M`
  - 2026-12-08 PR 開出：骨架先畫第一張插圖（字幕帶、夜間底色跟播放器一樣）。本機同條件交錯 5 輪：390×844／CPU 4×／4 Mbps／100 ms 的 LCP 2320→1412 ms，1.6 Mbps 慢網路 5160→3416 ms，CLS 0。推 release 後跑 `npm run measure:mobile:official` 對照 [官網基準](./docs/qa/mobile-performance/official/REPORT.md)（播放頁 2412／5404 ms）；iPhone 真機看接手那一下有沒有空一幀。
- **P3 壽司屋延後預載**（3-2）：標題封面載完才預載；保留「素材沒好不進可操作畫面」。`eng · S`
  - 2026-12-08 PR 開出：封面載完才抓廚房素材，只等第一屏要畫的（店面、飯底、食材、多多一開始的表情），按得快時開始鈕顯示「準備中…」最多 2.5 秒。**LCP 沒有變快**：本機同條件交錯 5 輪，390×844／CPU 4×／4 Mbps／100 ms 1924→1936 ms，1.6 Mbps 3902→3898 ms，CLS 不變。原因是標題頁掛上前遊戲載入畫面已經抓過封面，舊的預載本來就沒跟封面搶到。這張 PR 的價值是體驗：按得快時不會進到圖還在一張張冒出來的廚房。iPhone 真機看「準備中」那一下順不順。
- **S1 分享圖與文案**：另外 14 頁改用 `pageSocialMetadata`；樂園地圖「通知我開幕」改「寫信許願」（2-3）。`eng · S`
  - 2026-12-10 PR 開出：14 頁都帶首頁分享圖（og:image、twitter:image），加測試擋下以後再有頁面自己寫 openGraph 卻沒帶圖；樂園地圖三處開寄信的鈕改「寫信許願」（加信封圖示）、信件主旨改「許願｜島名」；真的送出表單的鈕改「送出島嶼許願」，沒留 Email 就不再說「開幕時通知你」。
- **O1 Sentry 收緊後開 DSN**：先做下面「Sentry 送出前再收緊」四項，再由負責人在官網專案設兩個 DSN。`eng · S · 使用者手動`
  - 2026-12-10 PR 開出：四項收緊與假收件端測試都做了（見下方「Sentry 送出前再收緊」）。合併後由負責人照 [PRODUCTION-RELEASE-GATE「Sentry」](./docs/PRODUCTION-RELEASE-GATE.md#sentry-開-dsn) 在官網專案設 DSN。
- **P4 /stories 首屏**（3-3）：用 Safari 可視高度（約 660–750px）驗收「選擇主題」進首屏，依 P1 數據決定縮哪裡。`design · M · P1`
  - 2026-12-11 PR 開出：P1 量到 /stories 的 LCP 不慢（慢網 1336ms），問題在版面——最新一集 1:1 滿寬封面約 570px 高，「選擇主題」在 835px。手機改成封面在左、文字在右（和桌機同一種），卡高約 230–250px；390×664、375×553 兩種高度下「選擇主題」都在第一屏（約 491–535px）。封面 `sizes` 跟著改，390px 不再抓 1200 寬的圖（52→28 KB）；LCP 沒變（看板條件 580→568ms、慢網 944→976ms）。「常聽的故事」改排在選單下面：排在上面時，有收藏的人在慢網下 CLS 0.19–0.44（hydration 後插進來把選單推走）。「找故事」標題與筆數寫死行高，換品牌字型時不再上移 4px。有收藏的人仍有 CLS 0.05（1 則）–0.10（3 則）：選單不動了，但目錄頂端露在第一屏底的那一截會被往下推；要歸零得在 paint 前就知道有沒有收藏（後續）。
- **Q1 發行清單寫回品質檢查**（4-2）：`release:approve` 跑官網版 `verify:release-content`，結果寫進 `qualityCheck`。碰發布閘門，L3 三審。`eng · S`
  - 2026-12-12 PR 開出：approve 有 blocker 就結束碼 2、一個檔都不寫；revoke 記 passed／failed／not-run、不擋下架；`npm test` 守門測試不看 status、每次重跑，並核對清單與素材表。現在的清單仍是 `not-run`，下一次真的核准才會寫入。延後：
    - 把「通過」綁定內容雜湊，部署端再核對（目前靠守門測試在每個 CI 跑過的 commit 上重驗）。`eng · M`
    - 兩個程序同時 approve／revoke 時後寫的蓋掉先寫的（原本就有；各自 worktree 時衝突會在 git 合併出現）。`eng · S`
    - revoke 本身的韌性（原本就有）：`git rev-parse HEAD` 失敗會在寫檔前中止；清單、素材表、`sw.js` 依序寫入，中途失敗會留下不一致。`eng · S`
    - probe 讀 JSON 失敗時跟「內容不符」分開報（例如壞掉的 scenes 檔現在被當成 0 幕）。`eng · S`
    - 單獨的「只重新檢查、不核准」命令；目前用重新核准一集已上架的集來刷新紀錄。`eng · S`
    - 對抗審 cursor-agent／grok 未登入，要負責人 `cursor-agent login`（見 AGENT-FAILURES 12-12）。`ops · S · 使用者手動`

### SEO／GEO：程式項目完成，正式網域與營運檢查待辦保留（2026-11-07）

> 2026-11-06 曾以 https://podcast-website-mu.vercel.app 和 main 原始碼覆核。網域仍未決，因此本次只完成不依賴網域選擇的程式項目；正式網域上線後仍須用新網址重查 canonical、sitemap、OG、robots、`llms.txt`、Search Console，以及各平台與 Linktree 的外連。
>
> 2026-11-17：自訂網域已上線為 https://carcarplayground.com（www 會 308 轉到主網域）。下面 Search Console、平台與 Linktree 等人工作業仍未做，維持未勾。
>
> 2026-11-22：用正式網址重查過（官網 build `c0af2130`）。canonical、og:url／og:image、robots 的 Sitemap 行、sitemap.xml 的 227 筆、feed.xml 的 41 筆連結都指向 carcarplayground.com；`llms.txt` 用相對路徑；http 和 www 都 308 轉到 https 主網域。同一個 commit 的 `live-domain`（verify:geo-live＋IndexNow）也全綠。剩下的都要使用者登入各平台手動做，條目標「使用者手動」。
>
> 2026-11-23：使用者回報 Search Console／Bing 的驗證與 sitemap 提交已完成。後續手動項目見「必做」的平台與 Linktree、「應該做 · GEO」的要求建立索引與 Bing IndexNow 紀錄、「以後再確認」的索引涵蓋。

**必做**

- **平台與 Linktree 補上本站：** 2026-11-06 覆核，Apple、Spotify 的單集文案與 https://linktr.ee/bonboncarstory 都還沒連到這個網站。正式網址已定為 https://carcarplayground.com（2026-11-17 上線），這項仍待補：在 Apple、Spotify 的單集說明和 Linktree 加上 `https://carcarplayground.com`。2026-11-24 重看，Linktree 頁面仍沒有這個網址。屬營運，使用者手動。`ops · S · 使用者手動`
- ✅ **PodcastSeries 的 YouTube sameAs 修正：** `platformShowUrls()` 保留 YouTube 播放清單的 `list`，只剔除追蹤參數；`verify:geo` 允許並驗證 YouTube playlist ID 與 Facebook profile ID 這兩種必要參數。播放清單要不要改連頻道仍見 [品牌標誌合規後續](#品牌標誌合規後續2026-10-12) 的「YouTube 連結」；目前保留原播放清單連結。
- ✅ **子頁 OG 與 Twitter metadata：** `/stories`、育兒文章、國外旅遊、電子報、關於與主題都明確輸出 og:image 和各頁標題、說明、分享圖；國外旅遊列表與有封面的文章使用封面，其他頁使用預設吉祥物圖。
- ✅ **家長文、旅遊文、電子報的 BlogPosting：** 三類文章頁輸出 BlogPosting JSON-LD，並在內文標出作者馬米；作者名稱與個人頁連結來自共用作者資料。

**應該做 · SEO**

- ✅ **RSS alternate：** 首頁 head 宣告 `application/rss+xml` 並指向 `/feed.xml`。
- ✅ **國外旅遊列表說明：** 導言改為目前實際收錄的名古屋、北陸與小松之杜親子旅遊內容。
- ✅ **主題數口徑：** `/stories` 明確稱 7 個「精選成長主題」；`/topic` 稱 16 個「主題標籤」，不再把兩種篩選分類說成同一組成長主題。
- **部分文章 slug 仍是 `vocus-<id>`：** 手寫篇用英文短名，同步篇是 `vocus-<方格子 contentId>`（`data/parent-articles.ts` 註解，`scripts/lib/vocus-articles.ts`）。可以之後再改；改的話保留舊網址轉址。`content · S · 可後做`
- ✅ **自訂網域上線後重跑搜尋設定：** 2026-11-22 用 https://carcarplayground.com 重查，canonical、sitemap、OG、robots、RSS 都指向正式網域（官網 build `c0af2130`）。Search Console 見下面「Search Console／Bing Webmaster 提交」那條。見 [M0a](#修正版執行順序)。

**應該做 · GEO**

- ✅ **`public/llms.txt` 路由地圖：** 移除不存在的 dashboard，加入育兒文章、國外旅遊與電子報索引及單篇路由。
- ✅ **Organization sameAs：** 加入 Instagram、Threads、Facebook、Linktree 與各收聽平台；Facebook 的 profile ID 和 YouTube playlist ID 均保留。創作者個人實體的 sameAs 仍依 [待議：主持人／創作者實體強化](#待議主持人創作者實體強化) 決策。
- ✅ **Search Console／Bing Webmaster 提交：** 2026-11-23 使用者回報完成驗證並提交 `https://carcarplayground.com/sitemap.xml`（`d3f2bceb`）。從外面只查得到 DNS 的 `google-site-verification` 紀錄；sitemap 有沒有被接受、Bing 的狀態要登入後台看。`INDEXNOW_KEY` 2026-11-20 已設好，push `release` 後由 `live-domain` 自動送出。
- **Google 要求建立索引：** 在 Search Console「網址審查」貼上首頁、`/about`、`/story/ep-39`（`/for-parents` 已 308 轉到 `/about`，不用送），各按一次「要求建立索引」；之後每次新集上官網，對新的 `/story/<slug>` 做一次。步驟見 `docs/GEO.md` §6。`ops · S · 使用者手動`
- **Bing 看 IndexNow 紀錄：** 到 Bing Webmaster 的 IndexNow 頁籤，看有沒有自動送出的紀錄。CI 端 2026-11-21（`c0af2130`）送出 3 個網址、回 HTTP 200。步驟見 `docs/GEO.md` §6。`ops · S · 使用者手動`
- **GEO 每週量測：** GSC／Bing Webmaster／Vercel logs／AI prompt baseline 五題，見 [GEO 營運基礎](#geo-營運基礎crawler-政策indexnow逐字稿verifygeo) 與 `docs/GEO-BASELINE.md`。`ops · S · 使用者手動`

**以後再確認**

- **索引涵蓋還沒核實：** 2026-11-06 覆核時 `site:` 搜尋看不出收錄範圍。Search Console 已在 2026-11-23 提交 sitemap，約一週後到 GSC 的「網頁」報表看收錄了多少頁；把數字或截圖給 agent，一起看未收錄的原因。sitemap 目前 227 筆，可當對照。`ops · S · 使用者手動，約 2026-11-30 後查`
- ✅ **http 轉 https 在一個環境不確定：** 2026-11-22 重測正式網域：`http://carcarplayground.com/`、`http://www.carcarplayground.com/` 都 308 轉到 https，`https://www.` 再 308 轉到主網域，沒有再出現 Pingora 500（官網 build `c0af2130`）。只從一個網路環境測過；再有人回報 500 就重開這條。

### 切站後的技術收尾（2026-11-24）

> 2026-11-26 三項都做完，上了 main。官網追 `release`，要等下次快轉 `release` 才生效。

- ✅ **Sentry 升 11：** 升到 11.14.0（11.17.0 才發布一天，中間沒有安全修正），`npm audit` 0 項。11 拿掉 `sendDefaultPii`，不設就預設全收，新增 `SENTRY_DATA_COLLECTION` 全部關掉；效能 span 另過 `sanitizeSentrySpan` 拿掉網址參數。用本機假收件端比對正式 build：v10 會把 query、cookie、標頭、UA、Authorization 放進效能資料送出，v11 這版都沒有，前後端錯誤照樣收得到。`a4e1956f`
- ✅ **`vitest.config.ts` 改成 `.mts`：** `__dirname` 換成 `import.meta.dirname`，`tsconfig.json` 補 `**/*.mts`，Vite 的 native loader 警告消失。`42ccc916`
- ✅ **`podcast-website-official.vercel.app` 可被收錄：** Vercel 文件沒寫網域設定能轉 vercel.app，改在 `next.config.ts` 用完整 host 比對整站 308 轉到正式網域（`lib/official-alias-redirects.ts`）。單次部署、分支網址、實驗站都不轉。快轉 `release` 後用 `curl -I https://podcast-website-official.vercel.app/` 確認回 308。`413c0c94`
- **Sentry 沒有 DSN：** 2026-11-24 查，官網前端 bundle 沒有 `NEXT_PUBLIC_SENTRY_DSN`，目前不回報前端錯誤；伺服器端的 `SENTRY_DSN` 從外面看不到。要開就在官網專案設兩個 DSN（build 時要有 `NEXT_PUBLIC_SENTRY_DSN`），再到 Sentry 確認前端與伺服器各收得到一筆錯誤。`ops · S · 使用者手動`
- ✅ **Sentry 送出前再收緊**（2026-12-10，O1）：console breadcrumbs 不送，其他 breadcrumbs 網址去參數、文字去 Email；錯誤訊息、log、transaction、tags 去網址參數與 Email，contexts 只留 app／browser／cloud_resource／culture／device／nextjs／os／react／runtime／trace；伺服器與瀏覽器都設 `tracePropagationTargets: []`；瀏覽器拿掉 `BrowserSession`、伺服器拿掉 `ProcessSession`（有 release 就會送帶 `did`／IP 的 session，CI 抓到的）。request 只留網址與方法、堆疊不送區域變數、breadcrumb `data` 只留白名單鍵。假收件端比對做成 `lib/sentry-client.envelope.test.ts`（jsdom）與 `lib/sentry-server.envelope.test.ts`（Node），在 main 的設定上會紅。`eng · S`

### pending

- ✅ **補 darwin 視覺基準（小橘特快車第一版與第三輪）**：2026-10-27 在 Mac 以審查修正後的駕駛台補 23 張（`e2e/visual.spec.ts` 的「小橘特快車」）：標題選「自己開」390／1280 日間與夜間；開車中整個視窗：加速 P3（390 日間與夜間、1280 日間）、進站停車目標條（390 日間與夜間、1280 日間、844×390 橫式）、速限牌、隧道（390 日間與夜間，另一張減少動態）、鐵橋喇叭提示、對向列車、海邊（390 與 1280 日間）、停好開門乘客上完車；家長開「速度表數字」的儀表特寫；結算兩張（大司機三站綠區含指差確認與鐵橋打招呼，390 日間；慢慢看開過頭提示說原因，390 夜間）。前窗一律定格並關掉輕晃（晃動跟時間走，定格時也還在晃）。開車中的 19 張連錄兩次位元組相同，標題 4 張只有背景漸層 ≤37 像素、色差 ≤4 的雜訊。整套 112 passed／2 skipped。遊戲設定對話框沒錄，見下一條。見本 commit。
- ✅ **遊戲設定對話框在手機上超出畫面**（2026-10-27）：根因是 `GameChrome` 的 `.wrap` 用 `isolation: isolate`，遮罩的 z-index 200 只在層內比，頁面 sticky 抬頭（z-index 20）疊在上面。打開時外框標 `data-settings-open` 把整層抬到 200；對話框限高、框內捲，遮罩避開瀏海與主畫面指示條。消消樂、壽司屋、小橘特快車在 390×844、375×667、320×568、844×390、1280×800 都量過，`e2e/games.spec.ts` 補三款 × 375×667／844×390 的回歸測試（未修前 4 條紅）。順手修好消消樂「念出來」說明誤用壽司屋的文案。補小橘特快車遊戲設定 390 日間基準。見本 commit。
- **小橘特快車美術／UX 審查的後續**（2026-10-27 審查；第一批見上兩條，第二批 2026-10-28 PR #267，計畫 `docs/plans/2026-10-28-orange-express-art-batch2.md`）：
  - ✅ 前窗提示有圖示、出現時念一次；速限牌改三格亮幾格（B2）。`590f0db`、`7e83aa5`、`55ea01c`
  - ✅ 指差確認改貼窗柱的 56px 圓鈕，前窗中間 30%–70% 不被蓋；月台不再印「色塊」（B3、B12）。`aadba77`
  - ✅ 很矮的直式手機（375×553、最窄的手機）不捲就按得到車門，煞車每格 ≥40px（B4）。`36edb8f`、`8fc5c78`、`ec71839`、`dcc68bf`、`55ea01c`
  - ✅ 每站等級改色塊加「剛剛好／停到了」，星星只留整趟獎章；指差確認改寫次數（B5、B16）。`6d01ca1`、`7e83aa5`
  - ✅ 慢慢看煞車只排鬆、停、緊急三格；順手修爬行速度等於停住門檻、一拉煞車就停黃區（B6）。`458eccf`、`55ea01c`
  - ✅ 速度表紅帶只畫旗子後面一小段、速度旗放大（B7）。`ff89f4d`
  - ✅ 標題難度卡加圖示與難度小點；司機說明收進「自己開」卡片（B8、B9）。`6405ca5`、`2361e2c`、`7e83aa5`；收進卡片後小字落在選中的黃卡上只有 3.3:1（夜間），Mac 接手時加深並補 axe e2e。
  - ✅ 乘客上車往車門滑走、原位留勾（B11）。`248759e`
  - ✅ 停車柱前後不畫門形線柱；鋼軌近粗遠細；對向列車換淡紫腰帶（B13、B14、B18）。`59eeff3`
  - ✅ **重錄 darwin 視覺基準（第二批）**：2026-10-28 在 Mac 合併 main 後重錄，24 張小橘特快車基準全變（標題 4、開車中 17 含速度表特寫、結算 2、遊戲設定 1），新舊併排逐張看過，都是 B2–B18 有意的改動。重錄前整套跑一次：其他 57 張（含遊樂園卡片與 main 的電子報改動）都沒變；重錄後再跑一次 24 passed。見本 commit。
  - ✅ **封面與小橘貼紙（B1）**：2026-10-29 在 Mac 照計畫的 prompt 各生 1 張、各 1 次 API 呼叫，人工審過後 `--approve`：`cover.webp`（遊樂園卡片、標題主視覺）、`xiaoju-sticker.webp`（結算）與 `sm/` 副本，登記在 `public/games/v2/orange-express/SOURCES.md`。很矮的直式手機標題框改往下對齊 55%，笑臉不被切掉。設計文件第 9、17 節已改。darwin 基準重錄 11 張：小橘特快車標題 4、結算 2、遊戲設定 1，遊樂園 4（小橘特快車卡片換封面）；其他 102 張沒變，連錄兩次只有標題屏 ≤12 像素的背景雜訊，重錄後整套 113 passed。見本 commit。
  - ✅ **結算放小橘（B10）、桌機儀表放大徽章（B15）**：結算「到家了」上方放 96px 的小橘（貼紙生好前是向量小橘臉）；寬 ≥1000、高 ≥700 的桌機儀表徽章 88px。見本 commit。
  - ✅ **小橘徽章照定裝照重畫（B21）**：原本橘條橫過整張臉、沒有擋風帽，像藥丸。改成頭頂擋風帽、橘條從臉下面斜上去的正臉，儀表徽章與停車目標條上的小車共用。見本 commit；darwin 基準要在 Mac 重錄（開車中各張都有徽章）。
  - ✅ **標題畫面主視覺（B20）**：標題最上面一張有框的圖：直式手機全寬、高 `clamp(96px, 22svh, 200px)`，很矮的直式手機 72px；橫拿手機與桌機是跟封面一樣的 3:2 小框置中（橫拿 96px 高、桌機 `clamp(180px, 32svh, 280px)`）。封面是 SVG 暫代時用向量小橘站在山坡上，換成 `cover.webp` 就顯示封面。沒有另加標語。見本 commit。
  - ✅ **號誌與月台看得到才出題（B19）**：前窗補一座出發號誌（兩條軌道中間、只亮綠燈），號誌題整段都看得到；月台題改到月台近端八公尺內才出（0.52）。減少動態時號誌題期間相機停在起點。見本 commit。darwin 基準要在 Mac 重錄：出發附近的速限牌、對向列車、海邊幾張會多一座號誌；進站那張（0.5）的指差確認鈕會消失。同一個 PR 的 B21 徽章、B20 標題主視覺、B10 結算小橘、B15 桌機徽章也會改到：標題 4 張、結算 2 張、開車中各張（桌機 1280 的加速、進站、海邊徽章變大）。最好先跑完 B1 生圖、換上封面與貼紙再一起重錄。
  - ✅ **重錄 darwin 視覺基準（B19–B21、B10、B15）**：2026-10-29 在 Mac 重錄，B1 還沒生圖，標題與結算錄的是向量小橘暫代。小橘特快車 24 張變了 23 張（標題 4、開車中 15、結算 2、遊戲設定 1，速度表特寫沒變），新舊併排逐張看過，都是上面幾項有意的改動。整套另有全站選單抽屜 390 日間／夜間 2 張是 main 的電子報（#266）加了一項沒重錄，一起補。連錄兩次只有標題 390 夜間有背景漸層雜訊；重錄後整套 113 passed。B1 核准換上封面與貼紙後，標題 4、結算 2、遊戲設定 1 要再錄一次。見本 commit。
- **小橘特快車操作引導與局內美術審核**（2026-10-30，外部審核：駕駛台成立，幼兒操作引導與局內美術要再一輪）：
  - ✅ **提早按開門與 P0 用字**：慢慢看、小小司機門還沒亮就按只提醒、不扣星；大司機、小站長照扣。按下當下前窗右上（進站時由停車目標條）說「門亮了再按」，朗讀一站念一次、排在廣播後面；怎麼玩第三步改「門亮了再按」。動力 P0 從「停」改「不推」，「停」只留給煞車（#279）；設計審指出「不推」讀起來像「不要推」，PR-A 再改成「鬆」。
  - ✅ **PR-A 低齡桿面、矮手機前窗、第一次進站示範**（計畫 `docs/plans/2026-10-30-orange-express-guidance.md` 的 T1–T3）：慢慢看、小小司機兩根桿各三格（小小司機動力 P0／P2／P4），格上圖示＋常駐底色、讀屏只說字；低齡中間格只留門與停車燈，矮手機桿高 180px，320×568 前窗 139→215px、375×553 120→189px；小小司機、大司機＋小站長第一次進站兩拍示範，停好才算學會（小小司機最多三趟），示範那站不出月台題。P0 改「鬆」。見本 commit。
  - ✅ **PR-A2 停好時看得到的開心小橘**（計畫 T6a）：`XiaojuFace` 加 `mood`（平常／開心，只一種笑臉），停好（綠或黃）與開門時開心、倒車平常；停好那一刻停車目標條上的小橘放大到約 44px 一秒，減少動態只換臉。見本 commit。iPhone 真機要看一眼放大那半秒會不會糊（WebKit 可能拿 26px 點陣放大）；糊的話改成底圖畫 44px、平常 scale(0.59)。
  - ✅ **PR-B 前窗黏土化與站點地標**（計畫 T4a、T4b、T5）：配色對齊封面（奶油天空、粉綠山、飽和兩層綠、中暖灰道碴、咖啡枕木、深色鋼軌加奶油軌頂、暖色圓頭線柱遠處淡出）；黏土雲最多兩朵；月台亮邊、粗黃線、接地陰影；路旁圓團樹有禁區（`treeVisible`）；三站地標（摩天輪、坡上橘子大樹、回家紅屋頂小房子放左邊陸地）與站名牌、結算站卡的地標圖示。4 倍 CPU 節流下三種場景都是 60fps，不需要離屏快取。城市窗格改圓點沒做（效益低）。見本 commit。
  - ✅ **PR-B 設計審留下的（2026-10-31 已做）**：地平線加兩層圓頂雙綠山丘（後層 rgb(156,204,176)、前層 rgb(128,190,100)，前窗高 8–12%，桌機最需要）；道碴前景撒低對比圓石點＋道碴與草地交界一條沙色路肩；桌機寬畫面的路旁樹在號誌、速限牌、停車柱同側 ±N 公尺淨空；直式矮手機「回家」的小房子被提示框與乘客卡蓋住（改放右側或縮小）。→ 直式矮手機三個地標改站停車目標條右邊那一欄（`compact`，跟 CSS 同一個斷點）；地平線兩層圓頂山丘、道碴前景圓石點、沙色路肩、號誌與速限牌附近不長樹、桌機樹往外推。見本 commit。
  - ✅ **PR-C 停好後跟地標打招呼、地標章、乘客愛心泡泡**（計畫 T7、T6b）：`COURSE_RULES.landmarkGreet`（大司機、小站長）、`RunState.landmarkGreets`（跟指差確認、鐵橋分開數）、`landmarkTaskPending`；開門等人時喇叭黃圈＋朗讀一次（停好還沒開門時不出，先開門再打招呼），結算站卡打過的地標蓋黃色圓章＋「跟地標打招呼 N 站」，沒打的照常上色（只加不減）；不用亂數、不新增 PointKind。乘客上車 640ms 後冒愛心泡泡＋輕鈴，全上車讀屏說「朋友上車了」。見本 commit。
  - ~~**其餘走 `/agent-plan`**~~（2026-10-30 計畫六項已全部完成，原清單如下）：小小司機簡化檔位（少格、圖示、不顯示 P／B 代碼）；第一次進站示範「讓三角停進綠區」並連動強調煞車桿；前窗美術往封面的黏土質感靠（樹、雲、月台、建築的圓潤造型與陰影，保留透視架構）；每站一個醒目地標、停好與接到朋友時小橘表情與乘客回應；矮手機（320×568 前窗 139px）把高度還給前窗；大司機與小站長每站的小任務，讓重玩有變化。`design · L · 需計畫`
- **小橘特快車駕駛手感與技術空間**（2026-10-31 外部審查七點，計畫 `docs/plans/2026-10-31-orange-express-driving.md` 已核准，順序 F → E-1 → E-2 → G）：
  - ✅ **PR-F 拖桿容差、握把偏移、先鬆煞車、鍵盤一致**：拖曳要跨過格線再多 max(格高 15%, 10px) 才換檔；按在握把那一格記下偏移、不換檔，按別格當場跳；只認主指標、跟著 pointerId、處理 pointercancel。推了動力、煞車沒放、車不走 0.9 秒後亮煞車桿「鬆」那格（跟示範同一個黃框，脈動三下後靜止、減少動態只留外框）、桿頂小牌改「↓鬆」、朗讀一次「先把煞車放開」，所有規則組都有；停好門亮、門開著、暫停時不出現。↑↓ 永遠動力、←→ 永遠煞車，`aria-keyshortcuts` 與讀屏說明。新增 darwin 基準 2 張（先鬆煞車大司機、小小司機 390 日間）。見本 commit。
  - ✅ **PR-E-1 動力與煞車的反應時間**：分級時間常數（慢慢看即時），`physics.ts` 共用 `motionStep`，`predictStop` 改固定步長模擬，桿槽填色、速度表與馬達／煞車聲都顯示實際出力。單元 179 passed、e2e 146 passed、視覺 33 passed、4 倍 CPU 三場景 60–61 fps、production build 通過。iPhone 真機手感本輪依使用者決定先略過，保留日後實機調整 TODO。見 PR #287。
  - ✅ **PR-E-2 停車平順度**：大司機／小站長以 B2 以下或最後一段減速度低於 0.32 判平順；停好時播放「噗咻」或輕「咚」，急停只在畫面晃動開啟且未減少動態時點頭。結算只說一句正面回饋，低齡用保底句，統計合併成單列。單元 183 passed、e2e 148 passed；typecheck、lint、色彩稽核通過。見 PR-E-2。
  - ✅ **PR-G 提前減速與紅燈**：大司機／小站長在降速牌提示出現後、車比牌子快時先放動力或拉煞車，過牌時 ≤ 限速 × 1.1 記一次（輕鈴＋小橘開心一秒，結算一句話第一優先，≥2 次）；小站長第二站起關門即紅燈，對向列車由關門觸發（不再看 `passAt`），車尾過去轉綠＋叮（2.9 秒）；紅燈時推動力不走、號誌亮一圈、不出「先鬆煞車」與號誌題。見 PR-G。
- **小橘特快車減法與旅程**（2026-11-01 兒童試玩：大司機不到 2 分鐘到家、無感；計畫 `docs/plans/2026-11-01-orange-express-journey.md` 已核准，順序 H1 → H2 → H3 → 第二次試玩 → H4）：
  - ✅ **PR-H1 大司機減法**：圖示桿面（動力 [0,2,4]、煞車 [0,2,3,5]，「輕」矮停車柱）、兩盞燈、速度表不畫旗；拿掉速限牌／指差／鐵橋招呼（`COURSE_RULES.big`：`signs`、`pointing`、`bridgeGreet`、`speedFlag` 都 false）；`Station.slowZones` 語意上線（空）；桿槽填色改用桿上第幾格（`notchToStep`）。375×553 前窗約 185px。見 PR-H1。
  - ✅ **PR-H2 風景段與路線條**：站前插入風景段（`COURSE_RULES.big.journey`；風景段用站段前的負 `progress`，段號由 `sectionAt` 推導）、全程座標（`routePosition`）、上緣一條帶子（停車目標條＞前窗提示＞路線條）。見 PR-H2。
  - ✅ **PR-H3 沿途事件、任務卡、結算事件章**：小鴨（慢，`slowZones`）、平交道（喇叭）、揮手（喇叭）、賽跑（推到快）；每趟隨機排法（`eventPlan`）；開局任務卡；結算事件章列取代計數列。見 PR-H3。
  - ~~第二次兒童試玩~~：使用者 2026-11-02 決定跳過；觀察表留著 `docs/qa/orange-express-playtest/second-round.md`，之後想試再用。
  - ✅ **PR-H4a 不靠試玩的調校**：新手腳本量時間（`novice.ts`：有旅程中位數約 96 秒、沒旅程約 42 秒）→ 風景段從 1 拉長到 1.4（推估真的孩子約 3 分鐘，提示到事件約 4.5 秒）；4 倍 CPU 降速 60fps；夜間基準。見 PR-H4 執行紀錄。
  - ✅ **PR-H4b（不試玩）**：只做審查已有明確建議的——事件做到小橘開心 1.6 秒、任務卡收好後路線條章依序彈一下、結算朋友頭像靠在小橘旁（不多一列）。事件難度、造型、提示字、段長維持現狀（沒有孩子的資料不調）。
  - 第二次試玩後評估：任務卡與路線條給小小司機。
- **小橘特快車看得懂要做什麼**（2026-11-03 使用者試玩四組回饋：儀表板要簡化、要更明顯知道做什麼、場景呆板、任務目標不明確；計畫 `docs/plans/2026-11-03-orange-express-clarity.md` 已核准，順序 J1 → J2 → J3）：
  - ✅ **PR-J1 一次只亮一個**：`nextAction` 決定現在只該亮的控制（`data-next`＋手指，其他淡到七成）；取代事件格、示範、先鬆煞車、喇叭黃圈、車門光圈各自亮；小站長進站只亮整根煞車桿；新手腳本改照亮的做，照亮的準時拉在 30／60fps 與幀間隔不穩時都全綠。見 PR-J1。
  - ✅ **PR-J2 儀表板簡化＋朋友座位**：拿掉燈、桿頂狀態小牌、中間站名；常駐「接朋友」座位（`seats.ts`、`OrangeExpressSeats`，四組都有）；路線條拿掉頭像；前窗 390×844 381 → 416px（計畫目標約 430，要再縮桿子才到，沒做）；矮手機與橫拿的座位退路（只留臉／小圓點）。設計審留的後續：計畫寫的「上車冒小愛心」改成閃一圈朋友代表色、「到家整排亮一下」沒做（到家直接進結算）；燈拿掉後小站長自動輕煞只剩「叮叮」聲（高螢幕原本看得到橘燈），等試玩看要不要補。見 PR-J2。
  - ✅ **PR-J3 場景生動**：前窗時鐘（定格與減少動態是 0、掛鉤 `clock` 可釘住）；停著時遊戲迴圈用前窗的重畫函式補畫（30fps，不加第二個 rAF）；雲飄、樹冠搖、摩天輪轉、鳥群、帆船晃、月台上等車的朋友揮手（`windshield-life.ts`）。4 倍 CPU 節流四種情境都 60fps、p95 約 18ms。設計審留的後續：綠區寬的組（慢慢看、小小司機）提早停好時，前窗月台上的朋友會換成左下的月台朋友卡（位置跳一下）；便宜又有效的小動態（煙囪冒煙、浪線滑、朋友小跳）已在 PR-J4 補上；橘子晃只有約 1px 看不出來，設計審後拿掉。見 PR-J3。
- **小橘特快車操作因果與重玩成長**（2026-11-03 外部審查 astra 八點；計畫 `docs/plans/2026-11-03-orange-express-causality.md` 已核准，順序 I1 → I2 → I3 → I4）：
  - ✅ **PR-I1 操作因果**：小小司機、大司機的「慢」有目標速度 0.45（鬆不會比慢快，不算自動輕煞）；小鴨要速度真的掉下來才做到（提示提早到段的 5%）；賽跑到終點看速度、推快時先說「快追上了」，前窗小狗距離跟車速；示範對準綠區中心（聽到「現在拉」後 0–1.2 秒拉都在綠區）、多一句「準備拉右邊」；停綠區才學會、三組各一份最多 3 趟；大司機提早按門只提醒。見 PR-I1。
  - ✅ **PR-I2 看得見的樂趣**：前窗 dpr 改像素預算（最多 2 倍）；圖示桿面變矮（390×844 前窗 337→383px）、矮手機小站長喇叭與車門收進中間那格（375×553 前窗 122→176px）、桌機速度表變小（前窗 293→367px）；做到事件時小橘在前窗右下角探頭笑；示範時停車條預測點上一個淡小橘；賽跑小狗、海鷗黏土化。見 PR-I2。
  - ✅ **PR-I3 進步紀錄與見聞收藏**：本機存檔（每組上次／最好停在綠區、平穩停車、見聞只加不減、下趟小目標）；結算那句跟上一趟比進步、三顆星時放「下次試試」、任務卡「這次試試」；標題路線名旁七枚見聞章。結算站卡已逐站顯示綠／黃，計畫的「停準三格圓點」不另加。見 PR-I3。
  - I3 設計審留的後續：375×553 結算三顆星時「再開一次」在畫面外（原本就要捲，小目標再多約 40px；真機確認後考慮壓站卡）；320 寬標題見聞列換行與任務卡長目標折行要補快照確認。`design · S`
  - ✅ 新拿到的見聞章回標題時彈一下（`freshStamps`；減少動態只留黃光圈）。見 PR-I5。
  - I4 設計審留的後續（等試玩再調）：小站長一趟負擔偏重（約 25 個要處理的提示；可考慮第一段不放事件、地標招呼改旁白、鐵橋喇叭與揮手合併）；紅燈站出站段事情多（紅燈→對向列車→號誌題→賽跑，可考慮把賽跑移到第二段）。`design · M`
  - ✅ 出發號誌最小 14px 寬（`SIGNAL_MIN_W`）；小站長不再重複接 Bonbon、馬米（有名字的朋友跟大司機同站，前兩站各多一位不具名朋友，新增綠色小芽）。第二次試玩觀察表補了 I 系列四項。見 PR-I5。
  - ✅ **PR-I4 小站長旅程**：`captain.journey`；出發號誌與號誌題移到出站處（大司機一起移）、紅燈與號誌題時賽跑先不開始、小鴨亮煞車 B2、任務卡六位朋友擠得下並去重名字、任務卡在時不出號誌題。見 PR-I4。
  - 之後：整體美術統一另開計畫（先選一個代表場景的方向；生圖屬付費 L3）。
  - ✅ **PR-K1 平交道與揮手玩法區分**（計畫 `docs/plans/2026-11-04-orange-express-wave.md`）：揮手改成點前窗左下角的朋友卡（`OrangeExpressWaveFriend`，鍵盤空白鍵），平交道維持喇叭。見 PR-K1。
- **小橘特快車車內廣播錄音**（2026-10-31 使用者決定先擺著）：結構已留好（`lib/games/orange-express/announce.ts` 的 `ANNOUNCE_CLIPS`）。家人或小橘錄「下一站，遊樂園站／橘子坡站／回家站」三句，以及小站長紅燈站的「紅燈，等一下，對向列車要先過去喔。下一站，橘子坡站／回家站」兩句。錄音鍵含路線，橘色小線是 `next-orange-orange-park`、`next-orange-orange-slope`、`next-orange-orange-home`，紅燈兩句再加 `-wait`。放到 `public/games/v2/orange-express/voice/<id>.m4a` 並登記；海邊森林線用另一組鍵，沒錄就繼續朗讀。錄好前用瀏覽器朗讀暫代。也要在 iPhone／Android 實機各聽一次朗讀與「叮叮」輕煞聲。`content · S · 需真人`
- **重錄 darwin 視覺基準（2026-10 稽核修正）**：Linux 不能改 `-chromium-darwin`。請在 Mac 跑 `npm run test:visual:trusted -- --update-snapshots`，只接受下面這些有意的差異後再更新。320 沒有基準。
  - 睡前 390 日間／夜間：`landing-bedtime-390-light-chromium-darwin.png`、`landing-bedtime-390-night-chromium-darwin.png`（只縮小「數綿羊123．睡前故事」。1280 與其他段不動）。
  - 遊樂園 390：`games-390-light-chromium-darwin.png`、`games-390-night-chromium-darwin.png`（手機海報改 16:9。桌面 `games-chromium-darwin.png`、`games-1280-night-chromium-darwin.png` 不該變）。
  - 訂閱全寬度：`subscribe-390-light-chromium-darwin.png`、`subscribe-390-night-chromium-darwin.png`、`subscribe-1280-light-chromium-darwin.png`、`subscribe-1280-night-chromium-darwin.png`（送出鈕改深墨）。
  - 宇宙地圖：`adventures-chromium-darwin.png`、`adventures-390-light-chromium-darwin.png`、`adventures-390-night-chromium-darwin.png`、`adventures-1280-night-chromium-darwin.png`（故事熱點 ✦ 改星星圖示；若差在容差內可維持原檔）。
  - 消消樂標題：`candy-title-390-light-chromium-darwin.png`、`candy-title-1280-night-chromium-darwin.png`（卡面字色改墨色。教學「開始玩」不在這兩張裡）。
  - 景點篩選在收合面板裡，播放結束與設定對話框沒有進視覺基準，這輪不重錄。
  `design · S · 需 Mac`
- ✅ **重錄 darwin 視覺基準（美術統一 2026-10-22）**：2026-10-24 在 Mac 跑 `npm run test:visual:trusted -- --update-snapshots`（79 passed／2 skipped），改寫 15 張：`/stories`、`/story/ep-3`、`/subscribe`、消消樂地圖與標題、壽司屋標題與兩張廚房（`612aa62a`）。2026-10-25 再用 `--update-snapshots=all` 全部重錄：首頁、`/games`、著色本像素完全不變；另有 49 張其實早就跟著 #260 和更早的改動變了，只是差異在比對容差內一直沒被改寫，例如 landing 夜間頂欄與往下鈕、頂欄下拉 chevron、壽司屋 1280 夜間「給多多吃」改深墨、結算換黏土金盤。逐張量過差異並抽看 6 張，都是有意的改動。只有雜訊的 3 張維持原樣。見本 commit。
- ✅ **視覺基準每次重錄都會閃**：原本以為是動畫沒凍結，查下來是兩個別的原因。(1) 首頁段落在串流／hydration 時會被換成新節點，夜色遮罩與嘟嘟表情的 IntersectionObserver 只在掛載時抓一次節點，抓到舊的就再也不切換；平行跑時約三成停在第一段，`landing-health-390-night` 就錄成了冷色遮罩。真實使用者在慢手機上也會遇到。改成聽捲動、每次用 id 重找段落（`useActiveLandingAnchor`），視覺測試截圖前等遮罩與嘟嘟都切到該段。(2) `stabilizeVisualPage` 把圖鎖在當下的 `currentSrc`，hydration 還沒完成時會鎖到別的候選（消消樂封面平行 8 次有 1 次是 w=384）；改成照 `sizes`＋`srcset` 自己挑。整套連錄三次，剩下 about、adventures、消消樂標題 1280 夜間、壽司屋結算與 844×390 廚房還有極小抖動（單一像素最多差 17、≤0.25% 像素），遠在容差內，不再處理。見本 commit。
- ✅ **重錄 darwin 視覺基準（給爸媽預設展開）**：五張 ep-3 基準都已重錄。抽看 390 日間：頂部連結已拿掉，共讀區預設展開。`612aa62a`
- **後續（本輪不做）**：`.scrim` 左下 0.52 可調淡。
- ✅ **Hero 橫向 2.5D 改版（Phase 1／2／3／3b／3c／4 已落地；2b／2c 被取代）**：2026-10-26 Phase 3c 下架 R3F／Three，視差帶是唯一舞台。等距 diorama → 橫向視差帶；規格見 [Hero 橫向 2.5D 視差帶](./docs/specs/HERO-PARALLAX-SPEC.md)。四個 Phase、阻擋項與跨角色眼位決策（A/B/C）見該文 §5／§6／§2.5。`design · L · 需先決 §2.5`
- **後續：拿掉 CTA `nowrap`**：把 `LandingSegment.tsx` 的 `" →"` 半形空白改不斷行空白，箭頭才不會孤行；同時避開 <348px Dudu 遮箭頭、文字級 200% 被 `.panel` 裁尾。
- **後續：勿靜默啟用 `playCta`**：`LandingSegment.tsx` 三元式會讓主 CTA 從 56px／`--fs-h2`／不透明墨板退回 44px／`.subscribeCta`，契約測不會紅。`.subscribeCta` 已脫離玻璃；啟用前仍須處理字級／高度落差，且不得把分區主 CTA 換成橘 `.playCta`。

### 親子遊樂地圖 C 情境先行（2026-10-19）　`design · L · 無`　✅ 4164479e

Plan：`~/.claude/plans/play-map-scenarios.md`（v2；情境卡＋選縣市 dialog＋理由行；插畫改程式畫 SVG，不生圖）。

- 審查：Codex 工程審 Approve with changes，HIGH（面板關閉後焦點返還順序）與 MEDIUM（捲動鎖還原測試、選縣市後捲動的競態）已修；「面板展開時重建黏住判定」未改（IntersectionObserver 本就依幾何變化觸發）。Opus 設計審兩次都因 API 逾時中斷，標缺席。
- 待辦：Opus 設計審補跑（看已上線版本）。
- 待辦（使用者）：真機（iOS Safari）確認選縣市面板與全站選單抽屜開著時頁面不會跟著捲、關閉後回到原位與原本的焦點。兩者 2026-10-26 起共用 `hooks/useModalLayer.ts`，桌機 Chromium／WebKit e2e（`e2e/site-nav-modal.spec.ts`）已過。
- ✅ 後續：`/for-parents/play-map/[placeId]` 與 `collections/` 頁沿用類型圓章與 `--pm-*` 卡片語彙。類型黏土圓章抽成共用 `PlaygroundTypeBadge`（名單卡、詳情、各地整理共用）；詳情頁與各地整理頁頁底改 `--pm-page`、區塊與卡片改 `--card`＋`--pm-card-line`＋`--elev-1`（夜間框線加深）；詳情頁頁首＝圓章＋類型 · 縣市 · 區 → 名稱 → 一行純文字事實（「先看今天適不適合」那張只放三個 pill 的卡拿掉，事實不再是 pill）；附近景點卡＝圓章＋類型＋右側距離 → 名稱＋箭頭 → 縣市 · 區，外層不再包卡框；各地整理卡同名單卡層級、事實行貼齊卡底、只寫區（整頁同縣市）。清單都補 `role="list"`（Safari／VoiceOver）。Codex 工程審兩輪、Opus 設計審（Approve with changes）已修。見本 commit。
- 後續（本輪不做，Opus 設計審 T4 提出）：**夜間實心主鈕看不見**——`--cta-solid-bg` 夜間仍是 `--landing-brand-ink`（#2a1808），壓在深色頁底上對比約 1.2:1，旁邊有框的次鈕反而更醒目；全站 7 處主鈕共用，要改 token 而不是單頁補。`design · M · 無`

### 親子遊樂地圖簡化改版（2026-10-18）　`design · L · 無`　✅ 見本 commit

Plan：`~/.claude/plans/play-map-simplify.md`（D1=A 北中南分組、D2=A 純文字卡、D3=A 手機卡片放導航；Codex 工程審＋Opus 設計審）。

- 後續（本輪不做）：`/for-parents/play-map/[placeId]` 詳情頁與 `collections/` 頁沿用新的卡片語彙。
- ✅ 後續：夜間 `SiteNavBar` 改用 `--nav-panel-bg`（與抽屜同一個表面），不再一亮一暗兩條帶；只在 `.bar` 裡覆寫 `--landing-nav-*`，夜間拿掉白描邊與高光。DESIGN 改寫「頂欄不反轉」。見本 commit。
- ✅ 後續：`buildGoogleMapsPlaceUrl` 已刪（只剩測試在用）；同一 `it` 裡混測導航的只刪搜尋那幾行，`buildGoogleMapsNavUrl`／`playgroundMapsSearchQuery` 保留。見本 commit。

### 品牌標誌合規後續（2026-10-12）

主體已落地（官方檔＋同一顆章，見 `lib/BRAND-ASSETS-HARD-RULES.md`），剩下要使用者本人處理或決定的：

- ✅ **Meta 官方檔**：改接公開品牌頁的 `instagram-glyph-gradient.png`、`facebook-logo-primary.png`、`threads-logo-black.svg`、`threads-logo-white.svg`，拿掉過渡 inline 圖。沒有另建 Meta 帳號。見本 merge。
- **KKBOX 正式檔**：官網有機器人驗證，agent 抓不到；向 KKBOX 索取正式字標，並確認數位最小尺寸、淺底用標準青還是黑。KKBOX 另有官方 App 圖示（圓角方形裡六角形的 K，依搜尋摘要）：使用者用瀏覽器從 [品牌標誌頁](https://www.kkbox.com/about/tw/zh-tw/logo) 下載後，可以換成圖示＋文字，四個平台就完全一致（2026-11-28 YouTube 已改圖示）。`ops · S · 使用者`
- **YouTube 連結**：規範寫只有連到頻道時才能把標誌做成連結，`lib/platforms.ts` 現在連播放清單（也影響 JSON-LD `sameAs`）。要改連頻道首頁請提供網址。`product · S · 使用者決定`
- ✅ **YouTube 改用官方圖示**：brand.youtube 規定和其他平台圖示並排時用 YouTube Icon、不用完整字標。頂欄頻道、頁尾、訂閱頁、/studio 都換成 `youtube-icon-red.png`（寬 34px），旁邊顯示「YouTube」，頁尾膠囊改回圓章。見本 merge。
- **YouTube 最小尺寸**：brand.youtube 寫數位「高度不小於 100px」，站內圖示高約 24px（之前的字標也是 24px）。導覽與頁尾放不下 100px；要不要向 YouTube 確認這條是否適用於並排小圖示。`design · S · 使用者決定`
- **/studio 卡片左緣色條**：與 DESIGN「容器不做左緣色條」衝突（既有問題，noindex 頁）。`design · S · 無`

### 多多壽司屋後續（2026-10-14）

2026-10-14 難度審：遊戲年齡合適、略偏簡單。語音朗讀與 4.5 秒無錯提示已隨 `a8ad3f8` 出貨。剩下：

- ✅ **重錄 darwin 視覺基準（#243 落地後，seed 7）**：390×844、844×390 兩張廚房已重錄（`612aa62a`）；1280×800 夜間 2026-10-25 用 `--update-snapshots=all` 補錄。抽看 844×390：排隊四台都是全身貼紙，正在點餐的香香不在排隊裡。`612aa62a`
- ✅ **重錄 darwin 視覺基準**：#214、#215、朗讀／版面修正與 #226 之後，在 Mac 上重錄並逐張目檢（廚房三張、結算一張有變，標題兩張不變）。`52102826`（#226）
- ✅ **#214／#215 的 e2e 紅燈與朗讀問題**（2026-10-14 審查）：料位 42px、844×390 托盤超出、320 疊盤碰泡泡、牙刷被朗讀開關蓋住、三料泡泡被裁、反應句被換單切斷、抬頭音效關不掉朗讀。見本 commit。
- ✅ **閒置提示改從新訂單出現起算**：原本從按「給多多吃」起算，新訂單出現約 2.35 秒就亮；現在新訂單出現後才算 4.5 秒，暫停後繼續也會重新起算。見本 commit。
- ✅ **芥末、甜點不算點偏**：放了不亮提示，也不會收掉點偏留下的光暈。見本 commit。
- ✅ **手捲凸出泡泡、招牌字被擋**：泡泡格子鎖住格線，手捲縮進格子；店名改刻在櫃台前板左半，拿掉直式招牌（不再預載 `sign.webp`）。見本 commit。
- ✅ **手捲餡料在備料盤上太小**：料放大、坐在飯口上冒出海苔；三樣料時中間那樣抬到兩側上方。見本 commit。
- ✅ **金盤素材**：換成核准的黏土金盤 `shop/plate-gold.webp`（去白底、縮進跟薄荷綠盤同一個 695×403 框）。拿掉濾鏡、程式高光與 CSS 星星。視角仍比迴轉帶的盤子更俯視，外框已對齊。見本 commit。
- ✅ **重錄 darwin 視覺基準（遊樂園小修）**：844×390 廚房已重錄（`612aa62a`）；結算 390 2026-10-25 用 `--update-snapshots=all` 補錄，金盤已是黏土金盤。
- ✅ **重錄 darwin 視覺基準（壽司屋八天開店，標題）**：兩張標題已重錄。抽看 390 日間：八張臉、大開始鈕，還沒解開的天變淡並帶鎖頭。`612aa62a`
- ✅ **重錄 darwin 視覺基準（消消樂挑戰改由家長打開）**：`candy-map-390` 已重錄，`candy-title-390` 也一起更新。抽看地圖：不再顯示輕鬆／挑戰，右上是齒輪。`612aa62a`
- ✅ **實玩審批次 R（Plan `~/.claude/plans/dino-sushi-review-2026-10-16.md`）**：
  - R1 結算新貼紙改成換行格子（56px，一列 5 張），放不下時最後一格「+N」打開貼紙書；星星提示帶進度（「5 盤都一次做對（4/5）」）。
  - R2 「放進貼紙書」留在一屏：直向依高度收店面（≥800 收矮＋兩列、728–799 更矮、641–727 收起），桌機店面與結算並排，矮橫向兩欄。共用 `GameEndStation` 不動。
  - R3 開書時畫面內的新貼紙閃一次，畫面內沒有才捲到第一張新的；每區標題「新 N」。
  - R4 貼紙書不透明底、sticky 標題列貼齊書頂、鎖住改原圖遮罩的暖棕剪影；≥800 固定六欄 112–148px 置中。
  - R5 金盤程式光澤（見上一項）。
  - 實作審（Codex gpt-6-luna）修正：量到格子寬之前不畫貼紙；拿掉點不到的「+N」擴大點擊區（TapButton 只認按鈕本身範圍）；結算焦點在按鈕／連結上時，Host 的 Enter 不再另外 `restart()`（`lib/gamekit/games/dino-sushi/adapter.ts`，同方塊轉轉）。Opus 實作設計審（2026-10-17）Approve with changes，S1–S5 已修：844×390 結算右欄跨列不再撐高左欄、謝謝膠囊改深一階粉色並在下一單出來後再留 1.8 秒（朗讀對得上）、貼紙書拿掉蓋住剪影的「?」且剪影加深到 #b89870、矮橫向泡泡格子下限 20→28px、320／667／568 進階泡泡補截圖；NIT 順手做：金盤靜態高光 0.5→0.35、圓蓋獎品離盤頂高 12px、平板直向結算欄放寬到 560、「多多吃飽了」兩盤錯開 7px。
  - 驗證：`e2e/dino-sushi-result.spec.ts`（7 個尺寸書鈕在畫面內、「+N」、減少動態、貼紙書、金盤同框）、壽司屋結算 darwin 基準重錄並目檢、Chromium＋WebKit 目檢金盤遮罩。批次 K（廚房）等難度調整上 main 後再做。見本 commit。
- ✅ **素材瘦身**：`npm run optimize:dino-sushi-assets` 產生 `sm/` 縮小副本（原檔不動），寬度表在 `lib/games/dino-sushi/asset-src.ts`。標題頁預載 3635KB → 1460KB；廚房同畫面解碼約 81MB → 36MB（SPEC 目標 35MB，多出的 1MB 是為 3 倍手機加大的食材）。見本 commit。
- **沒用到的原檔**：`duoduo/sticker-puff.webp`、`shop/sign.webp` 已沒有程式引用，要不要從 repo 刪掉待使用者決定（核准原檔，不自行刪）。`ops · S · 使用者決定`
- ✅ **托盤料頂端被切平**：維持現在大小、只置中不裁（`.trayArt > img` 改 `inset: 0`，拿掉 `overflow: hidden`）。見本 commit。
- ✅ **e2e 偶發**：`844×390：選飯與加料兩階段店面不跳` 量框前先等廚房的圖載完、字型就緒、過兩個畫格（`settled`）。8 workers 滿載下舊版 16 次失敗 1 次，新版 24 次都過。見本 commit。
- ✅ **設定頁「念出來」開關**：遊戲設定加「念出來」（消消樂、壽司屋共用，存在進度的 `voiceEnabled`，舊存檔＝開著）；關掉只停人聲、音效照常，壽司屋泡泡小喇叭與消消樂任務列的「再聽一次」／朗讀鈕一起收起來。見本 commit。
- ✅ **實玩審批次 K（Plan `~/.claude/plans/dino-sushi-review-2026-10-16.md`）**：K1 直向選飯的皿長到「給多多吃」上緣前 8px（上限 168，320／375／390／430×739 都是 146px），飯圖 84→96、字 1rem、教學指尖落在飯圖；K2「多多吃飽了」實心綠＋小疊盤；K3 朋友收餐膠囊（`DinoSushiGuestThanks`，顯示由 phase／caption 推出、不另計時，最愛料多一顆星＋那樣料，live 區接著念謝謝）；K4 圓蓋獎品在櫃台上方 62% 彈出 1.8 秒（全 CSS、animationend 收，暫停凍結，舞台 <260px 不彈）；K5 ≥900 泡泡格子 `clamp(44px, 13cqw, 52px)`、頭像 44、最愛星 18、進度小盤 18×9。另修：鍵盤按「多多吃飽了」會被 Host 同一次 Enter 當 start() 立刻重開（adapter 剛結算 300ms 內忽略）。桌機廚房整體放大（NEW-6）未做，看使用者意見。驗證：`e2e/dino-sushi-kitchen.spec.ts`、壽司屋 1280 夜間廚房基準重錄並目檢。Opus 實作設計審見批次 R 那項。見本 commit。
- ✅ **難度自動調整（A 案，Plan `~/.claude/plans/dino-sushi-difficulty.md`）**：不加選單、不加存檔欄位、不動星星。三檔料數：輕鬆 `[1,1,1,2,2]`、一般 `[1,1,2,2,3]`（＝原本，seed 7 訂單指紋與視覺基準不變）、進階 `[2,2,3,3,3]`。第一次開始點餐看存檔星星（3 星＝進階，否則一般），每輪結束 5 單都一次做對升一檔、≤2 單降一檔；檔位只在記憶體，重新整理回起始檔。進階閒置 7 秒才亮提示、不出首單手指。自由做不受影響。Codex gpt-6-luna 工程審必改項已併入（三檔各 1000 seed 相鄰兩單不同、開局直接讀存檔星星、只對點餐套用）。觀察：兩週後在家長儀表板看重玩次數與星星分布。見本 commit。
- ✅ **料位滿時自動替換最舊一層＋料位放大**：滿了擠掉最舊的那層（擠掉訂單要的那樣會立刻亮提示）。料位在每個寬度（含 320、矮橫向）都是 64px。見本 commit。
- ✅ **擠掉最舊那層的離場**：被擠掉的料縮小飛回托盤（約 420ms）；減少動態改成原地淡出，暫停時停住。見本 commit。
- ✅ **擠掉時的聲音與留下的料**：擠掉最舊那層時先一聲輕的「咻」（`SUSHI_SFX.evict`），新料的「啵」晚 80ms（`evictThenPop`，同時起播會蓋掉「咻」）；留下來的料在壽司上 200ms 滑到新位置，減少動態時不滑。被擠掉那層仍照 #232 飛回托盤（取代 #230 的原地淡出）。見本 commit。
- ✅ **布丁放中間露焦糖**：手捲三樣料、布丁在中間時沉到 y 20%、少斜一點（−10°），露出焦糖頂和一截布丁身，綠盤藏在兩側料後面（只露焦糖在手機上會看成巧克力，設計審建議留一截布丁身）。只動三樣料的中間那格。見本 commit。
- ✅ **貼圖後續（Plan `~/.claude/plans/dino-sushi-sticker-followups.md` v2）**：
  - 多多九張貼紙換表情不再上下沉浮：每張 `<img>` 固定 `translateY`＋`scale`，輪底都落在畫布 92%（`.figure` 原點與接地影）；sweet 只放大 4%、fire 只對齊輪底（車身偏左留給火焰）；不做水平平移。嘴心跟著重算（`--bite-dx` 0.706、`--bite-dy` 0.404）。
  - 選飯過場：被點的皿上的飯 320ms 飛到砧板（FLIP 逐次實測 `object-fit` 後的圖框），中段拱 12px、落地壓一下；「咚」等落地才響；減少動態不飛；暫停時直接落地。
  - 還沒選飯就點托盤：不加料、不出錯音，點餐時訂單要的那張皿光圈閃兩下並跳兩下（自由做三張依序），讀屏念一次「先選飯，再放料」；減少動態只亮不跳。托盤等選飯時改 `aria-disabled`（仍可點），吃東西與暫停仍原生 disabled。
  - 刪向量版多多（`duoduo-art.tsx`，型別搬進 `duoduo-sticker.tsx`）與只服務它的 CSS；STYLE-BIBLE／DESIGN 改成噴火貼紙、記下定裝照黑眉不拿來校正。
  - 作廢：橫向收木招牌（#226 已拿掉招牌）、芥末白雲（#214 起是噴火貼紙）。
  - 審查：Plan 經 Codex gpt-6-luna 工程審＋Opus 設計審收斂。見本 commit。
- ✅ **矮直向一屏放下（大手機）**：430 寬的大 iPhone 在 Safari 扣掉工具列（430×664、430×739）原本超出一屏 85–140px，因為「窄直向收緊」只套到 ≤420px；改成也套到 ≤559px 寬且高 ≤840px 的直向，這類畫面的托盤圖高收到 40px（鈕回到 64px），舞台下限跟著高度在 152–192px 之間走（430×739 舞台 192px，燈籠、店名、客人名字都留著）。430 寬從 664 到 932 高都放得下（最緊 430×664 剩 1px，與已上線的 390×664 同）；430×932 不收緊。Opus 設計審無 BLOCKER。見本 commit。
- ✅ **很矮的直向還要捲**：320×568、375×553 仍放不進一屏（觸控下限不縮）。實測舞台 152→132 雖然泡泡與疊盤的框不重疊（間距 28→8px），但多多縮到只剩一截、疊盤被裁，不採用（使用者 2026-10-26 決定 D3）。改成選完飯、飯飛到砧板後把托盤捲進來，最多捲到點餐泡泡頂端貼著 sticky 抬頭下方 4px（`components/games/useRevealTray.ts`）；375×553 第一列整列、第二列露出 ≥40px，320×568 整個托盤看得到，390×844 不捲；減少動態直接跳。`e2e/dino-sushi-kitchen.spec.ts` 守。見本 commit。
- ✅ **重複的料擠掉時重播落下**：`Sushi` 加 `layerIds`／`nextLayerId`（每次放料遞增、拿掉的號不重用），砧板層與料位改用 `layerKey()`；訂單泡泡、結算盤等靜態壽司沒有編號，退回「第幾個同樣的料」。純函數（`matchOrder`、貼紙、反應）只讀 `toppings`，不進存檔。單元（`sushi.test.ts`、`art.layers.test.tsx`）與 e2e（`games.spec.ts`［A、B、A］擠掉／拿掉都不重掛）守。見本 commit。
- ✅ **CI `e2e-child-path` 紅燈**（#234、#236 之後）：手捲三樣料的測試改固定 seed 4（托盤跟主題換料，原本會找不到鮭魚）；兩個朗讀測試改成第一次來玩先念「新貼紙！天天來！」再念第 1 單。見本 commit。
- ✅ **重錄 darwin 視覺基準**：涵蓋 #232、#234、#235、#236 與更早的廚房改動（料位 64px、手捲餡料放大、托盤置中），2026-10-15 在 Mac 上重錄六張並逐張目檢（seed 7＝綠色日、傍晚、橘燈籠）。目檢時發現圓窗在所有手機都被收起（#229 把「給多多吃」移到料位下面，390×844 舞台從約 310px 縮到 276px，低於 290px 門檻），平板則鑽到點餐泡泡底下；改成從櫃台上緣往上放、大小跟舞台高度走、門檻降到 260px，390×844、430×932、768×1024 都看得到且不碰泡泡（`DinoSushiShop.module.css.test.ts` 守）。844×390 與 ≥900px 仍刻意收起。見本 commit。
- ✅ **重錄 darwin 視覺基準（#210 平台標誌）**：2026-10-17 在 Mac、以最新 main `6b17d008` 為基底重錄 33 張（日間 17／夜間 16），涵蓋首頁、遊樂園、單集 ep-3、宇宙地圖、角色圖鑑、關於、訂閱、留言。目檢 33 張總覽，另放大確認頁尾 Spotify 日間綠／夜間白、390 寬 YouTube 完整字標膠囊未裁切、訂閱頁平台按鈕；不帶 `--update-snapshots` 複驗同一範圍，33 項全過。基線提交 `71a1f68f`。
- ✅ **重玩動機（貼紙書，Phase 2）**：24 張貼紙（12 料、3 種飯、5 個表情、4 個驚喜；不含客人）。放上料、送出飯、多多的反應、點餐送完、五盤一次做對、自由做吃飽、第一次來玩都會拿到；一輪結束若沒有新的，依目錄再送一張，直到收滿。存在 `cheche:progress` 的 `preferences.gameKit.dinoSushiStickers`，不進家長儀表板的 24 個 id；收滿才加全站貼紙「多多貼紙書收集完成」。圖只用現有飯、料、多多縮小副本。見本 commit。
- ✅ **客人來店點餐（Phase 3）**：小紅、安安、阿樂、鈴鈴、東東、香香用現有定裝照當圓頭像，只點餐、不吃。多多仍吃、仍做表情。訂單仍是熟食家常料，不含草莓、布丁、芥末，沒有新料。每輪 5 位不重複（6 位裡輪空 1 位）；小紅在前兩單、東東在最後一單。招呼與做好時的話跟著音效與「念出來」。見本 commit。
- ✅ **貼紙書加上 6 位客人（第 25–30 張）**：小紅、安安、阿樂、鈴鈴、東東、香香。這位客人的訂單第一次做對（多多吃下去）就拿到；圖用現有定裝照。前 24 張的規則與 id 不變，舊存檔仍有效。一輪沒拿到新的，仍先送原本 24 張裡缺的，那些都有了才送客人。全站「多多貼紙書收集完成」改為收滿 30 張才加；已經拿到的不會收回。最愛料的星星不做成貼紙。見本 commit。
- ✅ **每輪小變化（Phase 4）**：同一個 seed 決定今天 3–5 位客人（輪流坐滿 5 單；小紅來就坐前兩單，東東來就坐最後一單）、黃色日／綠色日／海鮮日（托盤先放該主題的熟食，訂單也帶一種，托盤底換色）、晴天／傍晚／下雪（圓窗濾鏡＋牆面罩）和燈籠色相。送完第 3 盤，迴轉帶圓蓋掀開，裡面是已經拿到的貼紙（還沒有就畫一顆星），並念「哇，蓋子打開了！」。標題顯示今天的主題和會來的圓頭像。難度不變：仍是 5 單、料數 1、1、2、2、3。沒有第 6 單，訂單不含草莓、布丁、芥末，沒有新料。貼紙規則與 `dinoSushiStickers` 存檔不變。沒有新圖。`55978619`

### 遊樂園美術／可玩性審（2026-09-19）待做

> **審法：** 對照 main `b8a7960d`，在 Vercel prod（`podcast-website-mu.vercel.app`）用 Playwright 實玩三款：390×844、390×664（Safari 有工具列的真實高度）、360×740、1280×800，日夜兩色；消消樂打完第 1 關進第 2 關、方塊「標準」堆到頂、著色本實際落筆。全部可載入、無 console error。
> **總評：** hub 與封面（黏土 3D）很強；遊戲內部跟封面差一個世代；手機版面把遊戲本體擠成配角；另有 1 個真 bug。
> **編號：** 前綴 `G-` 以免跟 2026-09-16 看板的 H／M／L 撞號。打 ✅ 時附 commit hash。
> **建議順序：** G-C1 → G-H4（各 <1 小時）→ G-H1＋G-H2＋G-H3（手機版面，一起做）→ G-H5 → G-M1／G-M2（要出圖，走生圖 SOP＋人工審圖）。G-H 組建議開 `/agent-plan`。
> **2026-09-20 實測（`6a7f6741`）：** 390×664 方塊格子 15→25.9px、井底 652 同屏；360×740 17→24.2px（寬度受限）；390×844 22→27.2px。消消樂 `#game-play` 684→480px。著色本 390×664／1280×800 畫布可見時色盤與工具列皆可 `elementFromPoint` 命中。

| ID | 級 | 項目 | 證據／根因 | 修法方向 | 位置 | 工時 | 狀態 |
|----|----|------|-----------|---------|------|------|------|
| G-C1 | C | **消消樂「暫停」壞掉**：按下後暫停鈕直接消失、沒有「繼續」，棋盤照常可點（按完暫停仍能消到 1/4） | controller 註冊 effect 的 deps 含 `startLevel` ← `armIdleHint` ← `inputPaused` ← host `status`；status 變 `paused` 就重跑 effect，呼叫 `instance.notifyReady("title")` 把 status 打回 `ready`（順帶關 BGM、`useVisibilityPause` 失效） | controller 用 ref 註冊；`notifyReady("title")` 只在 mount 跑一次；補回歸測試「pause 後 toolbar 有『繼續遊戲』且棋盤 disabled」 | `components/games/CandyMatchView.tsx` L333–349、L239–252；`lib/gamekit/games/candy-match/adapter.ts` | S | ✅ `6a7f6741` |
| G-H1 | H | **方塊井在真實手機小到不能玩**：390×664 井寬 150px、格子 **15px**；360×740 是 17px；390×844 也只有 22px；桌機 1280×800 井底 824 > 800 要捲 | 井上方吃掉 ~380px：sticky 抬頭 84（≤430 標題換行）＋卡內「繽紛方塊」標題列＋難度 chip＋HUD 130＋教學橫幅 70；`boardScale` 用剩餘高度縮放、下限 300px | 局內 HUD 壓成單列（分數·Lv·下一個）、卡內標題拿掉（h1 已在抬頭）、教學橫幅改浮在井上的 toast、抬頭局內不換行；驗收：390×664 格子 ≥26px、井底＋觸控鍵同屏 | `components/games/BlockDropView.tsx` L1023–1036（縮放）、L88–118（layout metrics）；`components/games/GamePageShell.module.css` `.playHeader`／≤430 換行規則 | M | ✅ `6a7f6741` |
| G-H2 | H | **方塊觸控左右鍵只有 29px 寬**（旋轉／落下 64px），6–12 歲拇指難按；DESIGN 觸控 ≥44px 紅線 | 側欄 pad `colW: 64` 內塞兩顆 | 左右各 64px 獨立一列，或改井下方橫列；`TouchControls.test.tsx` 補 ≥44 斷言 | `components/games/BlockDropView.tsx` `getLayoutMetrics` `touch` | S | ✅ `6a7f6741` |
| G-H3 | H | **著色本色盤／工具列在手機看不到**：畫布 y=386–744，色盤 792、工具 909；664 高視窗要來回捲才能換色；桌機 800 高同樣（畫布 376–1096、色盤 1140） | 上方 nav＋「← 回遊樂園」＋h1＋標題列＋兩個說明框 ~385px | 色盤＋工具列 `position: sticky; bottom: 0`（含 safe-bottom）；桌機改畫布左、色盤右兩欄；「先選顏色…」與「準備開始創作」合併成一行；e2e 補「畫布可見時色盤 `elementFromPoint` 可命中」 | `components/coloring/ColoringCanvas.tsx`（L676 說明框）、`ColoringCanvas.module.css`、`ColoringToolbar.tsx`、`ColoringPalette.tsx` | M | ✅ `6a7f6741` |
| G-H4 | H | 消消樂標題／地圖畫面下方 **200+px 空白**（手機、桌機皆有；title surface 480px vs 容器 684px） | `.playArea{min-height:min(684px,…)}` 是為 360×640 canvas 留的 CLS 空間，消消樂是 DOM | min-height 只給 canvas 遊戲（`[data-game-id="block-drop"]` 或由 GameHost `needsCanvas` 決定） | `components/games/GamePageShell.module.css` `.playArea` | S | ✅ `6a7f6741` |
| G-H5 | H | 教學 overlay：① 「開始玩！」只是關閉、沒有真的開始（還要再按開始→地圖→關卡）；② backdrop 蓋不到 sticky 抬頭，抬頭沒變暗且可點（`elementFromPoint` 命中 `.back`） | ② overlay 在 `.playArea`／GameChrome 的 stacking context 內，`z-index:60` 出不去 | ① 文案改「知道了」或真的呼叫 `onStart`；② overlay `createPortal` 到 `document.body` | `lib/gamekit/react/TutorialOverlay.tsx`、`lib/gamekit/host/GameHost.tsx` L381–387 | S | ✅ `6a7f6741` |
| G-M1 | M | **封面 vs 遊戲內落差**：封面 3D 黏土；消消樂內是平面向量車、方塊內是粉彩珠珠。方塊封面畫「深藍井＋鮮豔糖塊」，實際「粉彩井＋粉彩塊」對比極低 | `BlockDropView` 井底 `linear-gradient(#fff…)`＋粉彩棋盤格；`CandyMatchPieceArt` 純平面 | 方塊井底改深色／純色讓方塊跳出（封面已定方向）；消消樂棋子加黏土高光／厚度。不動 progress schema | `components/games/BlockDropView.tsx` 井 style、`components/games/CandyMatchPieceArt.tsx` | M | ✅ `61c8b277`（純 CSS／SVG，未出圖） |
| G-M2 | M | 消消樂「遊樂園地圖」只是 2×5 文字格＋🔒，3–7 歲不識字看不懂；10 個地點（彩虹入口、泡泡廣場…）局內只換漸層底色 | `CandyMatchView` map screen；`levels.ts` 只有 `themeA/themeB` | 地圖改路徑＋地點小圖（ClayIcons 或生圖）；每關至少一張淡背景 | `components/games/CandyMatchView.tsx` map screen、`lib/games/candy-match/levels.ts` | L | ✅ `821f1cb9`（＝K-6） |
| G-M3 | M | 局內大量 emoji 當 UI：道具 🫧🌈🧹💡、勝利 🎉⭐、鎖 🔒、方塊 🏆🌈🍭——違反 `docs/GAMEKIT-ART-BIBLE.md`「禁止 emoji 當主要 sprite（hub 卡片除外）」，且和 `ClayIcons` 混用 | — | 統一走 `components/games/ClayIcons.tsx`（缺的補 SVG） | `CandyMatchView.tsx` 道具列／勝利層、`GameEndStation.tsx`、`BlockDropView.tsx` HUD | S | ✅ `ab5e489e` |
| G-M4 | M | 方塊背景把封面圖壓到 ~20% 透明度，看起來像圖沒載完 | — | 要嘛清楚一點當場景（加 scrim 保可讀），要嘛拿掉 | `components/games/BlockDropView.tsx` 背景層 | S | ✅ `ab5e489e` |
| G-M5 | M | 命名：hub／h1 叫「繽紛樂園」，局內標題叫「繽紛方塊」 | `data/games.ts` title vs `BlockDropView` 內文 | 統一（建議局內拿掉，h1 已持有） | `components/games/BlockDropView.tsx` | S | ✅ `ab5e489e` |
| G-M6 | M | 重複資訊：方塊 ready 畫面同時出現 3 組操作提示（modal 內、井下 HintChips、shell `.playHints`）；最佳分同時在抬頭 ⭐ 和 HUD 🏆；消消樂 `hasScore:false` 卻在抬頭顯示「最佳 ⭐ 500」 | `GameHost` `best>0` 就渲染；`GamePageShell` `controls` 恆顯示 | 各留一處；`hasScore:false` 的遊戲不顯示最佳分（或 `useBestScore` 不存） | `lib/gamekit/host/GameHost.tsx` toolbarRow、`components/games/GamePageShell.tsx`、`BlockDropView.tsx` | S | ✅ `ab5e489e` |
| G-M7 | M | 著色本 chrome 不一致：只有它保留全站 nav，還疊「← 回遊樂園」「← 回封面」三層返回；桌機「← 回遊樂園」貼視窗左緣、內容置中不對齊 | `lib/is-story-play-route.ts` 把 `coloring-book` 排除在沉浸路由外（PLAY-IA-3 D5-A 決策「不動」） | 走 `GamePageShell` 同款 sticky 抬頭（返回＋h1＋主題），picker 的「回封面」併進抬頭 | `components/coloring/ColoringPageShell.tsx`、`lib/is-story-play-route.ts` | M | ✅ `6089fd07`（D5-A 已翻：著色本納入沉浸路由） |
| G-L1 | L | 方塊 Game Over 主 CTA 是「去玩：繽紛消消樂」，「再玩一次」變次要——挑戰型輸了應以重玩為主 | `GameEndStation` `mood="over"` 把 next-game 當 mainAction | `over` 時主鈕改 replay、下一站降為連結 | `components/games/GameEndStation.tsx` | S | ✅ `a9630107`（K-12 順帶） |
| G-L2 | L | 星星／車庫／貼紙經濟還在算（消消樂會給星），但 hub 進度列在 `a166997b` 改版時拿掉；`lib/games/hub-progress.ts` 只剩測試在用。孩子拿到星星沒地方看 | — | 二選一：hub 卡下方補一列低壓進度（星星／已玩／下一輛），或刪 `hub-progress.ts`＋測試（knip） | `app/games/page.tsx`、`lib/games/hub-progress.ts` | S | ✅ `a9630107`（K-4：刪） |
| G-L3 | L | 蠟筆不受線稿區域限制（會塗出界）；同齡產品常見「自動不出線」模式 | — | 以 flood-fill 區域當筆刷遮罩（可選開關） | `components/coloring/ColoringCanvas.tsx` 引擎 | M | ✅ `545fb370`（無開關，預設不出線） |
| G-L4 | L | 檔案體質：`BlockDropView.tsx` 2637 行、`CandyMatchView.tsx` 1051 行，全 inline style；超過 800 行紅線很多 | — | 拆 HUD／overlay／touch pad／井渲染為子元件，style 進 module.css；行為不變（`game-logic-regressions.test.ts` 守） | `components/games/BlockDropView.tsx`、`CandyMatchView.tsx` | L | 待做（Wave C 決策「維持不做」，本條僅記票） |

### 兒童減法審（2026-09-20）

> **原則：** 3–7 歲不識字，孩子的「文字」是顏色／角色／動作／聲音；推廣看的是家長 3 秒能截圖分享的畫面，不是收集系統。方向是**拿掉孩子讀不懂的字、以圖代字**，不加回饋系統。
> **來源：** Codex 對 `/games` 的 review 經重評——約四成「已經有了」（落點影子、預設輕鬆、首步可解、手勢教學、三星定義），三成與 PLAY-IA D2-C／美術審 L3／G-L2 的減法決策對撞（hero 疊字＋CTA、卡片「開始玩」鈕、類型徽章、貼紙／任務／三站動線、圖章收集品、改名）——**明確不做**。
> **編號：** `K-` 前綴。打 ✅ 附 commit hash。

| ID | 項目 | 做法 | 工時 | 狀態 |
|----|------|------|------|------|
| K-1 | hub hero 限高 | 桌機 `max-height: 420px`、手機 `min(36svh, 280px)` | S | ✅ `a9e2d0ca` |
| K-2 | 三款三色 | 方塊卡 `accent` 粉紅 → `--c-yellow` | S | ✅ `a9e2d0ca` |
| K-3 | 卡片去 teaser | 卡片只留圖＋名字＋家長 meta；`data/games.ts` 欄位保留 | S | ✅ `a9e2d0ca` |
| K-4 | G-L2 拍板 | 刪 `lib/games/hub-progress.ts`＋測試，不做貼紙／任務／動線提示 | S | ✅ `a9630107` |
| K-5 | 消消樂任務卡壓一列 | 關名／挑戰標籤／任務句子拿掉，只留 icon 目標＋步數＋進度條 | S | ✅ `a9e2d0ca` |
| K-6 | 消消樂地圖以圖代字 | ＝G-M2，排美術 SOP 第一位、優先於 G-M1 | L | ✅ `821f1cb9`（Codex image_gen 5×2 貼紙表切 10 張） |
| K-7 | 連擊車車跳一下 | 棋子就是車，CSS 動畫；同時砍 combo 文字 toast | S | ✅ `a9630107` |
| K-8 | 方塊 ready 面去難度區 | 「調整難度與模式」details 拿掉（齒輪設定已有） | S | ✅ `a9e2d0ca` |
| K-9 | 操作提示改 icon chips | `.playHints` 以圖代字（文案 sr-only）；D1-A「留在遊戲旁」契約不變 | S | ✅ `a9630107` |
| K-10 | 著色作品品牌邊框 | 下載圖加站名＋網址＋小車車角落，家長可直接貼 IG／Threads；不做圖章 | M | ✅ `158d5049` |
| K-11 | 著色完成面減字 | summary 文字刪除、角色 icon 已在；音效待著色本接 audio | S | ✅ `a9630107`（音效未做） |
| K-12 | `GameEndStation` 減法 | 角色 icon＋大 icon 圓鈕（主）＋小 icon 圓鈕（次），文字只剩標題／分數 | S | ✅ `a9630107` |

### TEST-DEBT-1　`games-lifecycle` Candy 提示對 flake　`eng · S · 無`　✅ `3413de74`

根因：測試假設「每個提示步都會推進任務進度」，但提示步只保證合法，不保證收到目前要的顏色。
`playHintMove` 改成等「盤面標籤改變且棋盤恢復可操作」；Candy lifecycle 重複 4 次 24/24 通過。

### 繽紛消消樂玩法更新（2026-10-04）　`product · L · 無`　✅ 完成（含人工試玩）

計劃：[plans/2026-10-04-candy-match-gameplay-update.md](./plans/2026-10-04-candy-match-gameplay-update.md)。
任務列改回寫出任務句（「收集小紅，還差 12 個」），取代 K-5「只留 icon」的決定；圖示與數字仍在。

- A 規則與生成：✅ `3413de74` 合法性集中到引擎、動畫與純解算共用 `stepWave`、保底盤、禮物分欄、髒格模板。
- B 關卡與調校：✅ `3413de74` 十關 × 兩種玩法主線＋變體；`npx tsx scripts/candy-match-sim.ts` 出 200 seed 報表。
- C 版面與互動：✅ `3413de74` 大棋盤、側欄、任務列、道具預覽、禮物出口、地圖大卡、結算條件、首次引導、鍵盤操作。
- D 整合：✅ `3413de74` 單元／e2e／固定 seed 視覺基線；✅ 人工試玩第 1、4、5、8、10 關（2026-10-15 使用者完成）。見本 commit。
- 後續（本輪不做）：320px 局內抬頭的主題鈕溢出 6px（GamePageShell 既有問題，消消樂未改抬頭）。

### 兒童減法審第三批（2026-09-20，Codex 第二輪 review 重評）

> **判準：** 小孩不看說明文字，也能從畫面看出「這是什麼遊戲」以及「下一步要按哪裡」。
> **接：** 結算站圖示分化＋下一站縮圖、卡片 56px 玩法 play 鈕＋三字動作詞（圖為主）、meta 只留年齡、方塊 ready 無字示範。
> **出圖才做：** hero 站牌／道路指向、卡片縮圖玩法動畫。**不做：** 站點亮起／貼紙（＝進度，K-4 已刪）、改名（孩子不讀名字）。

| ID | 項目 | 狀態 |
|----|------|------|
| K-13 | 結算站：下一關＝往前箭頭、換一張＝翻頁、再玩＝循環箭頭；去下一站＝下一款縮圖＋小箭頭 | ✅ `3e0a434a` |
| K-14 | hub 卡片：56px 玩法 play 鈕（蠟筆／交換／方塊落下）、首張呼吸、三字動作詞＋圖示、meta 只留年齡；FAB 夜間保持淺底 | ✅ `3e0a434a` |
| K-15 | 方塊 ready 面純 CSS 無字玩法示範（掉進缺口→整列亮→消掉） | ✅ `3e0a434a` |
| K-16 | 方塊 over 層夜間標題白字壓奶油底（釘回馬卡龍 --ink）；就寢時段 night 局內 .playArea 內距 12→4 保 ≥25px 格子 | ✅ `3e0a434a` |
| K-17 | hero 站牌／玩法圖示／道路指向第一張卡 | ✅ `296c75b4`（Codex image_gen，桌機＋手機直式） |
| K-18 | 卡片縮圖玩法示範動畫 | ✅ 2026-10-26 CSS 疊層、不出圖（`components/games/GameCardDemo.tsx`）：著色＝左頁空白處星星線稿被黃色蠟筆塗滿；消消樂＝盤面上排換進小紅、三台一排消掉後淡回封面；壽司屋＝玉子落到飯上（沿用遊戲黏土食材圖）。共用 2.1 秒時間軸（常數寫進 `--demo-ms`）、白芯黃邊星光、最後一格是乾淨封面；進畫面播一次、三張依頁面順序一段接一段、滑鼠停 150ms 或鍵盤聚焦才重播、減少動態不播（播到一半切換也收掉）；播放時首張呼吸暫停。Opus 設計審兩輪（樣稿 Request changes → 三張 Approve with changes，已修）、Codex 工程審已修。`e2e/games-hub-demo.spec.ts` 守。見本 commit。 |

### 本輪已完成（2026-09-15）

| ID | 說明 |
|----|------|
| fix(ui): `/stories`、`/feedback` 桌機暖色底改全出血（美術審 H2） | `7d6f4e31` |
| polish(ui): `/stories` 桌機頁首列（M3）＋H1 收尾（LatestHero solid、Threads soft、9 張基線重錄） | 見本 commit |
| feat(universe): 宇宙地圖 ≤480 直向改直式舞台 720×1400（美術審 H3，Plan `docs/plans/2026-09-15-universe-map-portrait-layout.md`，C-1 (b)） | `f712c5d9` |
| polish(ui): 主鈕最小 alignment——7 處橘黃漸層改暖深墨＋白字（美術審 H1 第一刀） | `3f519047` |
| polish(ui): CTA 三階 token＋既有次要／三次鈕改 soft／quiet（美術審 H1 第二刀） | `2ca12d7c` |
| polish(ui): `.subscribeCta` 去玻璃＋七處主鈕綁 `--cta-solid-*` | 見本 commit |

> **美術審編號（C1）：** `DESIGN.md`／`CHANGELOG.md` **沒有** M1–M8、L1–L7 條目本文。唯一出處是 H3 登記時寫「其餘 16 項（H1 CTA 語彙、M1–M8、L1–L7）記在看板」——看板未入庫。下表**不發明** M／L 編號。
>
> **H 列對照（C2）：**
>
> | ID | 內容 | 狀態 |
> |----|------|------|
> | H1 | CTA 語彙：第一刀七處主鈕墨板白字；第二刀 soft／quiet token；`.subscribeCta` 去玻璃＋七處綁 `--cta-solid-*` | 已修：三刀皆入 `main`（#163、#165、`7652354d`），Darwin 基線已重錄 |
> | H2 | `/stories`、`/feedback` 桌機暖色底全出血 | `7d6f4e31` |
> | H3 | 宇宙地圖 ≤480 直向直式舞台 720×1400 | `f712c5d9` |
>
> **看板 18 項入庫（2026-09-16，對照 main `c03f9c48`；看板 https://claude.ai/code/artifact/37642bf6-4e03-4eaa-8a67-70a2bf72501e）：**
>
> | ID | 項目 | 狀態 |
> |----|------|------|
> | H1 | CTA 一站七種，無主／次階層 | 已修：`3f519047`→`7652354d`＋收尾（LatestHero 綁 solid、Threads 綁 soft、9 張 Darwin 基線重錄）見本 commit |
> | H2 | `/stories`、`/feedback` 桌機色底只鋪內容欄 | 已修 `7d6f4e31` |
> | H3 | 宇宙地圖手機首屏島太小、熱點蓋島 | 已修 `f712c5d9`（三處與 Plan 不同已記於 Plan 實作紀錄） |
> | M1 | 故事頁桌機三種欄寬、本集介紹卡懸中 | 已修：Plan `docs/plans/2026-09-17-story-desktop-intro-column.md`；介紹卡進左欄與 CTA 同軸、去左緣條 `9f9f3477` |
> | M2 | 夜間 hero 亮度不一致（SiteHeader 無 scrim） | 已修：`.scene::after` 夜間 `--bedtime-veil` 漸層（同 Landing 配方）`3f298882` |
> | M3 | `/stories` 桌機 hero 比 LatestHero 卡小；`/subscribe` 重複同圖 | 頁首列已還原：hero 置中大圖、標題在下（使用者回饋主視覺被擠掉）；`/subscribe` 桌面本已是兩欄 Option A，同圖沿用、不另生圖 |
> | M4 | 角色圖鑑定裝照場景／棚拍兩套背景混排 | 已修（CSS 統一底墊，不重拍）：日間 multiply＋兩主題邊緣暈影 `fc0467a1` |
> | M5 | 手機故事列表 88px 縮圖＋三行摘要像目錄 | 已修：≤480 縮圖 120px、摘要 2 行 `fc0467a1` |
> | M6 | RelatedStories 與 StoryCard anatomy 不同 | 已修：相關／收藏／主題／車種列表一律 `hideMeta` `fc0467a1` |
> | M7 | 家長頁育兒小筆記左緣色條容器；統計格第二列變高 | 已修：callout 改 hairline＋elevated 卡；統計格刪「同步檢查」剩三格，桌機直向堆疊 `3f298882` |
> | M8 | `/subscribe` 登記關閉時是空殼 | 已修：關閉時四平台大按鈕列成主內容 `fc0467a1` |
> | L1 | 頁尾 ConnectHub 390 折 3+1；分隔點孤懸行尾 | 已修：≤480 4 欄 grid；分隔點改 `.metaLegal::before`，折行時不畫 `3f298882` |
> | L2 | 播放器「AI」鈕無說明；主播放鈕不夠主 | 已修：`--play-size` 大一階、圖示改 Aa `fc0467a1` |
> | L3 | EP chip 隨集變色；遊戲卡年齡出現兩次 | 已修：EP chip 固定 `.marker-lilac`；遊戲卡拿掉封面角標 `3f298882` |
> | L4 | 年齡「3–6」vs「約 3–7」；「勇氣」「勇敢」兩分類 | 已修：`ageRange` 統一「約 N–7 歲」、FAQ 3–7、「勇敢」併「勇氣」 `3f298882` |
> | L5 | `.site-root{min-height:100%}` 疊 65px 頂欄，水合前點圓鈕推頁 | 已修：`min-height: calc(100% - var(--nav-h))` `3f298882` |
> | L6 | `/about` 全站唯一無圖頁（建議） | 已修：馬米＆Bonbon 圓形頭像（既有定裝照） `fc0467a1` |
> | L7 | Landing 首段桌機圖左上三分之一霧化（資產） | 已修（不生圖）：hero-parallax props 合成遠景，腳本＋原稿在 `assets/landing/segment-stories/` `7b3b1d11` |
>
> 舊註「本文不在 repo，無法對照現況」已由上表取代。下面只列 DESIGN／TODOS／CHANGELOG **已寫、未貼 M／L 號**、且 H1 刻意沒做的後續（不是把它們編成 M1…）。
>
> | 來源 | 項目 | 對 H1–H3 |
> |------|------|----------|
> | DESIGN §Landing、TODOS pending | 拿掉 CTA `nowrap`（半形「 →」孤行；<348px Dudu） | 未動；nowrap PR #164 已關、不復活 |
> | DESIGN §Landing、TODOS pending | 不放／不靜默啟用 `playCta` | 未啟用；`.subscribeCta` 已去玻璃，字級／高度落差仍在 |
> | DESIGN §CTA 三階 | 不建 React `Button` | 維持不做 |
> | DESIGN §CTA 三階 | Landing `.cta`、留言送出、`PlayButton`、`GameChrome`／`BlockDropView` 不吃三階 | 刻意未吃 |
> | CHANGELOG H1 | 404 主鈕、`--cta-warm-*` 貼紙 | 刻意未改 |
> | TODOS | Darwin 視覺基線本機重錄 | H1 之後仍待本機 A |
> | TODOS pending | `.scrim` 左下 0.52 可調淡 | 本輪不做；未宣稱是 M／L |

### 本輪已完成（2026-09-10）

| ID | 說明 |
|----|------|
| polish(feedback): 留言板拿掉照片、信紙格線與同意勾選 | 見本 commit |
| polish(player): 快進／倒退改依插圖換頁 | `4b53c16c` |

### 本輪已完成（2026-09-08）

| ID | 說明 |
|----|------|
| polish(feedback): `/feedback` 信紙表單恆可填，mailto 改備援 | `a1874234` |

### 本輪已完成（2026-09-05）

| ID | 說明 |
|----|------|
| polish(nav): 整站拿掉內頁左下 KidsPlayDock；兒童三入口只留漢堡抽屜 | `ffd7489` |
| feat(nav): 抽屜加「關於我們」＋`/about` 寫入馬米原稿 | `20e8df3` |
| polish(about): `/about` 拿掉這是什麼／怎麼使用／用車種找故事，只留馬米原稿 | `490fe1c` |
| feat(feedback): 站內留言牆 `/feedback`＋密語後台 `/studio/feedback`（先審後發、信箱不公開） | `806915c` |
| feat(stories): 桌機找故事縮圖網格＋縮圖／完整切換（≥768 兩欄、≥1280 三欄） | `c9a50fd` |
| polish(feedback): 表單 SSR／Server Action＋牆滿 3 則才列、示範文案 | `38c8a09` |
| fix(intro): 依 ADR-0003 取消首頁自動導向 `/intro`，頁尾加 SSR 入口 | `ef494c28` |

### 本輪已完成（2026-09-02）

| ID | 說明 |
|----|------|
| fix(universe): `/adventures` 首訪提示 ≤480 改錨天象帶之下（原被 strip／dock／MapControls 三層遮死＋固定 459px 溢出）；色票改 `--map-chip*`；文案縮為「點一座島，飛過去玩」 | `2824430` |
| fix(nav): 訂閱下拉 ≤480 改錨定 `.inner`，修左緣溢出 −23／−31／−38px；新增 `e2e/nav-subscribe.spec.ts` | `08ba718` |
| fix(sync): #141 quality CVE／新集 vitest／GH013 fail-fast | `341f060` |
| chore(sync): T5 合入 ep-28 MVP（#145 squash；字幕仍為草稿） | `11f6d67` |
| fix(sync): GH013 waiter 鏡射 quality／build-and-public-e2e commit status | `fc419be` |
| content(ep-28): 字幕校對 `--mark` + 手切 17 幕（尚未出圖） | `874d4dd` |
| fix(landing): 刪除與漢堡抽屜重疊的 ExploreGrid；≤768 SegmentNav 短標常駐；地圖提示不再當 live region；共讀區觸控 ≥44px | `f6b29fe` |

> **稽核來源：** 2026-09-02 桌機／手機對等稽核（8 頁 × 6 尺寸）。內容對等本身**全綠**——8 頁在 D1／M1 的 DOM 連結、文字節點、標題階層逐字相同；這兩項是純版面缺陷。
>
> **CI 盲點已一併修掉：** `e2e/universe-map.spec.ts` 的 `openMap()` 預設 1280×800，三個既有 tap hint 測試全跑桌機寬，而島選擇列只在 ≤480 渲染；`toBeVisible()` 又不偵測遮蔽。已補 320／360／375／390 的 `elementFromPoint` 遮蔽偵測與矩形不重疊斷言。
>
> **稽核列出但刻意不改（理由見 CHANGELOG）：** 漢堡 icon-only（DESIGN §99 產品覆寫）、首頁四段標題入圖、島選擇列 chip ellipsis、`car-park@3x`（稽核腳本誤報，實檔 792×780 正確）。
>
> **本輪已收（稽核後續）：** ≤768 SegmentNav 短標常駐＋`role="list"`；`.tapHint` 不再當 live region（改 `data-testid`，說明由 `#universe-map-guide` 承擔）。
>
> **另開任務（已知落差，本輪不做）：**
> 1. `.next` chevron 僅 ≥980 顯示，手機以底列短標承接——**不是功能對等**：chevron 講「還有更多」，底列講「有四個位置」，是不同可供性。
> 2. DESIGN.md §54 寫 `@container nav-inner (max-width: 300px)`，實作與 §99／§281 都是 **420px**，文件內部不一致。
> 3. DESIGN.md §282 已登記 `.panel` 的錨定陷阱，`.dropdown` 的姊妹案（≤480 `.wrap: static` ＋顯式 `right`）也該登記在旁。
> 4. **相機頂部保留區僅 28px**（`map-camera-utils.ts` 的 `LABEL_SCREEN_PAD`），而底部保留 148px。提示現在錨在天象帶之下（約 map-y 124），理論上仍可能與最上方島嶼的木牌在 8 秒內重疊；新 e2e 只測 z>4 的三個 chrome 浮層，`elementFromPoint` 對畫在 z 4 之下的場景元素是看不見的。宜實測 360／375／390 的實際間距並決定要不要加頂部保留。
> 5. `.tapHintText` 仍是硬編碼 `font-size: 15px`（DESIGN §212 已把字級收斂為 role token）；`SubscribeMenu.module.css` 的 `min-width: min(240px, calc(100vw - 24px))` 與新的 16px 右錨不再一致，且 `100vw` 含捲軸寬。兩者皆不影響現行行為。
> 6. 提示在 DOM 中排在地圖與島嶼按鈕之後，但 ≤480 視覺上排最前 → Tab 焦點會從畫面中段跳到頂部（2.4.3／1.3.2 輕微落差，且僅存在 8 秒）。

### 本輪已完成（2026-09-01）

| ID | 說明 |
|----|------|
| polish(landing): 分區 CTA 改不透明暖深墨板＋白字 | `b1ff674` |

> **加強優先序（2026-07-16）：** 見 [docs/STRENGTHENING-PRIORITY.md](./docs/STRENGTHENING-PRIORITY.md)（對齊本檔 UX-P0-1／UX-P1-5／LIST-2／P3，不另開任務系統）。
>
> 單一執行優先序；詳情連結各章。Growth-P1a/b、LIST-2、MAP-UX-P1 已於本日收尾。

| # | ID | 類型 | 工時 | 狀態 |
|---|-----|------|------|------|
| 1 | [UX-P0-1](#兒童-ux-與親子互動稽核2026-07-11) 家長閘門 | trust | M | ✅ `4c0ea22` |
| 2 | [UX-P1-5](#兒童-ux-與親子互動稽核2026-07-11) 全站 e2e | eng | S | ✅ `99cf197` |
| 3 | [UX-P0-4](#兒童-ux-與親子互動稽核2026-07-11) challenge 遊戲提示 | trust | S | ✅ `1c1ca1b` |
| 4 | [Growth-Measure-1](#growth-measure-1-成長量測) SoundOn 回鏈 | ops/growth | S | ✅ `42a9d38` |
| 5 | [UX-P1-2](#兒童-ux-與親子互動稽核2026-07-11) 詳情頁反思收合 | ux | S | ✅ `42a9d38` |

### 標題列去框／字級／夜間抽屜（2026-08-31）　✅ 已完成

> Approved Plan：`/tmp/agent-plan-1788104186.md`（`/agent-plan` 委員會：Codex 工程審、Opus 設計審；**Grok 對抗審缺席**——`cursor-agent` 與 `grok` CLI 兩路皆回未認證）。
> 決策 D1=A（品牌 `--fs-h4`／三控制項 `--fs-body`）／D2=B（移除底線，只留字重 800）／D3=B1（`--nav-panel-bg` = `--card` 50% + `--landing-brand-ink` 50%）。

- [x] 三項使用者回報全修，見 CHANGELOG「標題列去框＋字級收斂＋夜間抽屜暖化」　`fafb72f`

**過程中抓到兩次自己寫的假綠測試**（都已修正並重驗鑑別力，記在此避免再犯）：
1. CSS 契約用 `\.selector\s*\{[\s\S]*?prop` 比對——`[\s\S]*?` **會跨越 `}`**，命中檔案後段別處的同名宣告。`box-shadow: none` 那條因此原本恆綠。修法：以 `css.indexOf("}", start)` 切出區塊再比對，且**要先去掉註解**（註解本身會提到 token 名或 `clamp(`）。
2. e2e 讀 `getComputedStyle().backgroundColor`，但 `color-mix()` 在 Chromium 回傳 `color(srgb 0.54 …)`——**0–1 浮點非 0–255**。當成 0–255 讀會讓每個色都近黑、任意兩色對比恆為 ~1:1，色帶斷言永遠不可能失敗。已改為截圖 + `sharp` 取真實合成像素。

### VIS-DEBT-4　視覺容差對「只改頂欄」幾乎沒有解析度　`eng · S · VIS-DEBT-3`

本輪實測（**以 Playwright 自己的度量**，把 `maxDiffPixelRatio` 暫時設 0 逼它吐出實際值）：
頂欄字級 0.94rem→1rem ＋拿掉一條 accent 底線，在 clip 到 header 的 `site-nav-980-light` 上
是 **582 px / ratio 0.01**，門檻 0.02 → 只用掉一半預算，靜默通過。
fullPage 快照更沒解析度，頂欄只佔總像素極小比例，`visual.spec.ts:107` 的註解自己就寫了
「0.02 在 1280×4448 上等於容許 11.4 萬像素不同」。

> 量測方法注意：自寫的「逐通道差 >12 即計入」比 Playwright 的 pixelmatch（YIQ 色距、
> 預設 `threshold: 0.2`）**嚴得多**，同一組圖前者算出 1.93%、後者 1%。兩者不可互相代入；
> 要談「離門檻多遠」只能用 Playwright 的數字。

已驗證視覺套件本身沒壞（把 navLink 改成 `2rem`，`home-390-light` 確實紅）。
問題是**容差對頂欄這類小面積 chrome 沒有解析度**，VIS-DEBT-3 裝的 pre-push 閘門
也因此擋不住（它只看「有沒有 snapshot 變更」，而這種改動不會產生變更）。

建議：`site-nav-*` 這類 clip 快照改用更嚴的門檻（如 `maxDiffPixelRatio: 0.002`），
fullPage 維持 0.02 吸收字體 hinting 噪音。未做——超出本輪 scope，需另案評估三張
clip 快照在不同 macOS／Chromium 版本上的自然噪音底線。

### Top Bar 改版（2026-08-29，三段 PR）

> Approved Plan：`/tmp/agent-plan-1788007764.md`（`/agent-plan` 兩輪委員會：Codex 工程審 ×2、Opus 設計審 ×2；Grok 對抗審缺席）。
> 決策 D0=C（桌機常駐兒童三入口、家長項收抽屜）／D1=A／D2=A／D5=A／D6=A／D7=B／D8=B／D9=A／D10=A。

- [x] **PR1 首頁探索區**　`landing · M · 無`　地圖大卡＋六格磁貼牆，放頁尾 snap pane 之上、不新增第五段；首頁 HTML 常駐 7 個內容頁入口  `b9de774`
- [x] **PR2 Header／Subscribe／contact**　`nav · L · PR1`　頂欄收斂為品牌 pill＋帶文字「選單」觸發器＋單一 CTA「訂閱」（~~留言移入抽屜「給爸媽」組~~ → **2026-08-30 CRITICAL-2=A 覆寫，留言回到頂欄**）；桌機常駐兒童三入口（D0=C）；抽屜連結改常駐 DOM＋`inert`；`feedbackHref()` env→mailto；訂閱空清單退 `/subscribe`；主題切換移入抽屜底部；`openMenu` 浮層互斥＋斷點 reset＋outside click。DESIGN §53／§99／§276／§277 已改寫（§241 未動——D8=B 不改 footer）  `b9de774`
- [ ] **PR2 後續（設計審建議）**　`nav · S · PR2`
  - **(1) 觸發器文字「選單」— ✅ 已覆寫（2026-08-30）**：改最右 icon-only（`aria-label` 仍為開啟／關閉選單）。兒童主路徑改走內頁 `KidsPlayDock`／漢堡抽屜，抽屜 7 列仍保留兒童項。`91dfb25`。
  - **(2) 「留言」移入抽屜 — ✅ 已完成**（使用者裁決 B，見 `b9de774`）。決策關鍵是實測首頁曾同時有三個指向同一信箱的入口。**2026-08-30 CRITICAL-2=A 覆寫，留言回到頂欄**（接受與頁尾／ConnectHub 可能同信箱）。
  - ✅ (3) 觸發器 `aria-label` 固定「選單」，開關只靠 `aria-expanded`；e2e 契約一併改（2026-10-26）。
  - ✅ (4) 改成完整模態（兩個斷點都是，2026-10-26）：背景 inert（共用 `hooks/useModalLayer.ts`，抽屜留在膠囊裡、從抽屜往上把每層兄弟設 inert，計數避免巢狀互相解除）、`html` 與首頁 `[data-landing-scroll]` 鎖捲動、暖褐遮罩（`.bar` 內 `.inner` 外，`.bar::before` 在遮罩上重鋪頂欄底色）、頂欄其他項目淡到 45%、Tab 在抽屜與觸發器之間環繞（`useFocusTrap` 的 `include`，且 Tab 一律由 trap 決定，Safari 預設 Tab 跳過連結時也圈得住）、Esc／遮罩／換頁（含上一頁）／跨 980 都關並把焦點還觸發器。Chromium＋WebKit e2e 守。
  - (5) ~~睡前模式 veil 可能蓋掉磁貼標題對比~~ **已實測排除（2026-08-30）**：線上正式站 `data-theme=night`＋`data-bedtime=true`，並把探索區推到視窗頂端 60px（veil 漸層最深的 36–38% 正下方）量測合成像素——磁貼標籤 **7.22:1**、地圖大卡標籤 **6.94:1**、區塊標題 **6.25:1**（正常捲動位置），門檻 4.5:1，最低仍有 1.6 倍餘裕。
- [x] **PR3 Footer／效能／文件**　`perf · M · PR2`　footer 不補 7 連結（D8=B，標 N/A）；`.env.example` 修正 `NEXT_PUBLIC_FEEDBACK_FORM_URL` 的雙消費點契約；Lighthouse baseline 實測入帳；既有 17 處裸 `<img>` 維持（D9=A）  `99e5739`
  - **ConnectHub Email 與頁尾「聯絡我們」不是漏洞**：DESIGN 首頁 IA 已明文登記「關於我們／聯絡我們在頁尾 meta（聯絡另有 ConnectHub Email icon）」——這是刻意的雙管道。PR2 移除的是**第三個**（頂欄留言），非既有兩個。前一版待辦寫「建議擇一」是我讀規範不全，已撤回。

> **Lighthouse mobile baseline（2026-08-30 實測，本機 `npm run start` ＋ Lighthouse 13.4.1 預設 mobile 節流，各 3–6 次取中位數）：**
> | 版本 | Performance | LCP | CLS | a11y | SEO |
> |------|------------|-----|-----|------|-----|
> | `7e70c1c`（改版前） | **78** | 6.0s | 0 | 100 | 100 |
> | `d5bccab`（PR1+PR2） | **78** | 6.1s | 0 | 100 | 100 |
> | 線上 `podcast-website-mu.vercel.app` | 78–81 | 4.8–5.8s | 0 | 100 | 100（BP 100） |
>
> 結論：本次改版**效能中性**（Performance 中位數持平、LCP +0.1s 在雜訊內、CLS 皆 0）。
> 但外部清單的絕對門檻（Perf ≥85、LCP ≤2.5s）**在改版前的 main 上就已不達標**，
> 因此依 Approved Plan 改用相對門檻：**不得劣於 baseline**。要真正拉到 85／2.5s
> 是另一件事（四張滿版 hero 的 LCP 工程），不屬本輪 scope。
> 注意：本機 `npm start` ＋模擬 4G 節流與 Vercel CDN 不同環境，數字不可互相比較，
> 只可各自比對同環境的 before/after。

> **頂欄背景既有事實（PR2 發現）：** landing 桌面的 `.bar` **從來就不是透明的**——`html:has([data-landing-root]) .bar`（特異性 0,2,1）壓過 `@media (min-width: 980px) .bar { background: transparent }`（0,1,0），實測 1440px 下日夜皆為 86% 桃色。「1c 懸浮膠囊」的視覺其實由 `.inner` 承擔。這不是本輪造成的，但規範敘述與實作不一致，值得另案釐清。

### SYNC-DEBT-1　Apple 同步 workflow 停擺 3 天（YAML 語法）　`ops · S · 無`　✅ 已修

**症狀：** `sync-apple-podcast.yml` 每次 push 都產生立刻失敗、**無 log** 的 run（`log not found`），GitHub 顯示「This run likely failed because of a workflow file issue」，run 名稱是檔案路徑而非 `Sync Apple Podcast`。

**根因：** 逐 commit 驗證 YAML 可解析性 → `1c96c33` OK、`95641a1` OK、**`01a4047`（2026-08-27「fix(sync): GH013 改開 PR」）FAIL @178**，之後一路壞到 `68ae241`。該 commit 在 `run: |` 的 block scalar 裡讓 `gh pr create --body "…"` 的 shell 雙引號字串跨三行，**續行落在第 0 欄**——block scalar 內容縮排是 12 空格，任何回到第 0 欄的行都會終止該區塊，YAML 於是把後面當 mapping 解析並在 178 行爆掉。shell 本身合法，但 YAML 先看到檔案。

**影響：** `repository_dispatch`／`schedule`／`workflow_dispatch` 三個觸發器全部失效 → **Apple Podcast 新集自動同步停擺 2026-08-27～08-30**。

**為什麼契約測試沒抓到：** `sync-workflow-contract.test.ts` 全是 `readFileSync` + 正則字串比對，**從不 parse YAML**，所以那三天 `npm test` 一直全綠。

**處置：** body 改 `printf '%s\n\n%s\n'` 組合、不再跨行（並就地留下註解說明為什麼不能跨行）；契約測試新增「workflow YAML 可解析性（語法閘門）」共 6 條，涵蓋四支 workflow 並斷言 sync 的三個觸發器仍在；`js-yaml` 由 transitive 提升為明確 devDependency。**鑑別力已驗證**：對壞掉的檔案回 2 failed，對修好的檔案全綠。

> 修好後 `01a4047` 原本要解的 GH013 問題會重新浮現（sync bot 直推 main 撞 required checks）——那段邏輯本身是對的，只是寫壞了，應可正常走 sync/* PR auto-merge。**下次新集上架時需觀察**。

### CHAR-PENDING-1　阿禾（EP37 收割機）待補角色資料　`content · S`　📋 pending

阿禾出現在 EP37 摘要與字幕，角色資料還沒有他。沒有核准的定裝照前不進 `data/characters.json`（角色圖鑑要圖）。定裝照核准後：加一筆（`firstSeen: "ep-37"`），和素材同一張 PR 上架。2026-12-02 由正式站改善計畫 2-7 登記。

### SYNC-DEBT-2　#141 ep-28 已上架，待出圖　`ops · S · SYNC-DEBT-1`　📋 pending

**背景：** #141 三條工程根因已修（`341f060`）；ep-28 MVP 已由 sync 上架至 `main`（#145 `11f6d67`）。**字幕已人工校對並 `--mark`**（131→130 句）；**17 幕已手切**（OpenAI 429，未跑官方 `--segment-only`）。**尚未出圖**。GH013 auto-merge 假等另見 waiter 鏡射 commit status 修復。

**上架後須走 EPISODE-WORKFLOW 1–4（依序、不可跳步）：**
1. ✅ sync 合併後確認站上 MVP（單封面、`pageCount=1`）
2. ✅ 人工 `npm run proofread:subtitles -- ep-28 --mark`（見本 commit）
3. ✅ `data/scenes/ep-28.json` 手切 17 幕（見本 commit；官方 `--segment-only` 因 429 未跑）。2026-11-30 插圖暫停期間搬到 `docs/illustration-paused/ep-28.scenes.json`，發行檢查才不會把 EP28 當「做到一半」擋下；恢復步驟見該資料夾 README
4. 審稿通過後才 `npm run illustrate`（須另文字准許 API；額度須先補上）
5. `--approve` 後更新 `pageCount`／角色圖鑑等

> 資料基準為 28 集／`ep-28`。勿把「已校對／已切幕」寫成已出圖。

### VIS-DEBT-3　視覺 baseline 再度全面過期（根因＝沒人跑）　`eng · M · VIS-DEBT-1`　✅ 已結案

**症狀（PR1 發現）：** `npm run test:visual:trusted` 在**乾淨 `7e70c1c`** 上就有 **44 張** baseline 失敗（stash 掉本輪變更後同樣紅，故與本輪無關）。

**根因（2026-08-30 調查，兩項獨立證據）：**

1. **首頁 diff 圖**：紅色差異區精準落在四處，每處都對得上一個 commit——「01 / 04」段編號（`de9d969` 刪段編號）、疊圖主標與「聽最新一集」（`784f728`）、CTA 膠囊（`de9d969`＋`63f96c7`＋`2008a46`）。**baseline 裡還留著三天前就刪掉的段編號與疊圖主標**。故事卡與集數內容**未**出現在差異區 → VIS-DEBT-1 的 `GROWING_PAGE_IDS`＋`volatileMasks` 修法**正常運作**，不是它復發。
2. **`/about` 高度差**：`Expected 390x2164, received 390x2002`，矮 162px；diff 圖上半頁全灰、**從「給家長：點播放鈕…」以下整片紅**。對應四個頁尾移除 commit（`63f96c7` 去家長導讀、`ee80d3f` 去安心訊號列、`ac128f4` 去遊樂園入口、`f23fc66` 去隱私說明）。

**為什麼是 44 張：** `157111e`（2026-08-25 最後一次重錄）之後 4 天內約 **20 個 UI commit** 直接 ship，且都改在共用元件上——`SiteFooter`／`ConnectHub` 影響每一頁的頁尾、`SiteNavBar` 影響每一頁的頂欄、design-token 遷移系列造成全站微幅位移。一個頁尾改動就能同時打掉 30+ 張快照。

**真正的問題不是「要不要重錄」，而是這個本機 pre-push 工具沒有任何機制強制被執行**——`docs/AGENT-DOMAIN.md` 驗證矩陣早就寫了「視覺回歸（改樣式／版面時）」這一列，仍然擋不住。

**處置（本 commit）：**
- 全部 59 張 baseline 重錄（45 張實際變更）。抽樣目檢 4 張：`site-nav-980-light`（頂欄三入口＋選單，無留言無主題鈕）、`home-390-light`（無段編號／無疊圖主標，深色玻璃 CTA）、`about-390-light`（頁尾四項移除已反映，高度 2002px）、`stories-390-night`（頂欄不反轉，維持日間桃色）。**其餘 41 張未逐張目檢**——這是本次的已知缺口。
- 新增 `.githooks/pre-push` 機械閘門：push 若動到 `components/`／`app/` 的 tsx／css（或 `visual.spec.ts`／`visual-helpers.ts`）而 `e2e/visual.spec.ts-snapshots/` 零變更 → 擋下，逃生門 `SKIP_VISUAL_GATE=1`。
- `package.json` 加 `prepare: git config core.hooksPath .githooks`（`npm install` 時自動裝）。
- 契約測試 `scripts/lib/visual-baseline-gate.test.ts` 守住閘門不被靜默拿掉（hook 本身只在本機 push 執行，這是唯一會進 `npm test`／CI 的守點）。
- **閘門鑑別力已驗證**：對真實歷史區間 `157111e..7e70c1c`（20 個 UI commit、零 baseline 變更）回 exit 1；對 `157111e`（有重錄）與純 docs commit 回 exit 0；逃生門回 exit 0。

### 宇宙巢狀導覽（M0–M3）

> URL 為導覽唯一來源：世界地圖 → `/adventures/[zone]`。座標 0–1（runtime 轉 px）。

- [x] M0 `data/universe.ts` 單一資料來源 + zod 驗證  `02f2a51`
- [x] M1 `/adventures/[zone]` 路由 + `targetFor()` 相機  `e00483f`
- [x] M2 `@modal` 熱點層 + focus 管理 + prefetch  `e915355`
- [x] M3 逐島填 hotspots（恐龍島優先）  `5c6784a`

### 小車呈現定版（2026-07-28）

- [x] 設計 spec：[宇宙地圖小車呈現定版](#宇宙地圖小車呈現定版2026-07-28)  `130d776`
- [x] LOD 純函式＋資料 idleSpot／每島一台招牌  `4df55fc` `748e760`
- [x] useRoamerSim idle／joyride／crossing  `0206042`
- [x] 層接 LOD＋關巡邏＋稀有跨島  `ddeed40`
- [x] Art Bible §12.8／TODOS 對齊  `8ce39f6`

### Hero 橫向 2.5D 改版（2026-09-09）

> 規格：[`docs/specs/HERO-PARALLAX-SPEC.md`](./docs/specs/HERO-PARALLAX-SPEC.md)。Phase 1、2、3、3b、4 已落地；Phase 2b／2c／3c 未開始。

- [x] 規格 v1：診斷、角色設定書、六層分層規格、實作路徑、阻擋項  `見本 commit`
- [x] Phase 1 角色設定書入庫：`scripts/lib/character-sheet.ts` SSOT ＋契約測試，掛進 roamer prompt 與 `小紅賽車` `desc`（未跑生圖；`desc` 不被 UI 渲染，零像素影響）  `見本 commit`
- [x] §2.5 canon 裁決：**必須 follow 定裝照**（C 案）。設定書的「大燈眼／黃條紋／星星天線」三項作廢；SSOT 正向鎖 canon 臉部配置、負向擋這三種漂移  `見本 commit`
- [x] Phase 2 `build.py` 小紅幾何補齊：補車門白圓底號碼「2」＋微笑線加粗加寬，並修好縮短車身後 `Bumper`／`Headlight`／`Smile`／`Hood stripe` 仍釘在舊車頭座標的浮空破綻（規格 §0.4）。與 `npm run release:hero-world` 同一 commit；runbook 與教訓見 [`PHASE2-CANON-ALIGNMENT.md`](./assets/blender/hero-world/PHASE2-CANON-ALIGNMENT.md)  `見本 commit`
- [x] ~~Phase 2c 引擎蓋長雙條紋＋引擎蓋大「2」、大燈白色外環、`blue` 色票偏青、後照鏡紅球浮空~~ — **被取代（2026-10-26）**：3D 車身已隨 Phase 3c 下架，不實作。
- [x] ~~Phase 2b 輪徑對車高比例收斂~~ — **被取代（2026-10-26）**：`build.py`／`config.ts` 已隨 Phase 3c 刪除，不實作。
- [x] Phase 4 六層 tile 素材：四張零件表以 ChatGPT Images 2.5 生成（L0 走 CSS、L4 沿用既有 roamer sprite），由 `npm run compose:parallax` 合成為可平鋪 tile。零件表在 `assets/landing/hero-parallax/props/`、產物在 `public/landing/hero-parallax/`、接縫對照圖在 `verify/`。L3 路面另做色彩校正（`#a47846` → `#cfb789`，對齊 Art Bible 步道色）＋整數虛線週期裁切＋預乘 alpha 交叉淡接，左右邊緣 RGBA 平均差 11.9 → 3.6  `見本 commit`
- [x] Phase 3 橫向視差帶前端：`components/landing/hero-parallax/HeroParallax.tsx` 純 CSS transform、reduced-motion 退靜態、暫停凍結動畫；HeroWorld 以 `HERO_STAGE` 選舞台，**預設仍是 world**（A/B 並存）。`NEXT_PUBLIC_HERO_STAGE=parallax` 全站切、`?stage=parallax` 本機看。visual baseline `intro-parallax-1440x900`／`390x844`  `見本 commit`
- [x] Phase 3b 切預設舞台為 parallax：intro-portal e2e 改寫為視差帶契約（刪 3D 失效面、新增「永不請求 WebGL context／不載 three chunk」）、退役 intro-poster／ready／greeting 六張 baseline、三支 3D 指標 QA 腳本固定走 `?stage=world`。對照表見規格 §5.1  `見本 commit`
- [x] Phase 3c 下架 R3F／Three（2026-10-26）：刪 7 支 3D 元件、`config.ts`／`art-direction.ts`／`active-clock.ts` 與測試、`three`／`@react-three/fiber`／`@types/three`／`@gltf-transform/*`／`gltf-validator`（`node_modules` −155 套件）、`public/models/hero-world`、`assets/blender/hero-world`、七支 3D 腳本與 npm scripts；`HeroWorld.tsx` 留作入口殼、`data-stage` 固定 `parallax`。build `static/chunks` 3704KB → 2760KB（three chunk 920KB 本來就是 lazy，三個主要頁面每頁少一支腳本、約 −10KB）。驗收：開場自 9/12 已下架、正式站看不到視差帶，改成正式站 12 組（Chromium／WebKit／iPhone 模擬 × 日夜 × 減少動態）確認沒有 WebGL、沒有 three chunk、沒有錯誤，加本機打開旗標跑 intro-portal 三引擎，視差契約全過（細節見規格 §5.1.1）。3D 文件移到 `docs/archive/`。見本 commit。
- 後續（重新開開場前要做）：`e2e/intro-portal.spec.ts` 從 9/12 起一直被跳過，已經過期——進入後網址會停在 `/?enter=1`（測試預期 `/`，有時 router.replace 來得及、有時來不及，所以時好時壞）、Safari 預設 Tab 不停連結（鍵盤與焦點兩項）、Playwright WebKit 中鍵不開新分頁、雙擊時導航中斷的網路錯誤。打開 `INTRO_PORTAL_ENABLED` 前先修。`eng · S · 無`

> **核對出的五項落差**（實作前必讀，見規格 §0.2）：Hero 的車是 `build.py` 程序化建模不是生圖；微笑線存在只是太細；角色 Logo 系統已移除故該論證前提失效；缺 Do-NOT 的是 roamer 生圖管線不是 Hero；設定書的「大燈眼／黃條紋／星星天線」三項與定裝照 canon 牴觸——**已裁決 follow 定裝照，該三項作廢**。

### 角色 Logo 識別系統（已移除）

角色 Logo 系統已移除，程式碼保存於 tag `archive/character-logo-system`。

### 本輪已完成（2026-08-30）

| ID | 說明 |
|----|------|
| polish(nav): 漢堡最右 icon-only、首頁／訂閱去框、三詞撐滿中間 | `91dfb25` |
| polish(nav): 標題列同構＋內頁 KidsPlayDock 三顆 | `cd21fd3` |
| polish(nav): 頂欄分流 1=C 2=A 3=A | `30423bd` |
| polish(landing): 首段拿掉可見網站簡介 | `82fff4d` |
| polish(landing): 首段拿掉可見標題 lockup | `671af5b` |

### 本輪已完成（2026-08-29）

| ID | 說明 |
|----|------|
| polish(stories): 找故事拿掉「車車」「主題」欄位副標 | `1f6bfc5` |
| polish(footer): 頁尾拿掉「去遊樂園玩」入口 | `ac128f4` |
| polish(footer): 頁尾拿掉安心訊號列 | `ee80d3f` |
| polish(landing): 刪 01/04、CTA 長句＋深色玻璃 ghost；宇宙短標 navLabel | `de9d969` |
| polish(ui): 有封面卡去描邊；無影像塊留 hairline | `de9d969` |
| test(e2e): 睡前定時提示鎖定日間；宇宙地圖空白海取點抗 flake | `702c096` |
| polish(footer): 頁尾拿掉「給家長：點播放鈕…」導讀 | `63f96c7` |
| polish(landing): 分區 CTA 改標題字級 Baloo／Huninn | `63f96c7` |
| polish(landing): CTA 加大、白邊、奶油黃字 | `2008a46` |

### 本輪已完成（2026-08-28）

| ID | 說明 |
|----|------|
| polish(stories): 單集摘要 ingest 截短為三行以內（ep-7–ep-27） | `a3bd623` |
| polish(nav): 行動漢堡拿掉搜尋列 | 見本 commit |
| polish(footer): 頁尾拿掉「隱私說明」連結 | 見本 commit |
| polish(connect): 「訂閱追蹤」改「社群」 | 見本 commit |
| polish(connect): 「收聽」改「頻道」、拿掉 Podcast App 副標 | `2483bd3` |
| polish(footer): 去遊樂園玩拿掉「小遊戲 · 免下載」 | `2483bd3` |
| polish(nav): 行動漢堡拿掉玻璃外框 | `2377074` |
| polish(landing): 四段 hero 拿掉疊圖主標與聽最新一集 | `784f728` |

### 本輪已完成（2026-08-27）

| ID | 說明 |
|----|------|
| docs(play-map): 記錄全國視角地圖退役結論（proto／cluster 調查，避免重跑） | `0dfefd9` |
| chore(play-map): 移除內部全國地圖 proto | `07d3bcf` |
| feat(play-map): 地圖改為僅服務已選縣市或附近 | `e97858e` |
| fix(play-map): 磚牆欄語意註解與 coverage 可造訪文案 | `d01906f` |
| fix(sync): GH013 改開 PR；略過已 --mark 字幕再處理（#129） | 見本 commit |

### 本輪已完成（2026-08-26）

| ID | 說明 |
|----|------|
| chore(sync): 上架 ep-27 小紅豆汽車勇敢上學 MVP（本機 resync；字幕待 GHA 補轉錄） | `19fe909` |
| fix(stories): ep-27 封面補 AVIF／WebP（播放頁 picture 不再 404） | `887a412` |
| test(geo): live 煙霧對齊 MVP 無字幕（不強制最新集 VTT 200） | `d588ef7` |
| test(geo): live 煙霧只看最新 RSS item、VTT 404 不接受 redirect | `60a2def` |
| test(geo): VTT 直接 404 用 Fetch `redirected` 旗標（擋同 pathname query redirect） | `e5f1317` |
| chore(sync): ep-27 Whisper 草稿字幕側車上架（GHA 轉錄因 GH013 改走 PR） | 見本 commit |
| content(subtitles): ep-25 字幕複校（修「玩到忘記」「小綠人」兩處誤聽，139 句重跑 `--mark`） | 見本 commit |
| content(subtitles): ep-26 中元節字幕人工校對（噗噗豬／海龜老師暖暖／吉普車正名、刪 3 句重複，167 → 164 句 `--mark`） | 見本 commit |
| content(subtitles): ep-27 小紅豆上學字幕人工校對（小鹿被被／片頭 jingle／小紅豆正名、支持、笑得、讚、代名詞，拆「小紅豆／媽媽」，178 → 179 句 `--mark`） | 見本 commit |

### 本輪已完成（2026-08-23）

| ID | 說明 |
|----|------|
| feat(play-map): v2 純函式地基（縣市磚位表、分組策略、句子式結果列） | `c629c3a` |
| feat(play-map): v2 縣市磚牆入口（22 縣市三態＋誠實聲明） | `b014d17` |
| feat(play-map): v2 分組名單＋句子式結果列（含磚牆對比修正） | `662bd8e` |
| feat(play-map): v2 Leaflet 降為次要分頁（桌面首屏零 tile 請求） | `72b5002` |
| feat(play-map): v2 詳情面板事實 chip＋兩層出口 | `a3858df` |
| perf: 播放頁漸進快取（不預抓整集 MP3／全幕 JPG；CACHE_STORY 改 current±1 外 AVIF idle） | `0420445` |
| perf: Sentry client 改 `@sentry/browser`、拿掉 BrowserTracing（first-load JS 約 −49KB） | `1ab6fc7` |
| fix: Landing autoplay 與 SW 音檔 Range 206（只快取完整 200） | `866164a` |
| perf: StoryPlayer 全幕插圖 AVIF／WebP（品質 62／84） | `45bf010` |
| perf: 宇宙地圖 client 不再帶 Zod（`universe.schema.ts` 改測試邊界） | `8444a4e` |
| perf: Play Map 靜態殼＋`PlayMapClient` island（可分享 URL 改 client 解讀） | `2d4a26a` |
| perf: Play Map client 不再帶 Zod（schema 改測試邊界） | `4e19bf5` |
| perf: 故事列表可快取殼＋播放頁封面 AVIF／WebP | `987745b` |
| perf: Web Performance Audit v3 — StoryCard sizes、games picture hero、adventures webp preload、SW AVIF shell（維持 v6） | `986ac33` |
| polish(ui): Design Review — 返回鏈結／展開摘要／訂閱回饋／行動搜尋提交／focus 與觸控 | `0622dbd` |

### 本輪已完成（2026-08-22）

| ID | 說明 |
|----|------|
| polish(ui): Design Review — 對比／44px 觸控／標題層級／互動狀態與空狀態回饋 | 見本 commit |

### 本輪已完成（2026-08-20）

| ID | 說明 |
|----|------|
| fix(sync): notify-live 接受 report.gitHead 為 HEAD 近期祖先（GHA 先寫 report 再 commit 不再漏開待生圖 Issue） | `2e19cea` |
| test(sync): 淺 clone 不以工作區 `HEAD~1` 測 gitHead 祖先（Apple sync `npm test`） | `261ac00` |
| test(studio): 待生圖面板不綁 live catalog（sync 新 MVP 不再擋 GHA） | `96ab2c3` |
| chore(play-map): 內部 proto 路由（noindex、不進 sitemap） | `436e5db` |
| feat(play-map): Phase 2 量測面板與容器切換器 | `a7f7417` |
| feat(play-map): Phase 2 variant A 現役 city cluster | `5d85d90` |
| feat(play-map): Phase 2 variant B 縣市卡片 | `2076b9b` |
| feat(play-map): Phase 2 variant C2 位移 city marker | `c0810b1` |

### 本輪已完成（2026-08-19）

| ID | 說明 |
|----|------|
| test(play-map): 鎖定 playground／合輯 A0 baseline census | `28ae3c1` |
| docs/data(play-map): A1 付費 feeNote／官網、A1.1 卡司蒂菈蘆竹座標、A2 15 筆 tips 試點 | `637fef2` |
| docs/data(play-map): A3 第二輪 15 筆 tips 品質改寫 | `03cdd05` |
| docs/data(play-map): A4 最終輪 12 筆 tips；STOP editorial cleanup | `47d0598` |
| docs/data(play-map): B1 Phase 2 嘉義市新增嘉義公園 | `20e2e85` |
| feat(play-map): B1 Phase 3 上線嘉義市合輯 `chiayi-city` | `cd5544d` |
| fix(for-parents): play-map V3 返回名單清預覽、卡片明示二元旗標、拿掉地圖操作說明 | `390f2a5` |

### 本輪已完成（2026-08-18）

| ID | 說明 |
|----|------|
| feat(for-parents): play-map V3 名單優先、台灣鏡頭與類型針 | `a31b094` `392c01e` |

### 本輪已完成（2026-08-16）

| ID | 說明 |
|----|------|
| fix(for-parents): play-map 補場館 DOM 錨點與選中 marker z-index | `3cd2ffa` |
| polish(pages): 角色圖鑑／親子指南拿掉 SiteHeader hero，改緊湊頁首；家長工具上移、Threads 改細長 callout | `b790677` |
| refactor(for-parents): play-map 針旋轉建 `--pin-rot` SSOT，補 museum 基座、zoo 耳角、`aria-label` 分隔符 | `eb57176` |
| test(data): 修掉逼出「場內有…」尾句的 tips 契約（73 筆全中、47 筆依賴尾句），並擋佔位字串 | `6a7d39f` |
| feat(for-parents): play-map 休園標記（`status`）、17 筆家長筆記改寫、嘉義 9 筆（13 縣市 82 處） | `e4f7076` |
| fix(for-parents): 覆蓋不計休園場館，補桃園第 9 筆（祥儀機器人夢工廠）恢復 Wave 1 達標 | `b1bf63c` |
| docs(editorial): `tips` 品質標準取代字數門檻，記錄 CRITICAL-1 決議與 56 筆改寫 backlog | `981bb09` |
| feat(data): Wave 3 台南 7 筆＋高雄 6 筆入庫（15 縣市 95 處、室內 32 筆；台南 7/8、高雄 6/8 為 partial） | `c9b3f33` |
| fix(a11y): reduced-motion 保留選中態靜態位移；zoo 剪影角改 stroke ≥2 單位並加吻部 | 見本 commit |

### 本輪已完成（2026-08-15）

| ID | 說明 |
|----|------|
| polish(for-parents): play-map 篩選條件徽章、結果標頭與卡片「查看家長筆記」CTA | `3c10938` |
| content(subtitles): ep-25 字幕校對 + `--mark`（刪幻覺／重複、補漏句、專名） | `6d50696` |
| fix(ci): 恢復 `@testing-library/dom` 直接依賴（#82 GHA sync `npm ci` 缺 RTL peer） | 見本 commit |
| fix(config): play-map 定位解封（`Permissions-Policy` 改 `geolocation=(self)`；原 `()` 讓「離我最近」線上全失效） | 見本 commit |
| perf(for-parents): play-map 網址同步改 History API（每次篩選少一次 ~51KB RSC 往返，5 個 prop-sync effect 併為 1） | `bf8b841` |
| docs(agent): 補 slug 對照表 SSOT 缺口（新增 grok CLI 備援列＝`grok-4.6`）、備援觸發含認證失敗、契約測試改無條件斷言 | `fd65c16` |
| feat(for-parents): play-map 地圖針改色相＋剪影雙重編碼（七類型母題對齊卡片 plate，固定深墨過 WCAG 3:1） | `a724197` |

### 本輪已完成（2026-08-14）

| ID | 說明 |
|----|------|
| chore(debt): Wave B 代碼瘦身（knip SSOT、列名死碼、RTL 直接依賴、OG race） | 見本 commit |
| polish(for-parents): play-map 字階／卡片 plate／map-chip 遷移 | `8b13f20` |
| feat(for-parents): play-map 一列篩選與家長筆記 | `36204c6` |

### 本輪已完成（2026-08-13）

| ID | 說明 |
|----|------|
| polish(for-parents): play-map 具名導航、類型場景帶與選中針場館名 | `dedf98c` |
| fix(data): play-map 三筆場館錯置與 mapsQuery／placeId 契約 | `01ace1c` |
| chore(data): play-map 場館名人工複核 | `f277e89` |
| fix(data): play-map 清除地址「附近」 | `bfa10db` |
| fix(for-parents): play-map FitBounds 不再被 parent 重繪拉回鏡頭 | `0a150bd` |
| fix(for-parents): play-map 定位鏡頭框最近 8 筆、地圖分頁保持掛載 | `2b755c0` |
| fix(data): play-map name／mapsQuery 身分與導航分工（湖口、南寮） | `f80a0ff` |
| fix(for-parents): play-map FitBounds 納入 splitLayout、zoomend／moveend 清旗標 | `169a027` |
| chore(data): play-map city／地址用「台」、場館官名用「臺」（麗寶維持一針） | `2644dd8` |
| feat(for-parents): play-map 詳情 sheet 顯示 coverageNote | `bd338d9` |
| polish(for-parents): play-map coverageNote 對比、南寮欄位歸位與 compact CTA e2e | `d5c0734` |
| refactor(for-parents): 移除 FitBounds 不可達的 userMoved／programmatic 旗標 | `4fd54f8` |

### 本輪已完成（2026-08-12）

| ID | 說明 |
|----|------|
| polish(for-parents): play-map 桌面並排、類型色塊、縣市聚合、chip 分級與精簡 sheet | `bfc4e11` |

### 本輪已完成（2026-08-09）

| ID | 說明 |
|----|------|
| feat(for-parents): 親子遊樂地圖 `/for-parents/play-map`（Leaflet + 桃園示範資料） | `32aad0d` |
| polish(for-parents): play-map Google Maps dir 導航 URL（免 Key）＋只顯示位置備案 | `4e41587` |
| feat(for-parents): play-map Wave 0（行動「親子景點」、工具卡、UI 重設、schema／query） | `8847fbe` |
| feat(for-parents): play-map Wave 1 北北基桃覆蓋達標（coverage tier） | `3114164` |
| feat(for-parents): play-map Wave 2 竹苗中彰投雲覆蓋達標（coverage tier） | `9a85e44` |
| polish(nav): 親子景點進桌面 Top bar（路徑維持 `/for-parents/play-map`） | `056c2df` |
| polish(for-parents): play-map 簡潔工具頁（卡片｜地圖互斥＋chip 篩選） | `296fe0e` |
| polish(for-parents): play-map UX 精煉（compact／SSR／主題樂園／摘要） | `08ec732` |
| fix(data): play-map 收費旗標、死連結與 editorial 契約（含 RETIRED_DOMAINS 回歸防護） | `5b4a37e` |
| feat(for-parents): play-map 無障礙、網址狀態與 SEO 修復（nested-interactive／SSR 73 筆／ItemList） | `4b99f6c` |
| feat(for-parents): play-map 意圖優先改版（意圖 chips、縣市可選、sticky 篩選、決策標籤卡片、精簡 sheet） | `ad189d5` |
| refactor(for-parents): play-map 版面重構（1001 行拆 6 元件＋hook、意圖 3 顆、條件 facet、卡片分批 24／DOM 恆 73） | `2162dd6` |
| content(subtitles): ep-24 字幕校對 + `--mark`（重轉錄補尾段、刪幻覺／重複） | `0c4ccf6` |
| content(characters): ep-24 hero 定裝「小紅賽車年幼版」「小紅賽車的爸爸年輕版」（API 2 次） | `0c4ccf6` |
| feat(stories): ep-24 全幕 19 頁插圖 approve（分齡定裝、#15–17 重抽） | `79ca151` |
| fix(stories): ep-24 #12–13 爸改終點旁側（非賽道中央） | `2be9cb5` |
| polish(nav): 育兒專欄整併進 `/for-parents`（導覽家長入口只留一項）；顯示名改「親子指南」；頁內加 Threads「育兒小筆記」外連卡 | `e1bc42a` |

### 本輪已完成（2026-08-08）

| ID | 說明 |
|----|------|
| fix(content): ep-24 補角色圖鑑 alsoIn（小紅賽車、小紅賽車的爸爸） | `00fefee` |
| chore(games): 著色線稿管線硬化（character／scene 分流 prompt、構圖 edgeIou gate、審核清單；**未重產 PNG／未呼叫生圖 API**） | `67020ba` |
| polish(universe): 手機地圖溫和放大（PORTRAIT_MAX_ZOOM=1.15）＋IslandPickerStrip＋tile hit pad | `18ac8d6` |
| content(games): 著色 scene 四頁重產上線（9／3／6／16；API 4 次；character Wave 2 仍 Out） | `60c1e0d` |

> **著色下輪：** Wave 1 scene 四頁已重產並 `--approve`（`scene-ep-9-05`／`3-05`／`6-05`／`16-05`）。**Wave 2 character 四張仍 Out**，須另文字准許 API 後才重產。

### 本輪已完成（2026-07-30）

> 手機宇宙地圖：嚴格 contain + fit 扣 chrome（方案 E）。詳見 [CHANGELOG.md](./CHANGELOG.md) `[Unreleased]`。

| ID | 說明 |
|----|------|
| MAP-MOBILE-CONTAIN | `PORTRAIT_MAX_ZOOM` 1.5→1：直向不再為填高而橫切外側島 | `37e42eb` |
| MAP-MOBILE-CHROME | `fitAvailableViewport` 扣 MapControls 右／下 inset；`fitScaleFor`／`fitScaleForBox` 共用 | `37e42eb` |

### 本輪已完成（2026-07-30 · PLAY-IA）

> 接手 Claude 遊戲升級審修殘留（PR #52 已合入 main，不做 port）＋ PLAY-IA-6／7／8。詳見 [CHANGELOG.md](./CHANGELOG.md) `[Unreleased]`。

| ID | 說明 |
|----|------|
| chore: 確認 `claude/theme-park-game-assessment-ivvwoo` 四筆審修已 cherry-pick 進 main（PR #52）；遠端殘留 ref 已不存在／已 prune | `4224442` |
| PLAY-IA-6 | 方塊／大冒險暫停層補「回遊樂園」 | `4224442` |
| PLAY-IA-7 | sticky 抬頭與 GameHost 工具列合成單列（portal + chrome slot） | `4224442` |
| PLAY-IA-8 | 沉浸遊戲頁抬頭掛 ThemeToggle iconOnly | `4224442` |

### 本輪已完成（2026-07-29）

> 宇宙地圖召喚式探索抽屜＋鎖島減法（移除 `LockedIslandBubble` legacy）。詳見 [CHANGELOG.md](./CHANGELOG.md) `[Unreleased]`。

| ID | 說明 |
|----|------|
| feat(universe): 召喚把手「來這裡逛逛」＋非模態探索抽屜（`?sheet=1`） | `cc299b4` |
| feat(universe): 島星章滿星 chip 進場里程碑 | `cc299b4` |
| chore(universe): 刪除 `LockedIslandBubble` 及契約測（生產零引用） | `cc299b4` |
| docs: DESIGN 元件規格補探索抽屜／召喚把手 | `cc299b4` |
| fix(universe): 召喚抽屜 scrim／焦點／h1／glyph／次層捲動（Opus 必修） | 見本 commit |

### 本輪已完成（2026-07-27）

> 正式站 `/adventures` 實測五點回饋（點島未置中／島上文字擺放／夜間縮放鍵融背景／
> 白色對話框看不清／探險小抄無意義）。詳見下方
> [宇宙地圖回饋修正](#宇宙地圖回饋修正2026-07-27)。

| ID | Commit |
|----|--------|
| fix(universe): 進島焦點改島圖視覺中心（`islandFocus`）＋`fitBox` 夾縮放；再點同島回世界層 | `01b4b07` |
| polish(universe): 探索點標籤／詳情視窗重排字階；標籤反縮放（命中區固定 48px）＋下半島翻上 | `01b4b07` |
| fix(universe): 地圖 chrome `--map-chip*` token（日夜不反轉）——修夜間縮放鍵融背景、鎖島泡泡白字壓白底 | `01b4b07` |
| refactor(universe): 刪除探險小抄面板，`aria-describedby` 改 sr-only 操作說明 | `01b4b07` |
| chore(quality): 清掉 19 個既有 lint warning，`npm run lint` 回到 0（未動 eslint 設定） | `01b4b07` |
| fix(a11y): `RelatedStories` 單集色改底線裝飾＋`--accent-ink`（夜間 2.2:1 → AA）；`GameHost` canvas 補 `role=img`／`aria-label` | `01b4b07` |
| test(universe): 島名木牌 e2e 改測真不變式（垂直完整／不重疊／層深）＋ `LABEL_SCREEN_PAD` 修手機木牌裁切 | `01b4b07` |
| test(visual): 重產 `adventures-*` 四張基準（刪小抄＋奶油鈕＋新構圖） | `01b4b07` |

### 本輪已完成（2026-07-26）

| ID | Commit |
|----|--------|
| feat(games): Hub 主打卡＋GameEndStation 下一站動線 | `5cb3fc6` |
| feat(car-adventure): clay material catalog + sprite polish | `3707cf8` |
| feat(candy-kart): clay material catalog + curve ground stick | `f1652e8` |
| feat(snowboard): rebuild visual presentation（材質／QA 景別） | `b8e8238` |
| feat(snowboard): clay material catalog + visual QA contract（軌道 A） | `5a623ef` |
| feat(snowboard): Bonbon character textures + face detail | `38453aa` |
| feat(gamekit): migrate candy-match to GameAdapter（PR #66） | `ceb92f4` |
| feat(gamekit): migrate car-adventure to GameAdapter（fixedUpdate + render） | `e0d9766` |
| feat(gamekit): migrate block-drop to GameAdapter | `98a6944` |
| feat(gamekit): migrate candy-kart to GameAdapter（iframe） | `6ee3c69` |

### GameKit Adapter 遷移

> 契約：[`docs/GAMEKIT-ADAPTER.md`](./docs/GAMEKIT-ADAPTER.md)。紅線：不改 localStorage／`reportGameSession` payload／GameKitGameId；Candy Kart postMessage dual-accept。

| Phase | 遊戲 | 狀態 |
|-------|------|------|
| 1 | candy-match | ✅ `ceb92f4` |
| 2 | car-adventure | ✅ `e0d9766` |
| 3 | block-drop | ✅ `98a6944` |
| 4 | candy-kart（iframe bridge） | ✅ `6ee3c69` |

### GameKit 手感票

> 票模板：遊戲／裝置／步驟／預期／實際／嚴重度 C\|H\|M\|L／重現。只修 C/H；M/L 僅記票。PR-B／PR-C 另授權。

| ID | 嚴重度 | 狀態 | 說明 |
|----|--------|------|------|
| GK-TOUCH-A | — | ✅ `38c9b6a` | **PR-A**：TouchControls capture、CandyMatch capture＋cell≥48、BlockDrop capture cleanup、契約測／docs |
| GK-GODOT-FOCUS | C | 📋 下一輪 PR-C | candy-kart 補 focus-out 暫停；兩款 Godot 暫停／失焦時清 `touch_*` 旗（防黏鍵）。需 source＋re-export 同 PR |
| GK-PLAYTEST | — | 📋 模板 | 有票才開 PR-B（car assist）／其餘 C/H |

### 本輪已完成（2026-07-25）

| ID | Commit |
|----|--------|
| refactor(universe): M0 `data/universe.ts` 單一資料來源 + zod | `02f2a51` |
| feat(universe): M1 `/adventures/[zone]` + targetFor 相機 | `e00483f` |
| feat(universe): M2 熱點座標層 + @modal + prefetch | `e915355` |
| feat(universe): M3 五島填滿 hotspots（恐龍島優先） | `5c6784a` |
| polish(universe): 主島小紅走 car-park 步道（單車）；map 層關 bob／bank；海面不復辟 | `0f44f7c` |
| fix(universe): P1 島路由接上 sitemap／llms-full／geo contract | `03e3e7c` |
| fix(universe): P2+P3 useMapCamera isMeasured + skipEntryAnimation | `97ba2a2` |
| fix(universe): P4+P5 cache() 與島頁 sr-only 專屬化 | `4235fc1` |
| fix(universe): A 修正 reset 目標為島群中心 | `86f043d` |
| fix(universe): B flyTo durationMs 參數化，雙擊縮放 250ms | `6665989` |
| fix(universe): C sheetReady 閘門，選單等待鏡頭飛抵 | `ae76480` |
| feat(universe): 減法點島改飛鏡頭＋探索點，不再自動開選單 | `87c7359` |
| refactor(universe): 飛行時長改 van Wijk 距離推導；world preset 型別化 | `2158f2a` |

### 本輪已完成（2026-07-24）

| ID | Commit |
|----|--------|
| fix(sync): git add 白名單補 `data/audio-lengths.json`（prebuild 產物，防 #61） | `8e20029` |
| test(sync): prebuild↔whitelist 閉環契約＋禁 Production build `INDEXNOW_KEY`（方案 B） | `48ce0cf` |

### 本輪已完成（2026-07-23）

| ID | Commit |
|----|--------|
| polish(universe): 鎖島 `childHint` 短句＋「去聽車車故事」主 CTA；ZoneSheet 關閉鈕 48px | `f915325` |
| polish(universe): session 首訪「點一座島看看」＋ StrictMode 門閂；MapGuide「鍵盤也可探索」（`pointer:fine`） | `f915325` |
| test(universe): e2e／smoke 對齊兒童極簡（tap hint／鎖島 CTA／關閉鈕契約） | `f915325` |

### 本輪已完成（2026-07-22）

| ID | Commit |
|----|--------|
| polish(story): 單集 Hero 介紹卡精緻化（intro↔cover 間距／較窄寬度；夜態 glass＋去 warm glow；ZoneBadge 夜態降噪） | `8a89f1c` |
| polish(story): 訂閱 CTA＋家長安心／隱私整合進頁尾（中段拿掉；ConnectHub campaign UTM；meta 加隱私說明） | `8a89f1c` |
| polish(story): 單集頁精簡 A——共讀／活動／指引遷 /for-parents#co-listen；FAQ 收合；角色一行；接著聽併 RelatedStories | `8a89f1c` |
| polish(nav/story): 角色圖鑑掛頂欄；單集頁刪常見問題 UI（保留 FAQPage JSON-LD）；修 ZoneBadge／tags 重疊 | `ea10a3a` |
| polish(footer): 家長安心訊號併入頁尾隱私列（拿掉獨立 ParentTrustStrip 卡） | `ea10a3a` |
| fix(content): ep-18/19/21 補角色 alsoIn；ep-10 補 tags（單集頁版面對齊） | `ea10a3a` |
| polish(landing): stories hero 拿掉「3–7 歲親子 Podcast · 每集約 5–10 分鐘」副標 | `18fd027` |
| polish(nav): 家長指南下拉改直連；關於／聯絡移頁尾；移除 framer-motion 死依賴 | `d99ebe2` |
| test(landing): LandingSegment 副標移除後對齊斷言（不期望 5–10 分鐘） | `d99ebe2` |
| [LEGAL-1](#法務隱私強化2026-07-22) security: 全站瀏覽器安全標頭（nosniff／Referrer-Policy／Permissions-Policy／X-Frame-Options／CSP frame-ancestors；HSTS 限 prod）＋ `next.config.test.ts` 契約 | `fdbe8c9` |
| [LEGAL-2](#法務隱私強化2026-07-22) security: 同意留痕（`lib/legal-policy.ts`＋`consent_version`／`consented_at`；migration 005 `IF NOT EXISTS`、舊資料不回填） | `fdbe8c9` |
| [LEGAL-3](#法務隱私強化2026-07-22) security: 資料最小化，訂閱／許願不再收集儲存 `user-agent` | `fdbe8c9` |
| [LEGAL-4](#法務隱私強化2026-07-22) docs: `/legal` 擴充（侵權通知／投稿／第三方處理者／兒少與家長／安全變更）＋ DISCLAIMER／llms.txt／表單同意句同步 | `fdbe8c9` |

### 本輪已完成（2026-07-20）

| ID | Commit |
|----|--------|
| chore(debt): P0–P2 VIS-DEBT／lint／TODOS hash 慣例＋block-fable 誤擋修復 | `0ddcc26` |
| chore(agents): Fable 5 禁令＋`block-fable` hook 硬擋 | `5bf10b8` |
| feat(landing): 尾頁 meta 安靜化＋頂欄 footer 防透字（`data-nav-solid`） | `6511d08` |
| [VIS-W0](#視覺升級2026-07-20agent-plan-三審) fix(a11y): StoryCard／LatestHero 對比＋reduced-motion＋觸控高度 | `fd401a7` |
| chore(agents): active 路由移除 Fable 5，Claude Code Leader 一律 Opus 4.8（含契約測試負向斷言） | `e9225da` |
| [VIS-W1](#視覺升級2026-07-20agent-plan-三審) fix(a11y): `--accent-ink` 修 accent 文字對比 + 字階 token 收斂（a11y e2e 7/9 → 9/9） | `5e46965` |
| [VIS-W2](#視覺升級2026-07-20agent-plan-三審) feat(ux): 故事卡「已聽完」星章（語彙對齊地圖）＋著色本進行動導覽探索組 | `75133f1` |
| [VIS-W3](#視覺升級2026-07-20agent-plan-三審) feat(design): 陰影高度階梯 elev-1/2/3、精選卡浮於目錄、修死碼 hover、CTA gloss | `2f646b8` |
| [VIS-W4](#視覺升級2026-07-20agent-plan-三審) fix(type): 全站關閉字重合成、中文標題去假粗（Baloo 補真 800） | `38392ab` |

### 本輪已完成（2026-07-19）

| ID | Commit |
|----|--------|
| feat(design): 夜間暖夜靛 token＋行動選單質感（emoji 降飽和、搜尋浮層、頂欄銜接） | `8a14f8d` |
| feat(nav): 夜間漢堡開啟時頂欄微暗銜接面板（data-menu-open） | `96c90ae` |
| feat(universe): 縮放 rAF 批次＋島 memo 隔離（CSS --map-scale） | `a34f5b7` |
| feat(universe): ZoneSheet 兒童首屏極簡＋T3b 鏡頭視覺外置（縮放順暢） | `b2ba0a3` |

### 本輪已完成（2026-07-18）

| ID | Commit |
|----|--------|
| docs(agent): Leader→Grok High Fast；對抗審／L1／L2→Composer；Cursor＋Claude Code 命令與契約測試對齊 | `0e261fd` |

### 本輪已完成（2026-07-17）

| ID | Commit |
|----|--------|
| feat(design): Apple 視覺原則升級—克制 chrome 與柔層次（DESIGN.md v0.2；Landing／stories／單集／內容頁） | `306b989` `7fd7d27` |
| fix(agent): 專案層禁用 AskQuestion／AUQ（hook + alwaysApply 規則，防阻塞卡住） | `ceeddc0` |

### 本輪執行隊列（2026-07-17）

| ID | 範圍 | 狀態 |
|----|------|------|
| ASSET-P2 | 音檔 URL 從 repo 路徑抽象成可切換的外部音檔 origin；保留本機 fallback | ✅ `25be373` |
| TRUST-P2 | 新集通知 double opt-in（不等同會員登入驗證） | ✅ `25be373` |
| Growth-Measure-2 | 播放開始／遊戲進入／遊戲完成事件，維持無 PII | ✅ `25be373` |
| INFRA-P2 | 移除 production 對 React canary ViewTransition 的依賴，回到 stable React | ✅ `25be373` |
| CONTENT-P2 | 音檔路徑、RSS、JSON-LD、Landing 與同步／驗證流程使用同一資產契約 | ✅ `25be373` |

### 本輪已完成（2026-07-16）

| ID | Commit |
|----|--------|
| refactor(cleanup): Wave A 代碼瘦身（刪 `GameThumbArt`／`runtime/style`／`tileset-draw`；收斂 games／car-adventure／og 內部 export；修 GAMEKIT-ARCHITECTURE） | `c440d62` |
| fix+refactor(games): 車車大冒險入口 CTA 移出 canvas 裁切＋模組拆分＋封面刷新 | `ccf0fde` |

### 後續（代碼瘦身）

- **Wave B（opt-in）** ✅ 見本 commit：knip 單一來源（`knip.json`；`package.json#knip` 已刪）；刪 `PlayMapLoader`／`chip-scroll`／退役 kart／snowboard iframe CSS；拿掉 `@testing-library/dom` 直接依賴；OG 去掉 test-only `race`。**未**抽 BackLink、**未**拆大檔、**未**動「找一找／溫柔探索」。`TILE_*`／宇宙常數不動。
- **Wave C（另 `/agent-plan`）**：BackLink／遊戲 CTA 抽共用／大檔拆分 — **維持不做**（STRENGTHENING-PRIORITY 明確不做；2026-08-14 委員會否決掛在 Wave B）。開工前仍須先決策「找一找」vs「溫柔探索」文案。

### 本輪已完成（2026-07-15）

| ID | Commit |
|----|--------|
| feat(games): 繪本著色 hero cover 黏土世代對齊（generate:coloring-cover＋卡片層） | `a8451d0` |
| feat(games): 繪本著色封面開場＋線稿閉合重產（Track A/B） | `f1eb44d` |
| fix+feat(games): 著色本塗色不可見修正（multiply 合成）＋引擎硬化（筆觸效能／dirty-rect undo／IndexedDB 草稿）＋手機 UX（筆刷三檔／雙指縮放／游標圈／原圖換角） | `081679f` |
| feat(games): 線上繪本著色 MVP（`/games/coloring-book`，與 STEM-P3 PDF 分開） | `036cb4e` |
| test(sync): catalog sidecar 紅線契約（upsert 呼叫＋git add＋完備測試對齊，#46） | `125664b` |
| fix(sync): catalog sidecar 自動補齊，解除 ep-19+ 被 npm test 擋 push（#46） | `5f9371c` |

### 本輪已完成（2026-07-14）

| ID | Commit |
|----|--------|
| fix(deploy): feed.xml 禁 runtime public fs；enclosure → prebuild audio-lengths；紅線 `verify:no-public-fs` | `dccaf0a` |

### 本輪已完成（2026-07-12）

| ID | Commit |
|----|--------|
| Deploy OG 字型 build ETIMEDOUT | `cbef737` |
| 行動版導覽抽屜 + `/stories?q=` 搜尋 | `d28b392` |
| 頂欄 IA（無「更多」；主列含宇宙地圖／育兒專欄；家長指南下拉；斷點 980px；docs T4） | `6922d2e` |
| Agent 工程模型路由 Luna MAX fast | `847a64a` |
| Agent 框架改進（Grok high、契約測試） | `f31cbfe` |

### 本輪已完成（2026-07-11）

| ID | Commit |
|----|--------|
| UX-P0-2／UX-P0-3 | `964f418` |
| MAP-UX-P1a/b/c、P2a、MAP-ROAM-doc | `80457c4` |
| Growth-P1a／P1b | `eafe30a` |
| Growth-Measure-1a 模板、1b UTM | `6ca8263`、`797de82` |
| LIST-2 email 訂閱 | `6ca8263` |

### 待決策隊列（不進 Top 5）

- ~~**UX-P0-1** 家長閘門範圍（dashboard only vs 含 GameKit）~~ → **已採僅 dashboard**（`4c0ea22`；不含 GameKit／`kidsMode`）
- **UX-P0-4** challenge 遊戲提示：~~僅文案 vs 隱藏入口~~ → **已採僅文案**（challenge 卡顯示家長陪同提示，不隱藏入口）

### 封存索引

- GEO／地圖完成大段 → [docs/archive/TODOS-completed-2026-07-11.md](./docs/archive/TODOS-completed-2026-07-11.md)
- 2026-07-04 前完成項 → [docs/archive/TODOS-completed-2026-07-04.md](./docs/archive/TODOS-completed-2026-07-04.md)

---

## 視覺升級（2026-07-20，`/agent-plan` 三審）

Plan 經 Codex 工程審 + Grok 對抗審 + Opus 設計審**三審退回修訂**：原 Draft 有三成事實錯誤（封面 `contain` 實為 no-op、stagger／`story.color` 系統／`reflection-prompts`／車種 icon 皆已存在），已刪除。倖存範圍如下。

### VIS-W0　`a11y · S · 無`　✅ `fd401a7`

三項既有違規（非新功能）：`story.color` 不再當前景字色（12 色票 11 個不過 AA，最差 1.93:1 → 修後 10.8–11.8:1）；`prefers-reduced-motion` 補 `:active`／`transition`；`.cta` 37px → `min-height: 48px`。

### VIS-W1　`design · M · VIS-W0`　✅ `5e46965`

字階對齊 spec（`DESIGN.md:125` 寫 1.8–2.3rem，實作僅 1.2–1.3rem）。新增 `--fs-h1/-h2/-body/-meta`，**僅** `LatestHero`／`StoryCard`／`StoriesIndexHeader` 三處換用，不做全站機械替換。LatestHero 提權重但**維持 1:1 封面、不裁切、不壓字**（封面即故事第一頁，無安全區，裁 16:9 必切主體）。

**併入本 Wave（原 CRITICAL-1，決策 B）：** `--landing-heading: #2a9d8f` → `--warm-accent` → `--accent` 對白底僅 **3.32:1**，卻被當**文字色**用於 `for-parents/page.module.css:28,91`、`dashboard:21,46`、`subscribe:37`、`characters:20`、`story/[slug]:195,248`、`FilterSelect:112` 等 10+ 處 —— 與 VIS-W0 同根源的 token 層版本。修法：新增 `--accent-ink`（同色相壓暗至 ≥4.5:1，如 `#1f7268` ≈ 4.9:1）供文字用，`--accent` 只留給邊框／底色／裝飾。這是 `e2e/a11y.spec.ts` 兩個既有 failure（故事詳情頁、宇宙地圖 sheet）的成因，修完應轉綠。

### VIS-W2　`ux · M · VIS-W1`　✅ `75133f1`

兒童無字導航（Opus 設計審提出，對 3–7 歲主受眾 CP 值最高，原 Draft 完全遺漏）。

原定三項，實作前勘查發現 **2.1「`StoryFilter` 掛車種／主題圖示」已經存在**（`VehicleSelect.tsx:31`、`TopicSelect.tsx:22` 早已使用 `VehicleClayIcon`／`TopicIcon`），故只做兩項：

- **已聽完星章**：沿用宇宙地圖既有語彙（`ZoneSheet` 的 `⭐` + `aria-label="已聽完"`），貼封面右上角。只做「聽完」不做「聽到一半」——`continue` 是全站單一欄位，標記至多出現一張且會因改聽別集無預警消失。新增 `useCompletedStories` 集中訂閱（原本每卡各自 parse localStorage，20 張卡 = 20 次）。
- **著色本進行動抽屜「探索」組**：桌面膠囊主列維持四項。順帶修 active 判定為最長匹配獨佔（`/games/coloring-book` 原會讓「遊樂園」同時高亮、輸出兩個 `aria-current="page"`）。

> 遺留設計機會（Opus L2）：對兒童端最有效的是**封面上的大獎勵貼紙**而非小星章；目前星章的實際使用者偏向家長（決定今晚聽哪集）。可另案評估。

### VIS-W3　`design · S · VIS-W1`　✅ `2f646b8`

`--shadow-card` 拆 `--elev-1/2/3`（light+night，`--shadow-card` 反向 alias `--elev-1`，既有 9 處消費零回歸）。實作時勘查發現：

- **`--gloss` 已用於 9 處**（PlayButton/games/SiteFooter…），且兩個 landing CTA 原本**缺** gloss。故「加 gloss」實為補上離群者，非新增裝飾——加於兩個實心黏土鈕（`.playCta`/`.cta`），玻璃 `subscribeCta` 不加。
- **精選卡層級原本被拉平**：`LatestHero` 與下方 compact 列表卡同為 elev-1。升精選卡至 elev-2 建立層級。
- **兩張卡 hover 陰影是死碼**：inline `boxShadow` 覆蓋 `:hover` 規則使其永不生效（Opus 誤判只有 LatestHero，實測 StoryCard 亦然）。改 CSS custom-prop 帶色環、陰影回 stylesheet，形成階梯：列表 elev-1→hover elev-2、精選 elev-2→hover elev-3。
- **刻意不重指派** MapControls（黏土觸感堆疊陰影）、dropdown/menu（暖色調手調陰影）為中性 elev——Grok 當初「命名儀式」警告在此 codebase 成立，硬拆會抹平既有刻意設計。

> 未做（Plan 原列）：hover `scale(1.02)` 確認不做（與 `press-squash` 打架）。**iOS Safari 實機 sticky 捲動**驗證未執行——本輪未動 `.site-backdrop`／sticky 頂欄，無該風險面；留待實際觸及時再驗。

### VIS-W4　`design · S · 無`　✅ `38392ab`（方向 A，免費）

中文標題字型 A/B 實測結論：**真正的缺陷不是「huninn 不夠好」，是「假粗 huninn」**。huninn 單一字重被全站約 90 處 `font-weight:800` 合成假粗，密集字（鬱/龍/邊）內部糊團——傷初學識字兒童辨識（印證 Opus 三審警告）。

方向 A（免費、無新資產）已實作：全域 `font-synthesis-weight: none` + Baloo 補載 800。中文落回 master、去糊團；拉丁拿真 800。

> 未走的方向（若日後想要更重的標題份量）：**B** Noto Sans TC 900（`app/fonts/noto-sans-tc-og.ttf` 已在 repo，需子集化，換掉粉圓童趣）；**C** 付費圓體黑（同時要粗＋圓潤童趣，須確認 web license 可子集化自架）。A/B 比對圖與分析見本 session 對話。

### 明確不做

Draft 的 LatestHero full-bleed 16:9（需 20 集 ×2 版新資產，非計畫寫的 $0.2）、卡片塞 `reflection-prompts`（違反 `DESIGN.md:147`，且已用於 `StoryEndScreen`）、新增 stagger（已存在）、全域紙紋 noise（iOS 合成風險 + 污染宇宙地圖）、重生 filter icon（已存在）、獎項 badge（無素材來源）。

### VIS-DEBT-2　視覺測試跑在活資料上（mask 兩難的上游）　`eng · L · VIS-DEBT-1`　✅ 見本 commit

> **2026-10-26 結案：** `npm run test:visual:trusted` 改帶 `VISUAL_FIXTURE=1`。`next.config.ts` 在 build 時把 `VISUAL_FIXTURE_BUILD` 寫死進 server 與 client（client 元件也呼叫 `getStories()`／`listPlaygrounds()`），產物放 `.next-visual`、Playwright 走 3200 埠；`data/content.ts` 的 `storyList` 與 `data/playgrounds.ts` 的 `ACTIVE_PLAYGROUNDS` 依旗標挑固定子集（故事 ep-1／3／5／6／18／22，景點 12 個跨北中南、七類都有）。`data/stories.ts` 沒動。防呆：CI／Vercel 開旗標 build 失敗；直接設 `VISUAL_FIXTURE_BUILD` 也拒絕；凍結資料模組在 CI／Vercel 載入就丟錯；截圖前斷言 `<html data-visual-fixture="1">`（伺服器讀到一般 `.next` 就停）。prebuild 的 tsx 讀不到這個旗標，照樣產全集。拿掉 stories 的 NEW·EP／EP 標與「N 則故事」mask，stories、about 回整頁截圖；play-map／place 仍拍 viewport（頁太高稀釋容差的理由與資料無關）。順手修掉舊漏洞：`content-visibility: auto` 讓整頁截圖的頁尾一直是空白（ep-3 單集頁最明顯），截圖前強制 visible。合集完整性檢查在 fixture build 跳過（12 個景點湊不滿每集 5 個）。Codex 工程審＋cursor 對抗審 Request changes 已修（直接設 BUILD 旗標、執行期驗證伺服器）；Opus 設計審見下。

只要資料會長，mask 就只能在「盲掉內容」與「每月紅一次」之間二選一，兩邊都輸。
正解是**釘住資料**：加一個 `VISUAL_FIXTURE=1`（與 `VISUAL_BASELINE_TRUSTED` 同層的本機 env），
讓 `data/stories.ts`、`data/playgrounds.ts` 在該旗標下回傳**凍結子集**（例如前 6 集、前 12 個景點）。

好處：所有 mask 可以歸零 → 拿回 CTA `--gloss`、`.marker`、結果數、coverage footnote 的完整覆蓋；
`fullPage: true` 重新可用且圖不會失控長高；characters 的 62 顆 chip 也自動解決。
每月出新集不再動 baseline，重產只發生在**真的改了樣式**時——那正是你要它紅的時機。

⚠️ `data/stories.ts` 在 AGENT-DOMAIN Protected paths 內，改動必跑 `verify:episodes`，且只能 Leader／Opus 處理。

### VIS-GAP-1　兒童主路徑至今無視覺 baseline　`eng · M · 無`　部分完成

> **2026-10-26：** 補上 `StoryPlayer` 四張（390／1280 × 日／夜），停在 ep-3 第 21 秒（暫停、第 2 張插圖、字幕開），讀到 metadata 就 seek，不靠播放時機。另補播放完成兩張（390／1280，從最後 0.2 秒靜音播到結束）。著色本 `coloring-visual.spec.ts` 已有多尺寸日夜快照。單集頁 `story-ep-3` 原本就有。見本 commit。
> Opus 設計審（2026-10-26，Approve with changes）另列的後續（本輪不做）：
> - **播放器控制列被裁**（MAJOR，既有）：390 寬最外側「重複」「停止」圓鈕外緣壓在面板框線上，面板底部在畫面底上方約 9px 斷掉、沒有框線圓角；1280 也一樣（y≈708）。新基準會把現況鎖住，修時一起重錄。`ui · S · 無`
> - 播放器 DESIGN 第 1 態寫「dots 不可點」，但畫面上看不到 dots：查清楚改 DESIGN 或補回。`design · S · 無`
> - `StoryProgressBadge`（已聽完星章）不在任何基準裡：視覺測試預先寫一筆收聽進度，讓一張卡帶章。`eng · S · 無`
> - 全部故事精選卡「NEW · EP」標籤與標題之間空約 140px，標籤像飄著；頁尾法務列最後一個分隔點間距不一。`design · S · 無`

`/story/[slug]` 單集頁與 `StoryPlayer`（DESIGN.md §播放器狀態 四態）、`/games/coloring-book`
到現在都沒有任何視覺 baseline。這是既存債，但 2026-08-24 那輪花預算加的兩頁
（`play-map`、`place`）都是**家長向**——優先序倒置，該補回兒童動線。

### VIS-DEBT-1　視覺 baseline 全面失效　`eng · M · 無`　✅ 已結案（見本 commit）

`npm run test:visual` 的 baseline 已與當前渲染環境脫節（乾淨 HEAD 上抽樣多頁全 fail）。**預設 skip**（`e2e/visual.spec.ts` 需 `VISUAL_BASELINE_TRUSTED=1` 才跑）；`npm run test:visual:trusted` 為 opt-in 重跑。刻意未盲 `--update-snapshots`。

重產／trusted 跑前須對齊 baseline 原始環境：**OS、字型版本、Chromium build**（見上方抽樣說明）。trusted 通過前勿當 CI／agent 硬閘。

**2026-07-27 修正診斷：** 「與渲染環境脫節」至少不是全貌——`home-390`（light／night）與 `home-1280-light` 在本機 trusted 跑**逐像素相符**，字型／OS 若不同不可能全等。逐頁落差（全部故事 21%、遊樂園 44%、宇宙地圖 25%、家長指南 19%、角色圖鑑 23%、關於 9%、訂閱 7%）主要是 **07-12～07-17 產基準後的 UI 演進未重新基準**。`adventures-*` 四張已重產（見[宇宙地圖回饋修正](#宇宙地圖回饋修正2026-07-27)）；其餘 8 頁待逐頁審圖重產，之後即可評估解除預設 skip。注意 `e2e/visual.spec.ts` 是 `mode: "serial"`，首個 fail 會 skip 其餘，逐頁診斷要用 `-g`。

### VIS-DEBT-2　smoke 測試比設計決策舊　`eng · S · 無`　✅ `0ddcc26`

`e2e/smoke.spec.ts` 已對齊 [DESIGN.md](./DESIGN.md) §Landing Hub：桌面膠囊與行動抽屜皆無「主題分類」（`/topic` 仍可直達）；390 開漢堡可見角色圖鑑／繪本著色。Landing 桌面 chrome 與導覽同斷點 ≥980px。

---

## 法務／隱私強化（2026-07-22）

> 對外政策以 [`/legal`](./app/legal/page.tsx)、[DISCLAIMER.md](./DISCLAIMER.md)、[public/llms.txt](./public/llms.txt) 三者同步維護；政策版本統一由 [`lib/legal-policy.ts`](./lib/legal-policy.ts) 的 `LEGAL_POLICY_VERSION` 提供。啟用資料庫時，同意留痕欄位須先跑 migration。

### LEGAL-1　瀏覽器安全標頭　`security · S · 無`　✅ `fdbe8c9`

`next.config.ts` `headers()` 為全站加 `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`Permissions-Policy`（關 camera／microphone／geolocation／payment）、`X-Frame-Options: SAMEORIGIN`、CSP `frame-ancestors 'self'`；`Strict-Transport-Security` 僅 `VERCEL_ENV=production` 附掛。`next.config.test.ts` 鎖定基線標頭。

### LEGAL-2　同意留痕（consent audit）　`security · S · DB（選配）`　✅ `fdbe8c9`

`lib/legal-policy.ts` 提供政策版本；`/api/subscribe`、`/api/zone-wish` 送出時寫入 `consent_version` + `consented_at`（伺服器時間）。migration `scripts/migrations/005_legal_consent_audit.sql` 以 `ADD COLUMN IF NOT EXISTS` 加欄，舊資料 `NULL`（不回填、不推定同意版本）；只在啟用 `DATABASE_URL` 時需執行。

### LEGAL-3　資料最小化（移除 user-agent）　`security · S · 無`　✅ `fdbe8c9`

訂閱與許願不再收集或寫入瀏覽器 `user-agent`（`lib/subscribe-db.ts`／`lib/zone-wish-db.ts` 及對應路由測試同步）；IP／user-agent 僅暫時用於防濫用速率限制，不入內容資料庫。

### LEGAL-4　/legal 擴充與文件同步　`docs · S · 無`　✅ `fdbe8c9`

`/legal` 加章節錨點導覽＋政策版本標示，新增侵權通知（`/legal#takedown`）、投稿內容、第三方處理者、兒少與家長、安全與政策變更等章節；`DISCLAIMER.md`、`llms.txt`、訂閱／許願表單同意句同步（含「勿填孩子個資」）。

---

## GEO（已完成 → 已封存）

**Wave 1：** ✅ `e6e45a0` — 聚合頁 GEO 長導言改 `sr-only`（`GeoSrOnlyLede`／`StoriesIndexHeader`）；契約測試 `lib/geo-visibility-contract.test.tsx`；單集本集介紹仍可見（Wave 2 另議）。詳見 `docs/GEO-CONTENT-CONTRACT.md`。

> 全文見 [docs/archive/TODOS-completed-2026-07-11.md](./docs/archive/TODOS-completed-2026-07-11.md#geo-實作計畫--第二階段)。上線後人工檢查：[docs/geo-checklist.md](./docs/geo-checklist.md)。

---

## 名單收集 × 內容再利用（2026-07-03 品牌盤點）

> **Gate：** 本段經人工確認後才開始改 code。每個 Task 完成後單獨 commit，訊息格式 `brand: task-N <描述>`，hash 回填本段。
> **背景：** 品牌盤點結論——最大缺口是「自有名單」（聽眾全在第三方平台）與「內容只用一次」。完整計劃見 plan 檔（podcaster-humble-yeti）。
> **與既有條目關係：** LIST-2 取代「延後」表的「Email 電子報」條目（僅收名單、不寄信，ESP 之後再議）；REUSE-2 與 P2「家長共讀指引（`parentGuide`）」為**同一任務**（勿另建 `parentNote`）；逐字稿可索引已完成（`029b7e6`），REUSE-2 不重做。
> **紅線：** 不動宇宙地圖與 landing 動畫系統、不改既有 URL、不升降依賴版本。

| Task | 狀態 | 主要產出 | 預計影響檔案 | 驗證 | Commit hash |
|------|------|----------|--------------|------|-------------|
| LIST-1 LINE OA CTA | BLOCKED：等 LINE OA | env-gated LINE 加好友 CTA（`NEXT_PUBLIC_LINE_OA_URL` 未設即隱藏，沿用 `visibleSocials()` 空字串隱藏模式）；掛頁尾／單集頁 `SubscriptionCTA` 旁／landing／`/subscribe` | Modify: `lib/social.ts`（`SocialIcon` 加 `"line"`）、`lib/connect-icons.tsx`、`components/SiteFooter.tsx`、`app/story/[slug]/page.tsx`; Create: `components/LineCTA.tsx` | 設/不設 env 切換顯隱；`npm test` + `npm run build` | — |
| LIST-2 新集通知 email 訂閱 | ✅ `25be373` | 保留 zod + rate limit + Neon + 防枚舉；新增 pending／confirmed 狀態、短效 token hash、確認頁與寄信 provider 契約；**不等同會員帳號登入** | Modify: `003/004_subscribers.sql`、`lib/subscribe-db.ts`、`app/api/subscribe/route.ts`; Create: `app/api/subscribe/confirm/route.ts`、`app/subscribe/confirmed/page.tsx`、`lib/subscribe-email.ts` | DB／provider 未設定時明確降級；token 一次性、過期失效；確認前不進可寄送名單；`npm test` + `npm run build` | `25be373` |
| LIST-2 後續 文案誠實化 + e2e | ✅ `289fbc4` | 對齊「只收名單、不寄新集上線信」；確認信僅驗證信箱；SubscribeForm Playwright；ESP 另案 | `lib/subscribe-copy.ts`、`SubscribeForm`、`/subscribe`、`/legal`、`DISCLAIMER.md`、`e2e/subscribe.spec.ts` | `npm test` + `e2e/subscribe.spec.ts` | `289fbc4` |
| LIST-3 分析事件 | ✅ `25be373` | 保留既有 `story_completed`／`return_visit`／平台／地圖／許願／訂閱／分享事件；補 `story_play_start`、`game_session_start`、`game_session_complete`，不送 PII | Modify: `lib/analytics.ts`、`StoryPlayer`、`GamePageShell`、GameKit session | 事件契約測試；payload 不含 email／兒童識別資料 | `25be373` |
| REUSE-1 校對字幕採用檢查 | 完成 | 確認字幕正文在 `data/subtitles/<slug>.json`、校對標記在 `_proofread/`；`verify:episodes` 全過 | `npm run verify:episodes` passed；見 `docs/metrics/GEO-baseline-2026-07-10.md` | `dbfe7b3` |
| REUSE-2 家長共讀指引呈現（= P2 `parentGuide`） | 完成 | `data/parent-guides.ts` + `ShowNotes` 收合區（ep-1、ep-5 試點）；`enrichStory` 合併 | `data/parent-guides.test.ts` + `npm test` + `npm run build` | `dbfe7b3` |
| REUSE-3 YouTube 整集影片匯出 | 完成 `d9a00fd`（fix 至 `1365fc2`） | 本機 CLI `npm run export:video -- <slug>`：1920×1080 整集 mp4；`data/scenes` 換頁 + `data/subtitles` 原始逐句 ASS burn-in（`jf-openhuninn-2.1`）；`export/video/<slug>/` + manifest（gitignore）；9:16 Shorts 留二期 | Create: `scripts/lib/export-video-core.ts`、`scripts/export-video-assets.ts`、`docs/VIDEO-EXPORT.md`; Modify: `package.json`、`.gitignore` | `export:video -- ep-17`（ep-17 7:15 mp4 驗證）；`npm test -- export-video-core` | `1365fc2` |

### 待使用者提供（不擋開發）

- LINE 官方帳號加好友網址 → Vercel env `NEXT_PUBLIC_LINE_OA_URL`（需先自行建立 LINE OA）
- `DATABASE_URL` 沿用 zone-wish 既有 Neon，同庫加表即可

### Task DAG

1. REUSE-3 已完成（整集 16:9）；REUSE-1 仍待確認。
2. LIST-2 原本等隱私頁；本機驗證 `/legal#privacy` 已由 `a844f20` 上線，現改為 double opt-in；表單旁仍須放明確隱私句與 privacy link，寄信 provider 需由維護者設定。
3. LIST-1 等 LINE OA URL；LIST-3 等 LIST-1／LIST-2 的實際掛點。
4. REUSE-2 先完成 `familyActivity`／`parentGuide` 邊界定義，避免與 HOOKS-1 重疊。

---

## 週報 W27 提案（2026-07-04，詳見 [proposals/2026-W27.md](./proposals/2026-W27.md)）

> 首份週報產出，訊號驅動（/for-parents 實測、heuristics 掃描、TODOS 停滯項）。決策記錄請填 proposals 檔底部。

### W27-1 清除 /for-parents 全部「[待確認]」佔位文案　`content · S · 無`　〔review+geo〕 ✅ `dbfe7b3`
集數／角色／車種直出資料層；適合年齡「約 3–7 歲」、同步「每 15 分鐘檢查 Apple Podcasts RSS」定稿。驗收：`lib/for-parents.test.ts` 無「待確認」；部署後 prod grep=0。

### ~~W27-2 許願表單補隱私說明句 + footer 觸控目標~~　`trust · S · 無`　〔review+a11y〕 ✅ `964f418`
**併入 [兒童 UX 稽核 UX-P0-2／UX-P0-3](#兒童-ux-與親子互動稽核2026-07-11)**（2026-07-11 `/agent-plan`）。`ZoneWishForm` 家長向隱私句 + 故事 placeholder；footer「節目數據」「使用條款」≥44px。

### ~~W27-3 森林小島 magenta 暈圈修復~~　`asset · S · 無`　〔review+design〕 ✅
= 下方既有條目「森林小島底部洋紅色暈圈」，W27 週報將其提升優先。`c33ebb3` `ea49200`

---

## 宇宙地圖視覺升級 v6：景深與夜晚（2026-07-28）

> **問題：** 資產層（五島 diorama、海／雲／日月黏土 PNG）本來就好，但合成層幾乎沒做事——
> 海是單一 300px 平鋪、無淺灘、無遠近差；五島共用同一顆硬寫接地橢圓；夜間島身只有
> `brightness(0.93)`。整張圖讀起來像「五張漂亮貼紙貼在一張平鋪海面上」。
> **決策：** Phase A／B 零資產先落地（拿到八成效果），Phase C 才動生圖成本。
> **紅線守住：** 未動座標／`useMapCamera`／`ZoneSheet`／DESIGN.md「地圖不反轉」；
> 未新增 `backdrop-filter`／CSS `blur()`；`MapControls`／`ZoneSheet` 的
> `.module.css` 完全未動（契約測試不受影響）。

| # | 項目 | 處置 | 驗證 |
|---|------|------|------|
| A1 | 島貼在海面上、無水深訊號 | 場景 svg 於接地影**之下**加水色柔散淺灘（非 v5 白硬 foam 環，分界寫進 Art Bible §14.6） | 視覺截圖；DESIGN.md／Art Bible 登記 |
| A2 | 五島共用 `rx=112 ry=34`，hero 島影子偏小而顯得飄 | 新增 `lib/universe/island-ground.ts` 依 tile `stageSize` 推導淺灘＋接地影 | `island-ground.test.ts`（10 案，含「基準島與重構前完全一致」） |
| A3 | 遠島與近島一樣銳利 | `islandHaze(depthY)` → `--island-haze`；filter 掛無 transform 的 `.tileHaze` 層，避開 iOS 重影 | `universe-depth.test.ts`（+5 案）；瀏覽器實測 `saturate(0.9625)` |
| A4 | 海面無縱向景深、視線不收斂 | screen-space `.atmosphere`：上亮下深＋四角暗角；不進 `.stage`（歷史 OOM 點） | 視覺截圖 |
| A5 | 橋漂在水面上 | 每座橋補下移的寬圓頭低透明投影描邊（沿用該層「不用 blur filter」立場） | `MapBridgeLayer.test.tsx` |
| — | ~~7 個滿版橋 svg 合併成 1~~ | **放棄**：每座橋各自帶 `mapDepthZ(depthY,"bridge")` 才能與島**交錯**（同一座橋要能在遠島之前、近島之後）。合併＝只剩一個 z-index，該穿到遠島前的橋會被蓋掉 | 新增回歸測試鎖住「一橋一 svg」與交錯性質 |
| B1 | 夜間水面沒有光源感 | 月心正下方柔光帶，層級**低於島**；與 `SkyBodies` 共用 `.map` 的 `--sky-*` 錨點 | 瀏覽器實測位置對齊 |
| B2 | 夜間島身只是變暗 | `data/universe-zone-lights.ts` ＋ `ZoneNightLights`，每島 ≤3 顆亮核＋柔暈。**`hasNightArt` 翻 true 該島自動退場** | `ZoneNightLights.test.tsx`（9 案，含退場契約） |
| B3 | 日月完全靜止在角落 | `applySkyCamera`（`PARALLAX_FAR = 0.06`）＋`SKY_MAX_DRIFT` 夾住位移——不夾的話月亮會整顆離開視窗；尺寸 56→64px | `map-camera-visual.test.ts`（+4 案） |
| C0 | D4 凍結 | 補記解凍決策：同意人／比較基準／最低樣本數／回滾方式（見上方「地圖進化方向決策」） | — |
| C1 | `sea.png` 1.95MB、Art Bible 說缺 `@2x` | **文件是錯的**：影像 API 方形上限即 1024，`needs2x` 早已是 `false`，再生只會得到另一張 1024 的海。§14.1 改為記錄刻意契約。PNG 壓縮**未做**（見下方待辦） | `verify:map-art` 綠 |
| C2 | 沒有通用島圖生成腳本 | 新增 `scripts/generate-zone-night-art.ts`：參數化五島、`--dry-run`／`--only`／`--approve`、**日圖當 `images.edit` reference**（否則 crossfade 會變成島在變形）、輸出日／夜並排 contact sheet ＋ 剪影 IoU | `--dry-run` 通過；tsc／eslint 綠 |

### 待辦（本輪未完成）

- ~~**C2/C3 實際生圖**~~：已跑，**產出不符契約故不採用**（剪影 IoU 64–73%、沙岸消失、相機壓平）。
  詳見上方「D4 生圖實測結果與再凍結」。夜間視覺維持 CSS 點燈；重開需換技術路線。
- **`sea.png`／`sea-night.png` 無損壓縮**（3.0MB）：sharp 的 PNG 重編碼**並非逐像素無損**
  （實測 maxdiff 35），而環境無 `oxipng`／`zopflipng`／`optipng`。改動一張平鋪全圖的海會有
  可見風險，且該 PNG 只是 WebP（57KB／18KB）之外的 fallback 路徑，實務上近乎沒人走。
  要做應加 `oxipng` devDependency，另案評估。
- **視覺基準重產**：4 張 `/adventures` 基準預期全部漂移，待人工比對後重新產生（VIS-DEBT-1）。

---

## 宇宙地圖瀏覽簡化（2026-07-28）

> Commit：`c040158`

| 項目 | 說明 |
|------|------|
| 島尺寸 | 車車樂園維持 hero；其餘島與恐龍島同尺 264×260 |
| 浮標 | 移除紅色海面浮標 |
| 探索點 | 地圖不再鋪 pin；改靠 ZoneSheet／深連結 |
| 狀態字 | 建造中／規劃中／開放中等可見字樣與鎖島泡泡移除 |
| 橋 | 一律淺色棧道（虛線改淡色實橋） |

## 宇宙地圖微調（2026-07-28）

> Commit：`15eac7f`

| 項目 | 說明 |
|------|------|
| 動圖 | 停用主島小紅／恐龍島阿酷等漫遊車（含遠景 map 小紅） |
| 探索點 | 恢復選中島的 `HotspotLayer` pin |
| 木牌 | （已由後續座標挪移取代木牌 CSS 上移） |
| 橋 | （已由後續中樞＋外環取代完全圖） |

## 宇宙地圖佈局修正（2026-07-28）

> Commit：`c0bc723`· CRITICAL-1 B／CRITICAL-2 B

| 項目 | 說明 |
|------|------|
| 森林 | 座標 `(500,215)` → `(580,175)` 偏東北，錯開摩天輪 |
| 木牌 | 撤銷 forest 木牌 CSS 上移 hack |
| 橋 | 中樞 4 輻＋外環 3（共 7）；禁對角穿越 |

## 探索點泡泡標籤（2026-07-28）

> Commit：`ab50a4f` · CRITICAL-3 C

| 項目 | 說明 |
|------|------|
| 版位 | 探索點字永遠在圓點上方 |
| 進場 | 泡泡上飄淡入＋錯開 delay |
| 圓點 | 微浮＋呼吸光暈（鎖定點較淡） |
| 動效 | 僅 transform／opacity；reduced-motion／paused 控管 |

---

## 宇宙地圖小車呈現定版（2026-07-28）

> **狀態：** 實作已落地（分支 `cursor/universe-roamer-presentation-design-f0ac`）。  
> **Spec：** [docs/superpowers/specs/2026-07-28-universe-roamer-presentation-design.md](./docs/superpowers/specs/2026-07-28-universe-roamer-presentation-design.md)  
> **Plan：** [docs/superpowers/plans/2026-07-28-universe-roamer-presentation.md](./docs/superpowers/plans/2026-07-28-universe-roamer-presentation.md)

| 項目 | 說明 | Commit |
|------|------|--------|
| 決策 | 方案 1：靜態角色＋稀有過場；氣氛／點擊／角色辨識，不做導覽 | `130d776` |
| LOD／資料 | 遠景最多 2；近景每島 1；idleSpot；關巡邏 | `4df55fc` `748e760` |
| 引擎／層 | idle 預設；joyride；rareCrossing；聚焦切換 | `0206042` `ddeed40` |
| 紅線 | 未動 `useMapCamera`／`ZoneSheet`／zones 座標／zone-art-tile／地圖淺色 | — |

---

## 宇宙地圖回饋修正（2026-07-27）

> **來源：** 正式站 `/adventures` 使用者實測五點回饋。
> **決策：** 第 2 點兩處都重排（島上標籤＋詳情視窗）· 第 5 點探險小抄直接刪除 ·
> 第 3／4 點夜間對比走「固定奶油色實體按鈕」（對齊 `.tapHint` 與島名木牌，符合
> DESIGN.md「地圖不反轉」紅線）。
> **紅線守住：** 未動 `data/universe.ts` 座標與 `camera.center`、`zone-art-tile` 契約、
> `useMapCamera` pointer／慣性管線、海圖與島 tile 美術。

| # | 回饋 | 根因 | 處置 | 驗證 |
|---|------|------|------|------|
| 1 | 點小島未置中；想再點一次回原尺寸 | `targetToFlyParams` 把 `zone.camera.center`（＝`anchorUV [0.5, 0.84]` 的**沙岸底錨點**）當島心置中，84% 島高落在畫面上緣（1280×800 下 car-park 島頂被切約 117px） | 新增 `islandFocus(zoneId)`：焦點＝tile box 視覺中心＋木牌讓位 14px；`flyTo` 新增 `fitBox` 夾住「島放得進畫面」的縮放上限（桌面 >1.6 故手感不變，390 手機落到約 1.15）；`handleActivate` 對同島改 `router.push("/adventures")` | `lib/camera.test.ts`、`map-camera-utils.test.ts`、`useMapCamera.test.tsx`、e2e「點島後島真的置中」「再點一次同一座島」 |
| 2 | 島上各位置介紹的文字擺放不夠簡潔有力 | 探索點標籤 0.72rem 同權重、隨鏡頭縮放變形（fit 下命中區僅約 29px）、被木牌壓在下層；詳情視窗兩顆同重量全寬按鈕 | 標籤改印刷 chip 13px/800＋反縮放（命中區固定 48px）＋`hotspot` 層深＋下半島 `data-flip="up"`＋鎖定點降權；詳情視窗置中單欄、島名降為徽章、標題升 1.7rem、只留一顆膠囊主 CTA、回島降為文字鈕 | `HotspotLayer.test.tsx` |
| 3 | 夜間右下縮放鍵與背景融合 | `.btn` 吃 `--card`／`--cta-warm-fg`：夜間深靛底壓深靛夜海、字為 `#2a1808`（約 1.4:1） | 新增 `--map-chip*`（日夜不反轉）；`.btn` 改奶油底＋深棕字（字底 5.4:1、鈕對夜海約 7.9:1） | `MapControls.module.css.test.ts` |
| 4 | 白色對話框「還在蓋」非常不清楚 | 硬白底＋`var(--ink)`（夜間近白字壓白底）；在島 button 的 stacking context 內被木牌永久遮蓋；不反縮放；`top: 8%` 配上第 1 點常已被切出畫面 | 改 `--map-chip*` 色票＋反縮放（後續整體移除鎖島泡泡，改果凍回饋） | `ZoneIsland.bubble.test.tsx`、`universe-depth.test.ts` |
| 5 | 探險小抄沒意義 | 面板 `pointer-events: none`、≤480px 本就 sr-only、狀態圖例島木牌 pill 已有 | 刪除 `MapGuide.{tsx,module.css}` 與兩支測試；`aria-describedby="universe-map-guide"` 改指 sr-only 操作說明 | `e2e/a11y.spec.ts`（`/adventures` 2 案綠） |

### 同輪順手清掉的既有紅燈

驗證這五點時發現 repo 的品質閘門本來就是紅的，且都不是本輪造成，一併修掉：

| 項目 | 既有狀況 | 處置 |
|------|---------|------|
| `npm run lint` | `--max-warnings=0` 被 19 個既有 warning 擋住（死 import／`exhaustive-deps`） | 全部修到 0。`CandyMatchView` 的 `ensureAudio`／`tone` fallback 改模組層 noop（原 `?? (() => {})` 每 render 產新函式，9 個 `useCallback` 依賴每幀失效）；`BlockDropView` 用 `liveFnsRef` 鏡射迴圈函式（鍵盤訂閱不再每 render 重掛）；`GameHost` 移除未接線的 `resumeBgm`。**未動 `eslint.config.mjs`**（config-protection hook 亦擋） |
| `e2e/universe-map.spec.ts` label 淨空 ×4 | M0（`02f2a51`）重排座標後，「恐龍島木牌 ↔ 森林小島圖頂」不再垂直相鄰，斷言恆為 −364px | 改測真不變式（垂直完整可見／木牌互不重疊／層深高於所有島身／橫向可見比例 ≥0.7）；並新增 `LABEL_SCREEN_PAD` 修掉手機木牌被裁（375px 恐龍島 0.66 → 完整） |
| `e2e/a11y.spec.ts` 故事詳情頁 | `RelatedStories` 拿 `story.color` 當文字色，夜間對 `--card` 僅 2.2:1（axe serious） | 單集色改底線裝飾、文字走 `--accent-ink`。a11y 11/11 綠 |
| `e2e/smoke.spec.ts` car-adventure | 找不到 `role=img[name=遊戲畫面]`——GameAdapter 遷移時 `GameHost` canvas 漏了可及名稱（讀屏會念成無名 canvas） | 補回 `role="img" aria-label="遊戲畫面"`。smoke 18/18 綠 |

**全庫現況：** lint 0 warning · `tsc` 綠 · vitest 1041 綠 · playwright **83 passed / 0 failed**（39 個 visual 依政策 skip）。

### 視覺基準

`adventures-*` 四張已重產並逐張審圖（刪小抄／奶油鈕／新構圖）。

**VIS-DEBT-1 結案（2026-08-24）**：先前推測「07-12～07-17 產基準後兩週的 UI 演進沒有重新基準」方向正確，但只講了一半。真正的根因是 `visual.spec.ts` 自己：`fullPage: true` 且完全沒有 `mask`，把隨每次上新集就改寫的內容一起拍進 baseline（首頁 diff 圖是「EP 18 vs EP 26」），於是每出一集就失效、最後被放棄維護。修法＝先穩定化（`GROWING_PAGE_IDS` 改拍 viewport、`volatileMasks` 遮易變文字）再重產，否則下一集上線又會死一次。同時把 `play-map`／`place` 納入覆蓋（59 張），並明文記為本機 pre-push 工具、刻意不進 CI。

---

## 遊樂園動線重構（2026-07-26）

> **Gate：** `/agent-plan` 三審（Codex 工程／Grok 對抗／Opus 設計，v1 兩票 Reject 後改寫）；Approved Plan：[`/tmp/agent-plan-1785073210.md`](/tmp/agent-plan-1785073210.md)。
> **決策：** D1-A（`GameIntro` 下移、操作提示留在遊戲旁）· D2-C（取消 featured 區塊，主打改分類內大卡）· D3-A（只做遊樂園動線）· D4-A（遊戲頁隱藏全站導覽）· D5-A（`coloring-book` 不動）。
> **2026-09-20 修訂：** D5-A 已翻（G-M7 `6089fd07`）——著色本改走同款 sticky 抬頭並納入沉浸路由；D1-A 的操作提示改以圖代字（K-9），位置契約不變。
> **紅線守住：** 未動 `lib/gamekit/progress/**` 進度／最佳分數／星星／貼紙 schema、未動 Candy Kart iframe bridge、未改 canvas 背景與遊戲內美術色。

| ID | 優先 | 狀態 | 摘要 | 主要檔案 | 驗證 |
|----|------|------|------|----------|------|
| PLAY-IA-1 | P0 | ✅ `40c951b` | **遊戲頁兒童優先重排**：`#game-play` 前移；單一 52px **sticky** 抬頭持有唯一 h1 與唯一返回；`GameIntro` 降為「給家長的說明」第二層；操作提示留在遊戲正下方 | `GamePageShell.tsx`／`.module.css`、`GameIntro.tsx`／`.module.css` | `e2e/games.spec.ts`（首屏 <160px、DOM 順序、唯一 h1） |
| PLAY-IA-2 | P0 | ✅ `40c951b` | **`GameHost` 工具列解耦**：改無條件渲染，修正 `hasScore:false` 遊戲會失去暫停／靜音／設定的缺陷；inline style → `GameHost.module.css` | `lib/gamekit/host/GameHost.tsx`、`GameHost.module.css` | 反向契約回歸測試 |
| PLAY-IA-3 | P0 | ✅ `40c951b` | **沉浸式路由**：`/games/:slug` 隱藏 `SiteNavBar`；hub 與 `coloring-book` 除外 | `lib/is-story-play-route.ts`、`SiteNavBar.tsx` | `is-story-play-route.test.ts`（含巢狀／著色本負向） |
| PLAY-IA-4 | P1 | ✅ `40c951b` | **hub 四層扁平為兩層**：取消 featured 區塊，主打改分類內大卡（桌面跨兩欄、圖左文右）；卡片補「約 N 分鐘／有無計時」；行動 hero `min(48svh, 340px)` | `app/games/page.tsx`／`page.module.css` | `e2e/games.spec.ts`（第一張卡 <560px、入口不重複） |
| PLAY-IA-5 | P1 | ✅ `40c951b` | **DESIGN v0.2 收斂**：移除 hover rotate、厚底影下沉、內容卡 `--gloss`、麥克筆 `text-shadow`；`RoughFrame`／`SvgDefs` 整條刪除；`DESIGN.md` 刪 `/games` carve-out | `page.module.css`、`GameChrome.module.css`、`GameEndStation.module.css`、`components/decor/*`、`DESIGN.md` | `npm test` + `decor.module.css.test.ts` |
| PLAY-IA-6 | P2 | ✅ `4224442` | **暫停覆蓋層補「回遊樂園」**：sticky 抬頭已保證出口可達，但「暫停 → 我要離開」仍是最自然的兒童動線 | `BlockDropView.tsx`、`car-adventure/CarAdventureMenu.tsx` | 手動 390×844 |
| PLAY-IA-7 | P2 | ✅ `4224442` | **抬頭與 `GameHost` 工具列合成單列**（portal + context，約 30 行，不動 GameKit 對外契約）：目前遊戲上方仍是 52+48 兩列 | `GamePageShell.tsx`、`lib/gamekit/host/GameHost.tsx` | 手動 + e2e |
| PLAY-IA-8 | P2 | ✅ `4224442` | **遊戲頁無法切換日／夜**：`ThemeToggle` 只掛在已隱藏的 `SiteNavBar` | `GamePageShell.tsx` | 手動 |
| PLAY-IA-9 | P2 | ✅ 已解（VIS-DEBT-1 結案時一併重產） | **視覺基準線重拍**：本次改動會推翻 `games-*` 4 張快照，但 `e2e/visual.spec.ts` 明文禁止在未對齊環境盲跑 `--update-snapshots`（VIS-DEBT-1） | `e2e/visual.spec.ts-snapshots/` | 對齊產生環境後 `npm run test:visual:trusted` |

---

## 兒童 UX 與親子互動稽核（2026-07-11）

> **Gate：** `/agent-plan` 稽核；Approved Plan：[`/tmp/agent-plan-1783699379.md`](/tmp/agent-plan-1783699379.md)。**紅線：** 不更動主架構與版面（Landing scroll-snap、地圖骨架、故事詳情 grid、路由、zone 座標／art-tile 契約）。
> **總判斷：** 兒童主路徑 **B+**、親子互動 **B**、家長信任 **A-**。播放／地圖 disclosure／`kidsMode` 已達基線；缺口為 **信任 polish + 觸控補強 + 共讀內容覆蓋**（不需架構手術）。
> **與既有條目：** W27-2 → UX-P0-2／UX-P0-3；STEM-P3 家長閘門 → UX-P0-1；STEM-P3 共讀指引擴充 → UX-P1-3（REUSE-2 試點已完成）；footer 觸控（小項 polish）→ UX-P0-2。

### 稽核結論（保留，實作時勿改壞；對齊 [DESIGN.md](./DESIGN.md) 觸控／reduced-motion／viewport）

- **StoryPlayer**：主控制 60–68px、字幕三檔、睡前定時、結尾反思需點「想聊一下」才展開
- **ZoneSheet**：許願／信任收「給爸爸媽媽」；故事卡 ≥64px；close／wishToggle ≥44px（MAP-UX-P1a）；sheet 開時 overlay 擋 pan（MAP-UX-P1b）
- **遊戲**：繽紛消消樂 `explore` 無分數計時；GameKit `kidsMode` 預設 true
- **刻意不做：** 獨立逐字稿頁（新頁型）、故事詳情大改版面、tap-to-explore（已移除）

| ID | 優先 | 狀態 | 摘要 | 主要檔案 | 驗證 |
|----|------|------|------|----------|------|
| UX-P0-1 | P0 | ✅ `4c0ea22` | **家長閘門**：進 `/for-parents/dashboard` 前兩位數×一位數算術題；`sessionStorage` 通過後放行。不含 GameKit | 新 `ParentGate.tsx`；`lib/parent-gate.ts`；`dashboard/page.tsx` | 手動 375px；`npm test`；`e2e/parent-gate.spec.ts` |
| UX-P0-2 | P0 | ✅ `964f418` | **Footer 觸控 ≥44px**（= W27-2 後半） | `SiteFooter.module.css` | CSS 契約 + 手動 |
| UX-P0-3 | P0 | ✅ `964f418` | **許願隱私一句話**（= W27-2 前半）：送出鈕下 inline 說明、message placeholder 勿含個資 | `ZoneWishForm.tsx` | vitest |
| UX-P0-4 | P0 | ✅ `1c1ca1b` | **Challenge 遊戲家長提示**：列表卡加「建議 6 歲以上 · 家長陪同」（僅文案，不隱藏入口） | `data/games.ts`、`app/games/page.tsx` | `npm test` + build ✅ |
| UX-P1-1 | P1 | 部分完成 | **補齊 &lt;44px 按鈕**（只改 CSS）：~~ZoneSheet 關閉／wishToggle~~ → MAP-UX-P1a；~~Landing 箭頭~~ → 44×44（本輪 Design Review）；StoryPlayer 定時待做 | 各 `*.module.css` | 手動＋e2e |
| UX-P1-2 | P1 | ✅ `42a9d38` | **詳情頁反思收合**：比照 `StoryEndScreen`，家長句不預設露出 | `StoryDetailReflection.tsx`、`app/story/[slug]/page.tsx` | `npm test` |
| UX-P1-3 | P1 | 待做 | **共讀 sidecar 擴至全集**：`parent-guides`／`family-activities` 從 ep-1/ep-5 擴充（內容營運，可分批） | `data/parent-guides.ts`、`data/family-activities.ts` | 同名 `*.test.ts` |
| UX-P1-4 | P1 | ✅ 2026-10-26 | **播放進度條拇指加大**（CSS 變數，不動控制列 layout）：`--seek-hit` 一律 44px、控制點 28/30/32px、軌道 8/9/10px，`--controls-block` 同步 +16px 讓插圖與字幕不被壓到；`e2e/child-ux.spec.ts` 守觸控區與控制列順序 | `StoryPlayer.module.css` | 手動播放頁 |
| UX-P1-5 | P1 | ✅ `99cf197` | **e2e 兒童 UX 回歸**：`/adventures` a11y + 地圖觸控；遊樂園 hub；`/for-parents` 與播放頁觸控 ≥44px；CI `e2e-child-path` | `e2e/a11y.spec.ts`、`e2e/universe-map.spec.ts`、`e2e/games.spec.ts`、`e2e/child-ux.spec.ts` | `npm run test:e2e:ci` |
| UX-P2-1 | P2 | ✅ `eb19c86` | 方塊／卡丁車接 `kidsMode` 或標「挑戰模式」：kidsMode 預設＝relaxed 耦合鎖定（回歸測試）；GameIntro 統一 challenge 家長提示 | `BlockDropGame.tsx`、`GameIntro.tsx`、`settings.ts` | test + 手動 |
| UX-P2-2 | P2 | 待做 | 儀表板「最佳分數」改低壓文案（「探索紀錄」等） | `ParentDashboard.tsx` | 手動 |
| UX-P2-3 | P2 | ✅ `eb19c86` | 遊戲頁年齡標示一致（metadata vs chip）：五款稽核無矛盾；challenge 提示由 GameIntro 統一呈現 | `app/games/page.tsx` | build |
| UX-P2-4 | P2 | 待做 | Dudu 鍵盤可及（內層 `tabIndex={0}`） | `DuduCompanion.tsx` | a11y |
| UX-P2-5 | P2 | 待做 | `reflectionShown` 加 `source: detail \| end-screen` 精準量測 | `progress-store.ts`、`ReflectionPrompt.tsx` | test |
| UX-P2-6 | P2 | 待做 | **car-adventure 封面重製 4:3**：現 16:9 素材於 4:3 卡框置中裁切可用（太陽／主角車／終點旗完整），重製走生圖 SOP＋人工審圖，對齊其他四款 1448×1086 | `public/games/v2/car-adventure/cover.webp` | 人工審圖 |
| UX-P2-7 | P2 | ✅ 已解（VIS-DEBT-1 結案時一併重產） | **`/stories` visual baseline 既存 drift**：trusted 跑時 `visual：全部故事 390 light` 即 fail——目檢 diff 後對齊環境再刷新 baselines；**預設 `test:visual` 為 skip≠通過** | `e2e/visual.spec.ts-snapshots/stories*` | `npm run test:visual:trusted`（勿用預設 `test:visual` 當通過證明） |

### Task DAG（建議 `/agent-action` 順序）

1. ~~**UX-P0-2 + UX-P0-3**~~ ✅ `964f418`（W27-2）→ ~~**MAP-UX-P1a/b/c／P2a**~~ ✅ `80457c4` → **UX-P1-5**（全站 e2e）
2. ~~**UX-P0-1**~~ ✅ `4c0ea22`（僅 dashboard，不含 GameKit）
3. **UX-P1-1**（ZoneSheet 部分併入 MAP-UX-P1a）、P1-2、P1-4 CSS／元件微調
4. **UX-P1-3** 內容分批，不擋工程項
5. **UX-P2-\*** 擇機

### 宇宙地圖 UX（2026-07-11，`/tmp/agent-plan-1783730484.md`）

> 五維稽核見 [docs/UNIVERSE-MAP-UX-AUDIT-2026-07-11.md](./docs/UNIVERSE-MAP-UX-AUDIT-2026-07-11.md)。**紅線：** 不動 `useMapCamera`／`ZoneSheet` 核心、zones 座標、art-tile。

| ID | 優先 | 狀態 | 摘要 | 主要檔案 | 驗證 |
|----|------|------|------|----------|------|
| MAP-UX-P1a | P1 | ✅ `80457c4` | close／wishToggle ≥44px | `ZoneSheet.module.css` | CSS 契約測 + e2e |
| MAP-UX-P1b | P1 | ✅ `80457c4` | sheet 開時 overlay 擋地圖手勢 + 動態 max-height（後續首屏極簡改 `min(64vh,30rem)`） | `ZoneSheet.module.css` | e2e 拖曳／backdrop |
| MAP-UX-P1c | P1 | ✅ `80457c4` | a11y `/adventures` + 開 sheet axe + 觸控 assertion | `e2e/a11y.spec.ts`、`e2e/universe-map.spec.ts` | `test:e2e` 24 綠 |
| MAP-UX-P2a | P2 | ✅ `80457c4` | reduced-motion 點島即開 sheet | `e2e/universe-map.spec.ts` | `test:e2e` |
| MAP-MOBILE-FIT | P1 | ✅ `6824d12` | 手機首屏：隱藏標題 pill／探險小抄（sr-only）＋ `FIT_MARGIN` 0.96 | `MapGuide.module.css`、`UniverseMap.module.css`、`map-camera-utils.ts` | 單元＋CSS 契約＋`universe-map` e2e 16 綠 |
| MAP-MOBILE-BBOX | P1 | ✅ `88b0f67` | 預設 fit 改島群 bbox（`islandContentBounds`），五島首屏更飽滿；不動 `useMapCamera` | `map-camera-utils.ts` | 單元＋e2e 五島 inViewport 17 綠 |
| MAP-MOBILE-CONTAIN | P1 | ✅ `37e42eb` | 直向嚴格 contain：`PORTRAIT_MAX_ZOOM` 1.5→1，首屏不橫切外側島／木牌 | `map-camera-utils.ts` | 單元＋e2e 木牌可見比 ≥0.98 |
| MAP-MOBILE-CHROME | P1 | ✅ `37e42eb` | fit 扣右下 MapControls／召喚把手 inset（`fitAvailableViewport`） | `map-camera-utils.ts` | 單元 |
| MAP-ROAM-doc | ops | ✅ `80457c4` | archive「待 commit」→ `3166cc5`／`503ad8b` 對帳 | `docs/archive/…` | 文件 only |

### 待使用者決策（實作前）

1. ~~**家長閘門範圍**：僅 dashboard，或含 GameKit「兒童模式」開關？~~ → **已採僅 dashboard**（`4c0ea22`）
2. **UX-P1-3 節奏**：一次寫完全集，或每週 3 集？
3. ~~**UX-P0-4**：僅文案提示 vs 對幼兒隱藏 challenge 入口~~ → **已採僅文案**（`gameParentTip` + 列表卡）

---
## 成長量測（Growth-Measure-1）

> 合併原「成長量測缺口」兩條 + Analytics 後續；對齊現役隊列 #4。

### Growth-Measure-1a 平台後台基線記錄　`growth-measurement · S · 無`　〔growth〕 ✅ `6ca8263`（模板）
每週記錄 Spotify／Apple／YouTube／SoundOn 後台基線（訂閱、播放、完播、來源）；截圖或 CSV 存 `docs/metrics/`（不 commit 個資）。見 `docs/metrics/README.md`。

### Growth-Measure-1b UTM 歸因規格　`growth-measurement · S · 平台外連`　〔growth+eng〕 ✅ `797de82`
`utm_source=cheche_web`、`utm_medium=story_page|footer|subscribe_cta|social`、`utm_campaign=<slug|site>`；實作於 `lib/platform-utm.ts`／`TrackedPlatformLink`／`ConnectHub`／`SubscribeMenu`。

### SoundOn show notes 回鏈　`growth · S · sync 管線`　〔growth+ops〕 ✅ `42a9d38`
`lib/soundon-backlink.ts` + `docs/metrics/README.md`／`docs/EPISODE-WORKFLOW.md` 營運步驟；SoundOn 後台手動貼入（sync 管線不寫入）。

---

## 遊樂園品質打磨 Wave 2（2026-08-13）

> 再玩一次＋收藏看得見。不解凍方塊模式、不燒著色生圖、不改 GameKit schema。

| 項目 | 狀態 | 摘要 |
|------|------|------|
| polish(games): 消消樂 4 連掃把糖／5 連彩虹糖 | 完成 | `planWaveClears`、棋盤徽章 |
| polish(games): Hub 車庫五格＋貼紙列 | 完成 | 不改 progress schema、不開新路由 |
| chore(games): 刪 `GameMeta.featured` 死欄位 | 完成 | PLAY-IA-4 後未再使用 |
| 驗證 | ✅ `3abe632` | `npm test` 1145／`build`／`tsc` |

---



> 手感＋完成儀式＋hub 進度露出。不解凍方塊 Marathon／Sprint、不燒生圖、不改 GameKit schema。

| 項目 | 狀態 | 摘要 |
|------|------|------|
| polish(games): 消消樂 swap／掉落／連鎖 toast、地圖三星說明、過關 confetti | 完成 | `CandyMatchBoard` motion、`planGravity` |
| polish(games): 著色「我塗好了」＋本機作品牆 | 完成 | `GameEndStation`、IndexedDB 草稿列 |
| polish(games): GameChrome 依 gameId 隱藏方塊選項；方塊開場露出難度／彩虹 | 完成 | |
| polish(games): Hub 低壓星星／已玩／車庫下一輛 | 完成 | 不改 progress schema |
| 驗證 | ✅ `728af8c` | `npm test` 1125／`build`／`tsc` |

---



> 已完成地圖／設計審查見 [archive](./docs/archive/TODOS-completed-2026-07-11.md)。對齊 [DESIGN.md](./DESIGN.md)。

### Landing 無 `<h1>`　`design · S · 無`　〔seo+a11y〕
首頁 headings 從 h2 開始（四段 segment 標題）；第一段標題可升級 h1 或另加 sr-only h1。`components/landing/LandingSegment.tsx`。

### 小項（polish）
- ~~鎖定島 sheet「🔔」emoji 圖示與全站 SVG 語彙不一致，改 inline SVG 鈴鐺。~~〔design〕 ✅ `4350ce2`
- ~~鎖島「看看」pill 預設縮放下被島名木牌完全遮住（功能隱形，正式站既有）；併入木牌欄第三行（島名→狀態→看看），繼承反縮放與 label 層深。~~〔design〕 ✅ `8f35732`
- StatusOverlay 對 planned/coming 維持現狀裁決：coming 用島體濾鏡、planned 留白皆正確，方形 overlay 會在透明島邊對海面露框；planned 專屬美術（霧基＋「?」浮標）仍屬凍結資產項。〔design〕（已裁決不做 CSS 折衷）
- 單集頁車種 chip 顯示「其他」= 資料 fallback 外洩到 UI；無車種時隱藏 chip。〔content+eng〕
- ~~footer「節目數據」「使用條款」觸控高度 20px（<44px）~~ ✅ `964f418`（UX-P0-2）。〔a11y〕
- ~~landing hero jpg（~300KB/張）可轉 WebP 降首屏灰底時間~~ ✅ 併入 D1（`optimize:lcp-images`；首頁 LCP `segment-stories*` AVIF 約 73–79KB）。〔perf〕
- ~~`app/characters/page.module.css` 自成一套 slate/teal 色系（13 個硬編 hex、無 token、不支援夜間模式），與 DESIGN.md 色票脫鉤；建議改 `var(--token, #fallback)` 慣例（參照 `components/landing/*`）。~~ ✅ 併入 D3。〔design+eng〕


---

## 視覺化升級（2026-07-11 審核通過）

> 來源：`/agent-plan` 視覺升級委員會（leader + Codex gpt-5.5 工程審）→ **2026-07-11 使用者＋程式庫對帳審核通過**（Conditional Approve）。完整初稿見 plan 檔（agile-stirring-kernighan）。
> **與現役隊列關係：** 本段為**並行軌 B（視覺）**，不取代檔首信任／成長 Top 5（並行軌 A）。交集：D14↔UX-P1-1 觸控、D9↔UX-P2-4 Dudu 鍵盤。
> **分層：** L0 治理地基 → L1 核心體驗地基 → L2 高價值體驗 → L3 系統化回饋 → L4 品牌亮點（對應工程 P1→P3）。
> **建議執行順序：** D0 → D2（smoke baseline 先）→ 修正版 D1 → D13 剩餘 → D3 → D14 → D6 ∥ D12 → L2 其餘 → L3 → L4。
> **驗證矩陣：** `npm test` + `npm run build` + `test:e2e`（axe 零新增 critical/serious）+（D2／VIS-DEBT-1）視覺 diff 用 `npm run test:visual:trusted`（預設 `test:visual`＝skip、exit 0≠通過）；視覺類不進 `npm run check`。新動效僅 transform/opacity（含 stroke-dashoffset），一律 `prefers-reduced-motion` + visibility pause。
> **紅線：** 宇宙地圖場景固定淺色、不反轉海圖／島 tile；不動 `useMapCamera`／ZoneSheet 核心、landing scroll-snap 骨架；D12 不碰播放／地圖 runtime（OG 動態 route 或 build-time 產圖除外）。

### 狀態圖例

| 標記 | 意義 |
|------|------|
| 待實作 | 審核通過，可 `/agent-action D<n>` |
| 部分完成 | 既有能力已具備，本項只補缺口 |
| spike | 驗證通過才擴大 |

---

### L0 治理地基

#### D0 資產治理　`eng · S · 無`　〔perf+ops〕 ✅ `1c1ca1b`
`scripts/audit-assets.ts`：**四類 taxonomy**——(1) 部署資產（git tracked）(2) staging／gitignore（如 `.illustrate-staging`）(3) 動態推導引用（`storyCoverPath`、`getZoneArtSrcSet` 等）(4) 孤兒資產。不可只 grep 靜態字串路徑。
**基線數字（2026-07-11 量測）：** tracked JPG **358**（其中故事插圖 **319**）；ignored staging **262**。單檔大小上限 + PR 新增大 jpg 警示。先量再改。
**落地：** `npm run audit:assets`（`--strict` 阻擋超大 JPG）；核心 `scripts/lib/audit-assets-core.ts` + vitest。

#### D2 視覺回歸安全網　`eng · M · 無`　〔eng+design〕**Phase A** ✅ `1c1ca1b`　**Phase B** ✅ `42a9d38`
現況：`playwright.config.ts` 僅 **Desktop Chromium**（無 mobile project）。目標：`e2e/visual.spec.ts` + `toHaveScreenshot`——8 主頁 × 390/1280 × light/night ＝ **32 組**完整矩陣。
**分階：** Phase A／B 曾落地（✅ `42a9d38`），但 **VIS-DEBT-1**：baseline 已脫節 → 預設 `npm run test:visual` **skip**；真跑／重產用 `npm run test:visual:trusted`。不進 CI gate；視覺類 agent-action **必跑 `:trusted` 並回貼 diff**（不可把預設 skip 當通過）。

---

### L1 核心體驗地基

> 原名「效能地基」不準確：本層含夜間、字幕、圖示，非純 perf。

#### D1 圖像管線現代化（修正版・雙軌 LCP）　`perf · M · D0`　〔perf〕 ✅ `d42fae1`
**雙軌 LCP（勿再把 `hero-home.jpg` 當首頁 LCP）：**
- **(a) 首頁 `/`：** `segment-stories*.jpg`／portrait，原生 `<picture>` + 預生成 WebP/AVIF（`LandingSegment`、`lib/modern-image-src.ts`）；`npm run optimize:lcp-images`
- **(b) 內頁 header：** `SiteHeader` `hero-home` 同管線 `<picture>` + WebP/AVIF
- **(c) Next `Image`：** `next.config.ts` `images.formats` AVIF；`StoryImage` + `data/story-image-blurs.json` blur-up（`npm run generate:story-blurs`）
- **(d) 播放頁全幕：** `01.jpg`～`NN.jpg` 同管線 `<picture>`（AVIF 62／WebP 84）；`lib/story-play-image.ts` `45bf010`。CACHE_STORY 不預抓整集 MP3／全幕 JPG `0420445`
- ~~landing hero jpg 小項~~ 併入本項

#### D14 圖示與控制一致性　`design · S–M · 無`　〔design+a11y〕 ✅ `50f3885`
**落地：** `components/ui/Icon` + `IconButton`（≥44px、hover／active／focus-visible）；`data/icons.ts` 名稱契約。替換 StoryCard／PlayButton／games hub `▶`、SiteNavBar 漢堡、ZoneSheet／StoryPlayer 關閉、GameChrome 暫停／音量／設定、ZoneWishForm 鈴鐺。保留鍵盤 `←` `→`、GameChrome 🎡 等童趣 emoji。

#### D3 Night 主題全站打磨　`design · M · 無`　〔design〕 ✅ `50f3885`
**落地：** `globals.css` 頁級暖色 token（`--page-warm-*`、`--warm-surface`、`--warm-card-glow` 等）；`characters`／`for-parents`／dashboard 硬編 hex 全改 token；stories／詳情／games hub 夜間暖燈卡片；`SiteFooter` support CTA token 化。`npm run audit:colors` + `scripts/lib/hardcoded-color-audit.ts`（`--strict-d3` gate D3 驗收頁）。地圖海圖仍固定淺色不反轉。

#### D13 字幕閱讀排版（剩餘）　`ux · S–M · 無`　〔ux+content〕 ✅ `d42fae1`
**已有（勿重做）：** 三段 `captionSize`、對比遮罩（`.caption` blur 底）、行高／字級階梯、句級 `{t,text}` 切換（`data/subtitles/*.json`）。
**本輪 ✅：** `lib/subtitle-cue.ts` 前／當前／後一句 + `StoryCaptionStack` cue 過渡；即時字幕軌與翻頁 `captions`／`captionTimes` 對齊（`resolveCaptionStackState`）。`prefers-reduced-motion` 關閉動畫。
**另開 spike（非本輪 M）：** 逐字卡拉 OK——需 word-level timestamps／VTT 擴充，工作量 **L**，單獨 ticket。

---

### L2 高價值體驗

#### D6 播放器沉浸升級　`ux · M · D2+D13`　〔ux〕 ✅ `76f91c1`
**落地：** `story.color` ambient 漸層底（`--ambient`）；Ken Burns 僅 `isPlaying` + 分頁可見 + 非 reduced-motion（`lib/player-stage.ts`）；夜間振幅／亮度降檔（`.playerNight`）。播放器狀態契約不動。

#### D12 分享卡（OG image）升級　`growth · S · 無`　〔design+growth〕 ✅ `76f91c1`
**落地：** `app/story/[slug]/opengraph-image.tsx` + `lib/story-og.tsx`（1200×630、Noto Sans TC TTF、黏土相框＋EP＋角色＋品牌條）；`story-metadata` 改指向動態 OG；`trackShareClick`（copy_link／line）+ `ShareButton.storySlug`。

#### D10 圖鑑「已認識」狀態　`ux · S · D3`　〔ux+design〕 ✅ `3ac73a3`
**落地：** `lib/character-recognition.ts`（`storiesCompleted` ∩ `appearsIn` 或 `unlocks.characters`）；`hooks/useRecognizedCharacters.ts`（SSR 空集合 → mount 讀 store）；`CharacterCatalogGrid`／`CharacterCard` 統一定裝照相框＋已認識／待認識貼紙、`aria-label` 含狀態。3D tilt 仍列 **L4 D10-tilt**。

#### D4 View Transitions（spike）　`ux · S(spike) 可能升至 M · D2`　〔eng+ux〕 ✅ `3ac73a3`＋`42a9d38`；**驗收矩陣 #1–#7 全過**（2026-07-11）
**落地：** `experimental.viewTransition`（Next 16.2.10）+ `StoryCoverMorph`（React 19.3 canary `ViewTransition`）故事卡封面↔詳情 hero；`sharedCoverMorph` 防同頁重複 slug；`app/view-transitions.css` + reduced-motion。驗收紀錄見 `docs/D4-VIEW-TRANSITIONS-SPIKE.md`（Chromium＋WebKit＋Firefox；#7 揪出並修復 `theme.ts ↔ progress-store.ts` 循環相依 TDZ → 抽 `lib/progress-keys.ts`）。未啟用 `Link transitionTypes`；iOS 真機滑動返回目視留日常觀察。**已達擴大門檻**。

#### D5 Scroll-driven 進場（CSS-only）　`ux · S · D2`　〔ux〕 ✅ `bed866e`
**落地：** `app/scroll-driven.css`（`@supports (animation-timeline: view())` 才啟用 `.scrollEnter`；預設靜態可見）；`StoryCard`／games hub 改 scroll 進場並關閉支援內 `popIn` 雙跳；`LandingSegment` 標題／CTA 錯落 `scrollEnterStagger1–3`；`prefers-reduced-motion` 關閉。

---

### L3 系統化回饋

#### D8 慶祝回饋（縮小範圍）　`ux · M · 無`　〔ux〕 ✅ `bed866e`
**落地：** `data/celebration.ts` 事件語意＋強度檔；`lib/celebration.ts` 冷卻／合併／burst 預算；`StarBurst`＋`useCelebrationBurst` DOM adapter；`lib/celebration-iframe.ts` postMessage 契約。接線：FavoriteButton、ZoneIsland、CandyKart finish。

#### D9 嘟嘟微互動（重構）　`brand · S–M · 無`　〔brand+ux〕 ✅ `bed866e`
**落地：** `data/dudu-emotions.ts`；`DuduSprite` primitive＋`DuduMoment` wrapper（inline／badge／companion）；`DuduCompanion` 重構（`tabIndex` 可聚焦）；擴 404、GameLoadOverlay 載入、StoryEndScreen 完播。

---

### L4 品牌亮點

#### D11 時間感知首頁　`brand · S · D3+D2`　〔brand〕 ✅ `bed866e`
**落地：** `lib/bedtime.ts`（19:00–06:00）；`THEME_INIT_SCRIPT`＋`ThemeProvider` 同步 `data-bedtime`（`light` 優先）；`LandingBedtimeLayer` CSS 疊層夜色＋重用 `moon.png`（不換 hero）。

#### D7 手繪體驗深化　`design · M · D2`　〔design〕 ✅ `bed866e`
**落地：** `Doodle` `draw` prop（`stroke-dashoffset` 描邊進場）；`RoughFrame` `shiftFilter`（`#rough-1/2/3` 輪替）；`LatestHero`／games header 首屏 `draw`；`decor.module.css.test.ts` 契約。

#### D10 圖鑑 3D tilt（可選 polish）　`ux · S · D10 貼紙上線後`　〔ux〕 ✅ `42a9d38`
手機價值低；列為可選。依賴 D10 貼紙狀態已穩定。

---

### 執行順序（審核定稿）

```
D0 → D2-A(smoke) → D1 → D13-剩餘 → D3 → D14 → D6 ∥ D12
  → D10-貼紙 → D4(spike) → D5 → D8 → D9 → D11 → D7 → D10-tilt?
```

通過單項後以 `/agent-action D<n>` 實作；完成附 commit hash 回填本段。

---

## 產品路線圖（互動 + STEM + 商業）

> 依據：兒童數位產品研究共識（Thinkrolls／DragonBox／Khan Kids／Sago Mini 等）、台灣市場（《顛覆！故事 STEAM》、Firstory 付費成長、叮噹家族 VIP 月 99／年 999）、競品拆解（[RESEARCH.md — Hey Clay](./RESEARCH.md#2026-06-09hey-clay-app-架構拆解與適用性評估)）、以及本站現況（Next.js SSG、逐字字幕、4 款小遊戲、private 素材庫）。

### 三個貫穿原則

1. **不要做成「作業」，要做成「玩」** — 益智與適性任務包裝成遊戲；車車主題是優勢，別把 STEM 變講課。
2. **學齡前：開放式探索，避免計時與競爭計分** — 沙盒、獎勵發現與創造；無廣告、無時間壓力（對齊 Sago Mini／Khan Kids）。
3. **商業：家長信任 > 一切** — 費用購前透明、無 dark patterns；付費牆只在家長區，不讓孩子誤觸。
4. **螢幕是手段，動手是目的（phygital）** — 引導孩子離開螢幕做線下手作／實驗；反「純螢幕時間」賣點（見 Hey Clay 研究）。

### 台灣市場定位

| 面向 | 說明 |
|------|------|
| 對標 | 《顛覆！故事 STEAM》已驗證「故事 + STEM」；我們用**車車**更聚焦、更有畫面 |
| 付費範本 | 叮噹家族 VIP（月 99／年 999）：會員故事合輯、限定無廣告原創 |
| 護城河 | **自製音檔 + 看圖翻頁 + 逐字字幕 + 網頁互動 + phygital 手作引導** — 純 Podcast（叮噹、信誼）做不到；roadmap 放大「翻頁引導 → 線下動手」 |

### 四階段總表（一頁摘要）

| 階段 | 核心 | STEM 連結 | 商業 |
|------|------|-----------|------|
| **P1** 互動故事 | 結尾開放提問、完播／重訪量測 | 提問啟蒙、因果 | 純留存驗證，零訂閱 |
| **P2** 車車 STEM 實驗室 | 組裝車沙盒、斜坡實驗、路徑編碼、分類數數 | 工程、物理、運算思維、數學 | 差異化價值主張 |
| **P3** 家長端 | 儀表板、家長閘門、共讀指引、列印物 | 延伸到現實 | 提升轉換與信任 |
| **P4** 商業化 | freemium + 訂閱（家長付費） | 會員進階實驗 | 對標月 99／年 999；進度綁定收費 |

**最該優先做的一件事：** STEM-P1「**每集結尾開放提問 + 完播／重訪量測**」— 成本最低、最快驗證互動意願，並鋪路 P2。

### 命名對照（避免 Growth-P1 與 STEM-P1 混淆）

| 前綴 | 含義 | 範例 |
|------|------|------|
| **P0–P3**（無 STEM 前綴） | **成長／官網** — 訂閱轉換、SEO、信任、工程 | P1 分享鈕、P2 隱私頁 |
| **STEM-P1–P4** | **產品／互動** — 互動提問、STEM 實驗室、家長端、商業化 | STEM-P1 reflectionPrompt |


### 現役 Top 5

**見檔首 [現役隊列](#現役隊列2026-07-11)。** 2026-06 對照：

### 本季 Top 5（2026-06 執行優先序）

1. ~~**STEM-P1** 每集結尾開放提問內容回填~~ ✅ `6ed7758`（全集覆蓋）
2. **Growth-P1** 單集頁訂閱 CTA 上移（主按鈕下方）
3. **Growth-P1** 首頁可見訂閱入口（Header／Hero → `#connect`）
4. ~~**Growth-P2** W27 信任收尾（許願隱私＋footer 觸控）~~ ✅ `964f418`；`/for-parents` 佔位 ✅ `dbfe7b3`
5. ~~**STEM-P1** 完播／重訪量測口徑驗證~~ ✅ `d2ac15c` `9bba1dd`（story_completed＋return_visit，口徑見 lib/analytics.ts）

> **STEM-P1 全數完成（2026-07-06）→ gate 解鎖**：凍結中的地圖美術長尾與遊戲 polish 可依數據擇機重開（建議先看兩週 story_completed／return_visit 基線再決定）。

> **地圖進化方向決策（2026-07-09，委員會 plan `61d098b` 後）**：
> ① ~~**T3b camera 視覺更新外置**（zoom 期間重渲染隔離）~~——使用者回饋縮放些微卡頓後落地：`bindVisual` 命令式寫 stage／海面／視差，React cam 僅在 bucket／zoom 限／手勢結束 commit；`isInteracting` 暫停漫遊與島待機動畫。見本輪已完成。
> ② ~~**D4 五島夜間美術**（`hasNightArt` 管線已 wired、零資產）——**等數據解凍**~~：**已解凍（2026-07-28）**，見下方解凍紀錄。

> **D4 解凍紀錄（2026-07-28）**
> - **同意人**：專案負責人（本輪視覺升級決策，選項「全開，含五島夜間島圖」）。
> - **解凍理由**：本輪目標是把地圖從「五張貼紙貼在平鋪海面上」提升為有水深／空氣／夜晚的世界。
>   零資產手段（淺灘、大氣透視、暗角、CSS 點燈、水面月光）已全部落地，
>   夜間島身仍只是 `brightness(0.93)`，**剩下的天花板只能由夜圖突破**。
> - **比較基準**：解凍前 4 週 `story_completed`／`return_visit`（夜間時段佔比）為 baseline。
> - **最低樣本數**：夜圖上線後至少 2 週且 `return_visit` ≥ 100 筆才做結論；未達門檻不做加減碼判斷。
> - **回滾**：把該島 `hasNightArt` 翻回 false 即恢復日圖（`ZoneIslandTileArt` 已有降級路徑，
>   且 `ZoneNightLights` 的 CSS 點燈會自動回場），不需回滾程式碼。
> - **管線**：`scripts/generate-zone-night-art.ts`（新增；`generate-map-art.ts` 只管 map 素材、不含 zone）。
>   走 `--dry-run` 估量 → 生圖到 staging → 人工審 contact sheet（日／夜並排＋剪影 IoU）→ `--approve` → 翻 `hasNightArt`。

> **D4 生圖實測結果與再凍結（2026-07-29）** — 管線可用，**但模型產出不符契約，未 `--approve`，public 未動。**
>
> | 檢查項 | 結果 |
> |---|---|
> | 剪影 IoU（crossfade 前提） | car-park 71.1%／dino 73.3%／rescue 68.3%／ocean 63.8%／**forest 94.4%**（門檻 90%） |
> | 是否僅留白差異 | 否。日／夜 trim 後長寬比 **1.126 vs 1.313**；離線 trim 正規化僅 71.9%，強制拉伸才 84%（會變形） |
> | 奶油沙岸 `#ead7ac`（§4） | **消失**，整條變深紫，島像被染色 |
> | 3/4 高視角（§1） | **被壓平**，夜圖明顯更俯視，跨島一致性破功 |
>
> **踩到的坑（已修進管線，勿重蹈）**：`input_fidelity` 與 `background:"transparent"`
> **只有 `gpt-image-1`／`gpt-image-1.5` 支援**，`gpt-image-2`（repo 預設）送了直接 400。
> 首輪等於在預設 `input_fidelity: "low"` 下跑。改 1.5 + `high` 重測：
> ocean 63.8→72.7%、rescue 68.3→72.1% —— 有進步但遠低於門檻。
>
> **結論**：壞的是三個 Art Bible 契約（剪影／沙岸／相機），不是單一參數，**不是靠調 prompt 能收斂的**。
> 本輪成本共 7 次影像呼叫。重開時應**換技術路線**（區域遮罩編輯，或人工繪製夜圖），
> 而不是繼續同一套 text-prompt roulette。夜間視覺暫由 `ZoneNightLights` 的 CSS 點燈承擔。

> 分享鈕、平台排序、訂閱文案、viewport 縮放、sitemap 擴充等已上線，見 Completed；不再佔 Top 5 名額。
---

### STEM-P1 — 互動故事（1–2 個月）

目標：不重做架構，在現有故事頁加輕互動，驗證孩子是否更願回訪。

#### ~~故事頁點按熱點（tap-to-explore）~~　`STEM-P1 · M · 插畫座標`　〔stem+eng〕 — **已移除（2026-06）**：虛線提示體驗不佳，待重新設計後再評估。`0d77d7f`

#### ~~每集結尾開放式「小提問」~~　`STEM-P1 · S · 文案`　〔stem+content〕 ✅
框架與 UI（`ReflectionPrompt`、詳情頁＋播放結束畫面）`10746b5`；ep-10～ep-17 文案回填完成（無標準答案＋親子延伸一句，角色名對 apple-synced summary 核實），`data/reflection-prompts.ts` 全集覆蓋＋測試。`6ed7758`

#### ~~互動正向回饋（音效／星星動畫）~~　`STEM-P1 · S · 收藏／提問`　〔stem+eng〕 ✅
收藏：星星動畫既有，補 `playSfx("collect")` 溫和音（reduced-motion 關動畫保留音效；取消收藏不出聲）。`f107a42`

#### ~~互動留存簡易量測（本機 + 可選 analytics）~~　`STEM-P1 · S · reflection 上線`　〔stem+ceo〕 ✅
本機紀錄 `10746b5` `a844f20`。**完播口徑已定案**（single source of truth：`lib/analytics.ts` `trackStoryCompleted` JSDoc）：native `ended` 且非 repeat 觸發；對外每次完整播放計一次（含重聽）、本機維持 unique 去重；payload 只送 `{ slug }`。`story_completed` 事件 `d2ac15c` `5e2db59`；`return_visit` 回訪訊號（≥6h、只送天數 bucket、每 session 一次；FE-04 minimal）`9bba1dd`。legal 與 `docs/FOR-PARENTS-DATA.md` 已同步揭露。
**量測品質備註**：`reflectionShown` 於 `ReflectionPrompt` mount 即記錄，而詳情頁無條件渲染 → 訊號≈pageview；後續可加 `source: "detail"|"end-screen"` 只記 end-screen 展開。

---

### STEM-P2 — 車車 STEM 實驗室（2–4 個月）

目標：系統性把「車」連到 STEM；**全部開放式、不計時、不排名**（canon 遊戲中 block-drop／car-adventure 計分僅作參考，新模組預設無競賽）。

#### 「組裝你的車」沙盒　`STEM-P2 · L · 無`　〔stem+eng〕
拖拉輪子、車身、引擎組車，組好可動。工程／結構直覺（對標 marshmallow 橋 + Sago 機器人組裝的車車版）。`/games` hub 新入口。

#### 「斜坡實驗」互動　`STEM-P2 · M · 無`　〔stem+eng〕
調坡度看車滑多遠／多快，玩因果與簡單物理。Canvas 或 DOM + 輕物理即可。

#### 無螢幕式路徑編碼（強化 Car Mission）　`STEM-P2 · M · 無`　〔stem+eng〕
方向箭頭排路徑讓車到終點；獨立關卡編輯器（**已移除** car-mission，不擴充舊元件）。適齡演算法啟蒙。

#### 分類／數數小遊戲　`STEM-P2 · M · 車種素材`　〔stem+eng〕
依顏色、大小、車種分類；符號功能與數學啟蒙。可重用 `VehicleClayIcon`、`/vehicles` 資料。

#### 「車車 DIY」手作教學（`craft` 內容類型）　`STEM-P2 · M · 插畫素材`　〔stem+research〕
新增與 `Story` 並存的 **`craft`** 型別：分步 `steps[]`（每步示意圖 + 語音引導句），複用 `StoryPlayer` 翻頁與字幕同步（同 `captions`／`captionTimes` 時間序列）。例：色紙摺救護車、回收物做垃圾車。架構成本近零，產品從「聽故事」升級為 phygital 引導平台。見 [RESEARCH.md](./RESEARCH.md)。研究見 [RESEARCH.md 2026-06-11 節](./RESEARCH.md#2026-06-11逐步共作模式--lego-說明書--hey-clay-的共同機制與本站轉譯)。

#### Phygital 故事延伸（聽完 → 線下手作）　`STEM-P2 · S · craft 上線`　〔stem+research+content〕
每集故事結尾、`parentGuide` 或詳情頁 CTA 連結對應 `craft` 教學；明確傳達「螢幕引導你動手做」。車車版循環：聽故事（線上）→ 跟著做（線下）→ 完成後解鎖圖鑑（見 STEM-P3）。

#### 多多壽司屋（dino-sushi）　`STEM-P2 · M · 無`　〔eng+design〕
✅ 2026-10-10 第一版（使用者決定直推 main，`6ae5faa0`）：選飯→加料→給多多吃，點餐 5 單＋自由做，終身最多 3 星，遊樂園改四張卡。新增遊戲 checklist 見 [docs/GAMEKIT-ADAPTER.md](./docs/GAMEKIT-ADAPTER.md)。
後續：
- [x] 遊樂園卡片封面：2026-10-11 付費生 1 張（images.edit＋多多定裝照，`npm run generate:dino-sushi-cover`），使用者審圖通過後換上。
- [x] 視覺 baseline：四卡 hub（`52cddaed`）；`e2e/visual.spec.ts` 新增壽司屋標題（390 日／1280 夜）、廚房（390×844、844×390、1280 夜）、結算三星共 6 張（2026-10-11）。
- [x] 美術與音效改版（2026-10-12）：迴轉壽司店場景、檜木砧板與瓷碟、標題用封面、結算小店面、WebAudio 合成音效（Game Kit `voices()`）。
- [x] 店內背景環境音（2026-10-12）：Game Kit `AmbiencePlayer`（music 分軌，跟 BGM 開關／暫停）；順手修掉每次點擊 BGM 從頭重播。
- [x] 改版後壽司屋 6 張視覺 baseline 已在 Mac 重錄並目檢（`52102826`，#226）。
- [x] 廚房三張的 darwin 重錄：2026-10-15 隨 #232–#236 一起重錄（見現役隊列）。見本 commit。
- [x] 實機 QA（2026-10-15 使用者在 iOS Safari 與主畫面 App 試完，`GAME_PHYSICAL_DEVICE_QA.md` 壽司屋各項已勾，見本 commit）：Playwright WebKit iPhone 15 模擬 12 項 e2e 全過，並修掉 iPhone 橫向（扣掉 Safari 工具列約 343px 高）托盤第四列被切的問題。拖曳放料之後再評估。
- [ ] 語音（請 Bonbon／馬米錄 5–6 句短語音）另案。
- [ ] 多多美食圖鑑（需新存檔欄位＋遷移，L3）另案；宇宙地圖恐龍島第二入口另案。

**設計紀律：** 新遊戲 checklist — 無計時、無排行榜、可隨時離開、觸控 ≥ 44px、reduced-motion 可玩。

---

### STEM-P3 — 家長端與信任（3–5 個月，可與 P2 並行）

#### 車車圖鑑養成（完成度解鎖）　`STEM-P3 · M · /characters 頁`　〔stem+research〕
聽完一集／完成對應 `craft` → 解鎖該集車進「車庫圖鑑」（localStorage 進度）。純數位版取代 Hey Clay 實體 code：用**完成度解鎖**驅動回訪；進階車款預留**會員解鎖**（STEM-P4）。與下方 `/characters` 角色圖鑑頁合併規劃。
**地圖進度中樞已上線（2026-07-06）**：18 集全數對映 zone（`data/story-zones.ts` `00feab9`）＋`useZoneProgress`/`useCompletedSlugs` hook（`ba7fd7e`）＋**可見層**（島嶼木牌 `⭐ n/N` 星章＋淡暖光暈＋sheet 已聽打星，`cbbe28d`）。「聽完」口徑由 `recordStoryCompleted` 單點定義——STEM-P1 完播口徑定案後只動寫入端，地圖不用改。圖鑑本體（車款解鎖 UI）仍待 P3。

#### 家長簡易儀表板　`STEM-P3 · M · localStorage 或帳號決策`　〔stem+design〕
用星星／笑臉呈現「聽了哪幾集、玩了什麼、解鎖了幾台車」，不做成績單。可先讀現有收藏／繼續播放／遊戲 best 分／圖鑑解鎖（localStorage）。**MVP 已上線**（`/for-parents/dashboard`）；文案 polish 見 [UX-P2-2](#兒童-ux-與親子互動稽核2026-07-11)。

#### 家長閘門（parent gate）　`STEM-P3 · S · 付費／設定頁`　〔stem+eng〕
設定、未來付費頁前簡單算術題，防孩子誤觸（對齊 Sago Mini）。**實作任務：** [UX-P0-1](#兒童-ux-與親子互動稽核2026-07-11) ✅ `4c0ea22`（僅擋 `/for-parents/dashboard`，不含 GameKit）。

#### 每集「家長共讀指引」　`STEM-P3 · S · P2 parentGuide 上線`　〔stem+content〕
REUSE-2 試點已完成 `dbfe7b3`；**擴充全集：** [UX-P1-3](#兒童-ux-與親子互動稽核2026-07-11)。P3 階段另評估儀表板摘要、列印物連結。

#### 可下載列印物（著色、剪貼、迷宮）　`STEM-P3 · M · 插畫素材`　〔stem+growth〕
PDF printables 作加值；低成本高感知。會員可全解鎖（P4）。
**線上著色本**（`/games/coloring-book`）已另開 MVP，與本列印物分開；本條仍指 PDF／下載包。
線上著色本候選進化（未列管、擇機開案）：Web Share 分享成品、已完成作品畫廊、每集故事連動著色頁（lineart 管線已可批量產）、自訂色票。
（2026-07-15）線稿品質改善混合管線已落地（`ef803c1`）：Phase 1 despeckle＋品質 gate 重產 character 4 頁；Phase 2 `generate:coloring-ai-lineart`（images.edit staging→人工審→`--approve` 逐頁上線）；scene 頁待 AI 版過審前維持現狀，不以演算法版充數。
（2026-07-15）封面開場＋線稿閉合漏色已做；稀疏輪廓（如恐龍車多多）改由主體外輪廓 ∪ morph close 管線處理。

#### KidSAFE／隱私行銷賣點　`STEM-P3 · S · /legal 已有`　〔stem+ceo〕
對外強調：無廣告、不蒐集兒童帳號、進度在裝置本機；若未來跨裝置帳號，需家長同意與最小蒐集。

---

### STEM-P4 — 商業化（5 個月後，留存與信任跑通後）

> **本輪不實作：** 以下四項是會員帳號／付費範圍；先完成 ASSET-P2、TRUST-P2、Growth-Measure-2 與穩定依賴，再由家長端產品決策開工。

### 車車遊樂園 2.0 升級方案審核（2026-07-18）

> **審核結論：條件通過。** 產品方向（家長付費、孩子端免費、家長閘門、單一會員層級、無 dark pattern）與既有原則一致；但 M0／M1／M2 尚不可照原案直接開工。下列 blocker 關閉前，不得宣稱 2.0 可收款上線。

#### 開工前 blocker

- **基準與時程：** 方案寫 18 集，但目前資料基準是 20 集（手動 6 集 + Apple 同步 EP7–20）；M0-5 要收 14 天基線，不能同時宣稱 M0 一週完成且「M0 未完成不得開 M1」。基礎設施與 14 天觀察須拆開，後者可與 M1 並行。
- **R2／Git／CI 契約：** `storyAudioUrl()` 已支援外部 origin，但 `generate:audio-lengths`、Apple sync、轉錄與影片匯出仍直接讀 `public/stories`。移除音檔前須建立 R2 manifest（key／bytes／checksum／content-type），改造 build、RSS、`verify:geo`、sync CI，並完成從 R2 還原工作的演練；不可標示為「程式碼零改動」。
- **歷史瘦身：** archive branch 若長期保留，舊 blob 仍可達，不能保證 `.git` 會降至 `<50MB`。先完成 R2 checksum、冷備份、CI／部署驗證，再重寫所有必要 refs；協作端需明確 re-clone／force-push 通知。
- **登入與閘門：** `parents.login_token_hash` 不足以表達一次性 token、多裝置 session、撤銷與過期。需獨立 login-token／session 記錄、rate limit、Secure／HttpOnly／SameSite cookie、token prefetch 防護與帳號刪除流程。算術題只是 UX gate，付費 API 與私有資產仍須 server-side session／entitlement 驗證。
- **進度同步：** 目前實際 key 是 `cheche:progress`。上雲前需用 allowlist schema、大小上限與版本號驗證 payload，定義首次登入的 local/server merge、離線重試、衝突與登出降級策略；不要直接把任意 localStorage JSON 寫入 JSONB。
- **金流可行性：** Stripe 目前官方支援地區清單未列台灣；台灣主體不得把 Stripe 視為現成海外備援，須先確認受支援國家的合法實體、稅務與銀行條件。M2 v1 應先選定單一可落地 provider（預設綠界），Stripe 只在資格確認後加入。
- **會員帳務：** `memberships` 不能只有 `status`／`current_period_end`／`provider_ref`。至少要有 provider customer／price ref、取消／退款／付款失敗狀態、webhook event idempotency、事件順序處理與人工對帳欄位；不得依賴 checkout success 頁面授權。
- **內容切線：** 目前 Apple sync 與 RSS 是公開發布管線。必須先決定「7 天早鳥」是否不進公開 Apple/RSS，或改成僅會員 Web 內容；`access`／`availableAt` 需同步控制故事頁、播放器、RSS、sitemap、OG、JSON-LD 與私有 PDF，不能只把物件放進 private bucket。

#### 修正版執行順序

1. **M0a（1 週）：** 自訂網域（已定 https://carcarplayground.com，2026-11-17 上線）、Resend、公開 R2、R2 manifest、build／RSS／sync CI 改造與 smoke test。
2. **M0b（並行 14 天）：** 收集 `story_play_start → story_completed → return_visit → subscribe_submit` 基線；先定事件資料匯出方式與最小樣本／決策門檻。
3. **M1：** parent session、server-side gate、guest localStorage 保留、進度同步與隱私／條款更新；不把付款混入身份層。
4. **M2：** 單一 provider 的 hosted checkout、簽章 webhook、會員狀態／對帳、取消／退款與一種私有內容；完成一筆測試付款到失效的完整循環後才開放真實收款。
5. **M3：** 依轉換、留存與會員內容使用數據排序價值迭代。TTS 姓名客製、實體包裹、具名感謝先不列核心交付。
6. **M4：** YouTube、短影音、平台付費與實體包裹移出會員核心時程；它們需要獨立的內容、平台、客服與營運驗收。

#### 驗收紅線

- 無本機音檔仍可完成 production build，RSS enclosure bytes 正確，Apple sync／轉錄／影片匯出有明確本機快取或 R2 下載流程。
- 未登入、gate bypass、過期 session、重放 magic link、撤銷 session、無 entitlement 的請求全部不能取得會員資產。
- webhook 重送、亂序、付款失敗、取消、退款、續期與 provider downtime 不會錯誤授權或永久保留權限。
- 私有內容不出現在公開 RSS／sitemap／OG／JSON-LD；signed URL 具短 TTL、Range／CORS／cache 行為測試，且明白其為 bearer token。
- 首次登入、跨裝置合併、登出、刪除帳號與隱私政策均有測試與可觀測紀錄。

#### 官方技術參考

- [Cloudflare R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)：presigned URL 使用 S3 API domain，不能直接使用 custom domain。
- [Stripe global availability](https://stripe.com/global)／[海外帳戶要求](https://support.stripe.com/questions/requirements-to-open-a-stripe-account-in-another-country)。
- [綠界信用卡定期定額訂單作業](https://developers.ecpay.com.tw/12136/)：停用後不能重新啟用，只能建立新訂單。
- [Stripe subscription webhooks](https://docs.stripe.com/billing/subscriptions/webhooks)：訂閱狀態與存取權應由 webhook 驗證與同步。
- [Vercel custom events](https://vercel.com/docs/analytics/custom-events)：確認目前 Vercel plan 是否支援自訂事件與所需報表。

#### AUTH-P4 家長會員帳號與跨裝置進度　`STEM-P4 · L · Neon + email provider`　〔trust+eng〕　⏸ 延後
家長限定 magic link／session；保留 guest localStorage，登入後 merge 收藏、續播、遊戲摘要與圖鑑進度。不可要求孩子建立帳號；需補資料刪除、匯出、保留期限與家長閘門。

#### ENT-P4 會員 entitlement 與私有內容　`STEM-P4 · M · AUTH-P4`　〔eng〕　⏸ 延後
定義免費／會員／早鳥內容矩陣；以家長帳號與訂閱狀態控制私有音檔、進階互動與列印物，付費牆不得出現在孩子主流程。此條不等同本輪 ASSET-P2 的公開音檔 origin 抽離。

#### BILL-P4 訂閱付款與 Stripe　`STEM-P4 · L · AUTH-P4 + ENT-P4`　〔ceo+eng〕　⏸ 延後
待網域、付款主體、退款／取消／發票與台灣稅務流程確認後，才接 Checkout、Customer Portal、webhook 與訂閱狀態同步；不得先做只收款不授權的半成品。

#### AUTH-P4 價格與內容方案驗證　`STEM-P4 · S · Growth-Measure-2`　〔growth+ceo〕　⏸ 延後
先用播放、完播、遊戲與通知訂閱基線驗證價值，再決定月／年方案與會員內容，不把現有月 99／年 999 對標文字視為已驗證價格。

#### Freemium + 家長端訂閱　`STEM-P4 · L · P3 閘門`　〔stem+ceo〕
免費＝基本故事 + 部分互動；會員＝無廣告、限定故事、進階 STEM 實驗、列印物全解鎖。**付費牆不出現在孩子主流程。**

#### 收費時機綁「進度／累積」　`STEM-P4 · M · 訂閱基建`　〔stem+growth+research〕
累積收聽／收藏／圖鑑解鎖／craft 完成後再推會員，非註冊當下；中斷會可惜時轉換較高。進階車款、進階 craft、列印物全解鎖可作會員差異（取代 Hey Clay 實體 code 內購）。

#### 訂閱價格帶驗證　`STEM-P4 · S · 營運`　〔stem+growth〕
對標台灣已驗證 **月 99／年 999**；內容節奏靠 Apple 同步新集 + 會員限定互動模組。

#### 持續新鮮內容管線　`STEM-P4 · 持續 · 既有 sync`　〔stem+eng〕
每季 1–2 個新 STEM 小遊戲或互動故事功能；依 P1 留存數據排優先序。

---

## 路線圖（單一優先序總表）

| 期 | 主題 | 條目 |
|----|------|------|
| **P0** 地基 + 第一印象 | 看起來完整、被搜尋到 | 首頁渲染修復 · 正式網域 · sitemap/robots（含 `/games`、`/legal`）· JSON-LD · DESIGN.md 同步 · 首屏精簡 |
| **P1** 訂閱轉換 + 分享 | 「沒看到訂閱」消失、可被轉發 | ~~Growth-P1a/b~~ `eafe30a` · ~~ConnectHub 文案/排序~~ · ~~每集分享鈕~~ · 試聽橋接 · 入門三集 · 空狀態 · 錨點導覽 |
| **P2** 信任/合規 + 內容 | 兒童產品權重、內容變深 | ~~隱私專章 + analytics~~ · 主持人信任區 · 真實插畫 · ~~家長共讀指引試點~~ · UX-P1-3 擴充 · 新集通知說明 · 主題頁 SEO · 音檔壓縮 · ~~縮放~~/觸控/塗鴉 |
| **P3** 可靠/工程/可選 | 不掛、可回歸、加分 | 監控 · E2E CI · ESLint CI · 生圖佇列 · 車車圖鑑養成 |
| **STEM-P1→P4** 互動×STEM×商業 | 差異化與變現 | 見上表；**當務之急：結尾提問 + 完播量測** |

**相依鏈（現況修正）：** 正式網域 → sitemap/robots + JSON-LD 已完成；既有 analytics 與 `/legal#privacy` 已上線（`a844f20`）。本輪先完成音檔 origin 契約、double opt-in、播放／遊戲量測與 stable React；AUTH-P4 → ENT-P4 → BILL-P4 嚴格依序，會員付費不提前混入免費流程。

**已備齊（勿重做）：** 全部故事頁、全螢幕播放器、每集落地頁 + **每集 OG 圖**（`lib/story-metadata.ts`）、**每集分享鈕**（`ShareButton`）、`/topic` 與車種 SEO 頁、RSS `/feed.xml`、`ageRange`、PWA／收藏／繼續收聽、ConnectHub（Spotify／Apple 優先 + 訂閱文案）、相關推薦、**`/games` 遊樂園**（繽紛消消樂／車車大冒險／繽紛樂園／繽紛卡丁車）、`/legal#privacy` 與版權合規、Vercel Analytics + 平台點擊事件、逐字字幕管線、角色定裝照名冊、`/characters` 公開角色頁、Apple 15 分鐘同步 + GitHub Issue 通知、**viewport 開放縮放**。

**待決策（實作前定）：** ① ~~自訂網域最終選擇（`chechepark.tw` / `checheland.tw` / 其他）~~ → **已決：https://carcarplayground.com（2026-11-17 上線）**（`NEXT_PUBLIC_SITE_URL` + `CANONICAL_SITE_URL` fallback，P0 ✅）；② ~~`parentGuide` 與 `familyActivity` 邊界~~ → 已決（[GEO-CONTENT-CONTRACT](./docs/GEO-CONTENT-CONTRACT.md)）；擴充見 UX-P1-3；③ ~~縮放（鎖 vs 家長大字模式）~~ → **已決：開放縮放**（`app/layout.tsx`，P2 ✅）；④ **現有 4 款遊樂園遊戲與 STEM 原則** — 見下方「產品決策」；⑤ **兒童拍照分享** — 是否做、如何去識別化；跨裝置圖鑑是否需帳號與家長同意（見 [RESEARCH.md](./RESEARCH.md) 風險段）。

### 產品決策：現有遊樂園 vs STEM「不計時、不競爭」

現有 4 款遊戲（繽紛消消樂、車車大冒險、繽紛樂園、繽紛卡丁車）中，block-drop／car-adventure 含 **localStorage 最佳分／生命數** 等競賽元素，與 STEM 路線「學齡前避免計時與競爭計分」不完全一致。

**建議方向（擇一或混合，實作 STEM-P2 前定案）：**

| 選項 | 說明 |
|------|------|
| **A. 分層** | 現有 4 款保留為「遊樂園經典區」；STEM-P2 新模組嚴守無計時／無排行榜 checklist |
| **B. 漸進淡化** | 保留 best 分顯示但移除生命／Game Over 壓力；大冒險改為無限續關或探索模式 |
| **C. 雙模式** | 每款加「輕鬆玩」（無分數）／「挑戰玩」（可選，預設輕鬆） |

**已決策（2026-07-16，使用者拍板）：採方案 A 分層**——現有 4 款維持「遊樂園經典區」定位（保留生命制／Game Over／最佳分；大冒險不改無限續關），卡面維持 6–12 挑戰標示；配套改善走教學示範 overlay＋kidsMode 預設 relaxed（UX-P2-1）＋GameIntro 家長提示。STEM-P2 新模組仍嚴守無計時／無排行榜 checklist。

**新遊戲預設：** 無計時、無排行榜、可隨時離開（見 STEM-P2 設計紀律）。舊遊戲是否改版依上表決策後排入 P2 或 P3。**市售 pixel 精進**（Game Kit、三星、高分）已移至 [RESEARCH.md — 四款小遊戲精進](./RESEARCH.md#2026-06-09四款小遊戲精進方案對標可市售-pixel-game)，待 STEM-P1 gate 後再解凍。


## P0 — 地基 + 第一印象

### ~~首頁集數列表渲染修復~~　`P0 · S · 無`　〔eng〕 ✅
`StoryFilter` 把整段全部故事頁包在 `<Suspense fallback="載入故事中…">`，內層用 `useSearchParams()`，Next.js 15 中此舉使該邊界退化為 client-only → **靜態 HTML 只有最新一集 + 「載入故事中…」，列表要等 JS 才出現**。這正是「看起來很簡陋」+ 首頁 SEO 空洞的根因。
**修法：** `useState` 初值改 `null`（= server 的「全部」），`vehicleParam` 只在 `useEffect` 套用，避免 hydration mismatch；移除把列表藏在 fallback 的結構。影響檔 `components/StoryFilter.tsx`；`app/page.tsx` 已傳完整 `stories`，不動。修完「首頁載入骨架」需求基本消失。

### ~~設定正式站網域 + `NEXT_PUBLIC_SITE_URL`~~　`P0 · S · 確認網域`　〔ceo〕 ✅
Vercel 設 `NEXT_PUBLIC_SITE_URL=https://正式網域`。OG／Twitter／RSS／sitemap 的絕對連結都靠它；未設時 fallback 到 `VERCEL_URL`／`localhost`。**擋住 sitemap、JSON-LD、每集分享預覽。** `app/layout.tsx` 已讀此變數。

### ~~`sitemap.xml` + `robots.txt`~~　`P0 · S · 網域`　〔ceo〕 ✅
新增 `app/sitemap.ts`（首頁、`/story/[slug]`、`/topic`、`/topic/[tag]`、`/vehicles/[vehicle]`、`/about`、**`/games` hub + 各遊戲頁**、**`/legal`**）與 `app/robots.ts`（允許爬取、指向 sitemap）。主打「每集落地頁被搜尋到」卻沒給站點地圖，這是 SEO 最低門檻。Next.js 15 原生 `MetadataRoute`；重用 `stories()`、`allTags()`、`allVehicles()`、`lib/site-url.ts`。

### ~~Podcast 結構化資料 JSON-LD~~　`P0–P1 · S · 網域`　〔ceo〕 ✅
首頁輸出 `PodcastSeries`、單集頁輸出 `PodcastEpisode`（schema.org `<script type="application/ld+json">`），欄位對應標題／日期／音檔 URL／封面，對齊 `/feed.xml`。協助 Google 理解節目與單集（豐富摘要）。建議抽 `lib/json-ld.ts` 集中產生。

### ~~同步 DESIGN.md 與實作~~　`P0 · S · 無`　〔design〕 ✅
更新 `DESIGN.md`：`--ink-soft` → `#7a7268`、背景改 `.site-backdrop` + `.site-root`、StoryFilter 塗鴉現況，且 viewport 段落已同步為「允許使用者縮放」（實作見 `app/layout.tsx`）。設計文件漂移時改版易回到舊 token。實作見 `app/globals.css`。

### ~~首屏價值主張與資訊架構精簡~~　`P0 · S–M · 無`　〔design+ceo〕 ✅
新訪客需 3 秒內懂「這不是一般 Podcast 嵌入頁，是互動繪本」。**已做：** 標頭三行 tagline + 合作/許願/留言圓鈕（見 Completed）。**剩餘：** 檢視區塊順序（Header → LatestHero → FavoritesSection → StoryFilter），避免「最新集」與列表長期重複同一集；副標清楚傳達「給誰聽、睡前幾分鐘」。

---

## P1 — 訂閱轉換 + 分享導流

### ~~ConnectHub 訂閱文案與平台排序~~　`P1 · S · 無`　〔growth〕 ✅
頁尾「訂閱收聽」已加「訂閱後，新集會自動出現在你的 Podcast App」；`lib/platforms.ts` 陣列序為 **Spotify → Apple → KKBOX → YouTube**。`components/ConnectHub.tsx`。SoundOn／RSS 已移除，勿加回。

### ~~每集分享鈕（複製連結 / LINE）~~　`P1 · S · 網域`　〔growth〕 ✅
單集頁 `ShareButton`：複製連結 + LINE 分享（`lib/share-story.ts` 組 URL）；可插 `leading` 放收藏鈕。OG 預覽圖已備齊（`lib/story-metadata.ts`）。B 戰場每則貼文固定連單集。

### Growth-P1a 單集訂閱 CTA 上移　`P1 · S · 無`　〔design〕 ✅ `eafe30a`
單集頁主 CTA（收藏／分享）下方加「訂閱收聽」區塊，視覺層級低於主按鈕但高於次要連結。見現役隊列 #2。

### Growth-P1b 首頁訂閱入口　`P1 · S · 無`　〔eng〕 ✅ `eafe30a`
Header 或 Hero 加明確「訂閱」按鈕連 `#connect`（或 `/subscribe`）。見現役隊列 #3。首段 Hero 加 `#connect` 捷徑；頂欄 SubscribeMenu 維持。

### 試聽片段 → 平台訂閱橋接　`P1 · M · 無`　〔growth〕
單集頁加 30–60 秒試聽（裁切 `public/stories/<slug>/` 預覽檔或播放器限制 `currentTime`），突出 CTA 導去平台聽完整版。社群進站者先感受聲音氣質再轉換。

### 首頁「入門三集」與本週更新　`P1 · S · 無`　〔growth〕
首頁加「第一次來？從這三集開始」精選區（`data/stories.ts` 標 `featured` 或手動 slug 列表）；最新集 Hero 旁補「本週更新」節奏文案。降低新聽眾選擇成本、建立訂閱期待。

### 首頁／篩選空狀態插畫化　`P1 · M · 素材`　〔design〕
為「載入中／篩選無結果／尚無收藏」設計吉祥物 + 一句話 + 明確下一步（換車種、聽最新一集）。純文字空狀態在兒童產品像工程預設。`app/page.tsx`、`StoryFilter`、`FavoritesSection`。

### 首頁錨點導覽（取代手機 sticky 篩選）　`P1 · S–M · 無`　〔design〕
長列表加頁內錨點／捷徑列（最新｜全部故事｜依車車）。iOS 上 StoryFilter 已改 `position: static` 避免合成破圖，犧牲吸頂；錨點補「找得到篩選」而不復活 sticky。集數 >15 優先度提高。

### 每集上線「社群貼文腳本」SOP　`P1 · S · 分享鈕定稿`　〔growth〕（營運，不寫程式）
`README.md`／`docs/` 新增每集 SOP：① 預告 ② 上線貼（官網單集 URL）③ 平台訂閱提醒 ④ 15 秒幕後再導連結。B 靠固定節奏與固定入口。

---
## P2 — 信任/合規 + 內容深化

### ~~隱私專章 + analytics 基礎事件~~　`P2 · S · 無`　〔ceo〕 ✅
`/legal#privacy` 已說明 localStorage、完播紀錄、平台點擊、Vercel Web Analytics 與第三方平台外連；`app/layout.tsx` 已掛 `<Analytics />`，平台外連走 `TrackedPlatformLink` + `trackPlatformClick`。`a844f20`
**剩餘 W27 信任收尾：** ~~許願隱私＋footer 觸控~~ ✅ `964f418`；LIST-2 email 訂閱實作時同步連回 `/legal#privacy`。

### Analytics 後續：UTM + 平台後台對照　`P2 · S–M · 量測基線`　〔ceo+growth〕
站內平台點擊事件已上線（`a844f20`）；UTM 規格與週報模板已補（`797de82`、`docs/metrics/README.md`）；待補 SoundOn show notes 回鏈與平台後台週報實記。見 [Growth-Measure-1](#growth-measure-1-成長量測)。

### 主持人信任區（Bonbon & 馬米）　`P2 · S · 照片+文案`　〔growth〕
關於頁或首頁下半加主持人小卡：照片、各一句話、節目理念（為什麼做親子車車故事）。熱門節目靠人格溫度；B 置頂貼可連同一區。家長會問「誰做的、適合我家孩子嗎」。`app/about/page.tsx`。

### 替換真實多頁插畫　`P2 · M · 授權插畫`　〔growth〕
各集 `public/stories/<slug>/` 佔位圖換成官方插畫，視需要提高 `pageCount`。真實繪本強化「看圖聽故事」睡前儀式感。`pageCount` 與 `01.jpg`～`NN.jpg` 對齊；一圖多句時 `captions` 可多於 `pageCount`（播放器重複封面）。

### ~~每集「家長共讀指引」（`parentGuide` 試點）~~　`P2 · S · 文案`　〔content+design+stem〕 ✅ `dbfe7b3`
REUSE-2 試點（ep-1/ep-5 + ShowNotes）已完成。**擴充全集：** [UX-P1-3](#兒童-ux-與親子互動稽核2026-07-11)（勿在此重開待做條目）。

### 字幕人名校對　`P2 · S/集 · 無`　〔content〕
EP1–7 已用 `large-v3` 轉錄 + 自動簡轉繁（`data/subtitles/*.json`）。**剩**：校對品牌/人名誤聽——Bonbon→寶寶、馬米→媽咪等（Whisper 無從得知），直接改側車 JSON。屬資料校對、非工程。

### 新集通知路徑（家長向白話說明）　`P2 · S · 無`　〔growth〕
訂閱區簡短說明「如何訂閱／用 App 收新集」。RSS 技術面已有，家長多不熟 RSS，需白話引導。`ConnectHub` 加一兩句 FAQ 或連關於頁錨點。

### SEO：主題與系列頁擴充　`P2 · S–M · 無`　〔growth〕
延續 `/topic/[tag]`，每主題補一句家長向導語（非僅列表）、補站內連結結構。家長依「勇氣、睡前、安全」搜尋，主題頁是長尾入口。`generateStaticParams` 與 metadata 已具備。

### GEO 營運基礎（crawler 政策／IndexNow／逐字稿／verify:geo）　`P2 · M · 無`　〔eng+growth〕　de2774b／165b44e
本輪已實作：`app/robots.ts` AI 檢索型 crawler（`OAI-SearchBot`／`ChatGPT-User`／`Claude-SearchBot`／`Claude-User`／`PerplexityBot`／`Perplexity-User`）放行、訓練型（`GPTBot`／`ClaudeBot`／`Google-Extended`／`Applebot-Extended`／`CCBot`／`Bytespider`／`meta-externalagent`）拒絕；`lib/json-ld.ts` 補 `PodcastSeries.sameAs`、`breadcrumbListJsonLd`（純 JSON-LD，無可見 UI）、`PodcastEpisode.associatedMedia` 逐字稿 MediaObject；`lib/feed.ts`／`app/feed.xml/route.ts` 補 RSS enclosure length（建置時 `generate:audio-lengths` → `data/audio-lengths.json`，route 禁止 runtime 掃 public/）；新增 `scripts/generate-indexnow-key.ts`（prebuild）＋ `scripts/submit-indexnow.ts`（sync 後 best-effort、fail-soft、`--dry-run`）＋ `.github/workflows/sync-apple-podcast.yml` 新步驟；新增 `scripts/verify-geo.ts`（`npm run verify:geo`，已入 `npm run check` 尾端）。完整營運手冊見 [docs/GEO.md](./docs/GEO.md)。
**剩餘（使用者手動）：** 每週量測記錄（GSC／Bing Webmaster／Vercel logs／AI prompt baseline 五題，見 [docs/GEO-BASELINE.md](./docs/GEO-BASELINE.md)）。
**已完成：** Google Search Console／Bing Webmaster 驗證與 sitemap 提交（2026-11-23）；`INDEXNOW_KEY`（GitHub Secret＋兩個 Vercel 專案同值，2026-11-20 設定）；`verify:geo-live` 與 IndexNow 由 `.github/workflows/live-domain.yml` 在 push `release` 後自動跑，2026-11-21 `c0af2130` 全綠。

### 壓縮 Podcast 音檔　`P2 · S · 無`　〔content〕
ffmpeg 將每集 `audio.mp3` 壓到 mono 128kbps、目標 < 5MB（現每集 5–10MB，總 50MB+）。睡前=手機弱網，載入慢。指令見 README；壓後本機聽確認音質再覆蓋。

### ~~每集專屬 FAQ（episodeFaq sidecar）~~　`P1 · M · 無`　〔content+eng〕 ✅ `165b44e`
新增 `data/episode-faqs.ts` sidecar：每集 1 題緊扣該集劇情／主題的 FAQ（非模板換名），`data/content.ts` `enrichStory()` 合併進 `Story.episodeFaq`；`lib/story-geo.ts` `storyFaqs()` 有值時放最前面，其餘 3 題通用 FAQ 順序不變（可見區＝FAQPage JSON-LD 同一份資料）；有則附 1 行到 `llms-full`。契約補進 [docs/GEO-CONTENT-CONTRACT.md](./docs/GEO-CONTENT-CONTRACT.md#episodefaq已上線)。目前 `getStories()` 23 集**全數覆蓋**（`episodeFaqCoverage()`／`verify:geo` 摘要「Unique episode FAQ coverage」皆 23/23，2026-07-29 覆核）；`verify:geo` 對 FAQ 缺漏／多餘 slug 會 fail，不得逐字重複 `familyActivity`／`reflectionPrompt`／`parentGuide`（`hasDuplicateGuideText` 迴歸測試）。測試：`data/episode-faqs.test.ts`、`lib/story-geo.test.ts`、`scripts/generate-llms-full.test.ts`。**待補齊：** 無（全數覆蓋）；新增集數時若暫無空寫優質題目，寧可留白，缺漏 slug 補在本行下次更新。

## 待議：主持人／創作者實體強化

> **狀態：待議** — 以下**非**已核准工項；正式上線前再決定是否實作。**本階段不實作 Person JSON-LD／主持人照片／社群 sameAs。**

- 討論馬米的公開定位：創作者、編劇、主持人、製作人
- 討論 Bonbon 的公開定位與兒童隱私邊界
- 評估 About 頁創作者介紹
- 評估 Person JSON-LD 固定 `@id`
- 評估 creator／author／contributor 的分工
- 評估創作者社群 sameAs
- 正式上線前再決定是否實作

### ~~家長放大閱讀（viewport 縮放）~~　`P2 · S · 產品決策`　〔design〕 ✅
**已決並實作：** `app/layout.tsx` 移除 `maximumScale`／`userScalable: false`，開放 pinch-zoom，家長共讀可放大文字／插圖（WCAG 1.4.4）；`DESIGN.md` 已同步 viewport 原則。**剩餘（可選）：** 實機驗證 3–5 歲誤觸縮放是否影響操作；若困擾再評估「大字模式」而非重新鎖縮放。

### 篩選 chip 觸控與鍵盤順序　`P2 · S · 無`　〔design〕
實機確認車種 chip 觸控區 ≥ 44×44px；Tab 順序：主 CTA → chip 列 → 第一張故事卡。兒童/家長多觸控，鍵盤使用者需可「選車種 → 開第一集」。`StoryFilter` 已用 `<button>`，`globals.css` 有 `:focus-visible`。

### ~~StoryFilter 區塊塗鴉一致性~~　`P2 · S · DESIGN.md`　〔design〕 ✅ `306b989`
**裁決：刻意留白。** DESIGN.md v0.2 改為插畫主導＋克制 chrome；StoryFilter／LatestHero／StoryCard 無 Doodle；Footer ≤2 極淡點綴。不再補中段塗鴉。

## 車車宇宙樂園地圖（已完成 → 已封存）

> R0–R2、MAP-UX、遨遊升級、兒童易用性全文見 [archive](./docs/archive/TODOS-completed-2026-07-11.md)。MAP-ROAM-2～5 已入主線（`3166cc5`、`503ad8b`）。

**紅線（勿動）：** `useMapCamera`／`ZoneSheet` 核心、zones 座標、zone-art-tile 契約、地圖固定淺色場景。

---

## P3 — 可靠 / 工程 / 可選

### 錯誤／上線監控　`P3 · S · 無`　〔ceo〕
接輕量 client error 上報（Sentry free / Vercel）+ uptime（UptimeRobot），至少涵蓋首頁與一個播放頁。站掛了、播放器某機型崩了要有人知道。純 SSG，client error 為主要風險（播放器、iOS 合成破圖回歸）。

### Playwright E2E CI 接入 + 擴充　`P3 · M · 無`　〔eng〕　✅ `99cf197`
`.github/workflows/ci.yml` 的 `e2e-child-path` 跑 `npm run test:e2e:ci`（smoke／a11y／宇宙地圖／遊戲／訂閱／`e2e/child-ux.spec.ts`）。視覺回歸仍不進 CI。**未改** Apple sync workflow。GitHub required merge check 名稱維持 `build-and-public-e2e`（public suite）。

### ESLint CI 設定　`P3 · S · 無`　〔eng〕
`next lint` 改非互動設定（`eslint.config.mjs` + `@next/eslint-plugin-next`）以接 CI。目前會跳首次設定精靈，無法在 CI 用。

### 車車圖鑑養成（疊加於已上線 `/characters`）　`P3 · M · craft / 進度規格`　〔ceo+research+stem〕
`/characters` SEO 角色頁與 JSON-LD 已上線（`f3687e0`），角色資料讀 `data/characters.json`，故事頁也已可連到角色錨點。不要再另開「新頁 `/characters`」任務；剩餘產品工作併入 STEM-P3 車庫養成：聽完／完成 craft 後以 localStorage 解鎖角色或車款、補一句中文個性文案、決定灰階/問號/貼紙呈現。

### 成長與商業（依階段）　`P3 · L · 營運階段`　〔growth〕
逐步把官網從「連結集合」變「成長與變現中樞」：贊助 landing、周邊／活動、多語等。親子 IP 可先不做電商。**訂閱與 freemium 細節見 STEM-P4，勿在 P1 互動驗證前上付費牆。**

### ~~同步後生圖通知（GitHub Issue）~~　`P2 · S · 新集偵測`　〔eng+ops〕 ✅
GHA 同步新集並 push 成功後，`scripts/sync-alert.ts notify-live` 會開 `[illustrate] 新集待生圖：ep-N` Issue（標籤 `illustration`，可 assign／@mention 觸發 GitHub App 手機通知）；失敗與 RSS stale 也走 GitHub Issue 告警。`113680a`

**缺口已補（本機繞過 Actions 漏通知）：** 本機 `npm run sync:apple` push 後另跑 `npm run sync:notify`（同一 `notify-live` 路徑，讀 `.cache/sync-run-report.json` 開／去重 Issue）；可選 `npm run sync:notify:reconcile` 補漏（≤3 筆、跳過已存在 open/closed 同標題單）；`SYNC_ALERT_DRY_RUN=1` 預覽、`--strict` 讓本機失敗可非 0；`dryRun`／逾 24h stale report 拒絕開單。GHA workflow 未變動。詳見 README「同步通知」。`9586153`

**同一集不再連開兩張：** 看門狗在第一次 sync 等待窗內（預設 8h，yaml `STALE_HOURS=3` 不提早開單）靜默；若已開 `sync-stale-rss`，上站後 `notify-live` 把**同一張**改成待生圖 checklist，不另開第二張、不加第二次 @mention。workflow YAML 未改。

### ~~同步 commit 訊息帶生圖提示~~　`P2 · S · 無`　〔eng+ops〕 ✅
GHA commit body 已由 `scripts/post-sync-notify.ts` 產生，列出本輪新 slug、字幕狀態、`npm run illustrate -- ep-N` 與完整生圖 checklist。`95ba69a`

### 生圖佇列 `data/illustration-queue.json`　`P3 · S · 通知基建`　〔eng+ops〕　✅ `3a0176f`

機器可讀 overlay：`{ slug, ep, syncedAt, subtitleReady, status }`。Studio `/studio` 以 **catalog `pageCount` 為準** 列出待生圖（MVP 單圖），overlay 保留 `syncedAt`。`illustrationStatus` 由 `pageCount` 衍生（不掛上 `Story`，以免進 JSON-LD／RSS）。

寫入點：**本機** `npm run sync:notify`（GHA／vitest／dry-run 不寫檔，避免動 Apple sync `git add` 白名單）、`illustrate --approve` 標 `approved`。**未改** `scripts/sync-apple-podcast.ts` 與 sync workflow。不自動生圖、CI 不放 OpenAI key。

### Game Kit 歷史路線（Phase 0–8） ✅

Phase 0–8 的探索已完成並在 2026-06-25 收斂。現行架構只保留四款已出貨遊戲真正使用的能力：

- `lib/gamekit/adapter.ts` + `lib/gamekit/host/GameHost.tsx`：統一生命週期（遷移中，見上表）
- `lib/gamekit/react/`：React hooks 與觸控控制
- `lib/gamekit/runtime/`：loop、輸入、渲染、音訊、juice、程序圖塊
- `lib/gamekit/progress/`：設定、存檔 migration、獎牌與 session
- `lib/gamekit/games/`：大冒險關卡、各遊戲 Adapter、Candy Kart bridge

舊 Phase scaffolding（state machine、scene、pool、abilities、tilemap、Tiled loader、sprite adapter）已移除。歷史變更見 [CHANGELOG.md](./CHANGELOG.md)，現行規範見 [GAMEKIT-ART-BIBLE.md](./docs/GAMEKIT-ART-BIBLE.md)／[GAMEKIT-ADAPTER.md](./docs/GAMEKIT-ADAPTER.md)。

### ~~車車卡丁車 Kart P0 — Scaffold~~　`P3 · M · 無`　〔eng〕 ✅
`kart-game/`（Vite+TS+Three）：固定步進、kinematic 方塊車、spline 練習道、跟隨相機、HUD；`npm run build:kart` → `public/kart/`；`/games/kart` iframe 嵌入。

### ❄️ FROZEN — 待 STEM-P1 Gate 之後｜四款 pixel 精進

> **玩法凍結：** 下列精進、kart P1–P6、多人功能暫不實作。canon 四款維持現況。

### ① 車車吃星星精進　`已移除 · car-star`　〔eng+design〕
（遊戲已下架；歷史規格僅供對照。）

### ② 繽紛方塊精進　`P3 · M · Game Kit Phase 2`　〔eng+design〕 ❄️ FROZEN
像素方塊皮膚、Marathon/Sprint/Ultra/**兒童模式**（慢速、不會輸）、消行音畫 juice（依音階奏音）、T-spin/combo 計分（挑戰模式）。

### ③ 車車大冒險精進　`P3 · L · Game Kit + Tiled`　〔eng+design〕 ❄️ FROZEN
Tiled 關卡管線、6–10 關+世界地圖、檢查點、多敵人類型、視差背景、boss 關。

### ④ 溫柔任務（car-mission）精進　`已移除 · car-mission`　〔eng+design〕
（遊戲已下架；歷史規格僅供對照。）

### kart P1–P6、多人　`❄️ FROZEN — 待 STEM-P1 Gate 之後`

### ~~遊樂園 hub 世界地圖化~~　`P3 · M · Phase 6 meta`　〔design+eng〕 ✅
`/games` 新增 `GamesWorldMap`（星星、三星、車庫、貼紙簿、各款最佳）；保留遊戲卡片入口。

---
## 營運管線：SoundOn／Apple 同步 × 生圖

> **關係：** SoundOn 上架 → Apple Podcasts RSS（SoundOn 託管 feed）→ `npm run sync:apple`（GHA 每 15 分或手動）→ 站上 **MVP**（單封面）→ **人工**生圖 → 完整繪本版。官網與 SoundOn **不直連**；只讀 Apple 公開 RSS。詳見 [README — Apple Podcasts 自動同步](./README.md#apple-podcasts-自動同步)。

### 觸發來源

| 來源 | 準時性 | 用途 |
|------|--------|------|
| `repository_dispatch`（外部 cron 打 API） | 準時 | 主要定時（cron-job.org 等） |
| `schedule`（GitHub cron `*/15`） | best-effort，常延遲 | 後備 |
| `workflow_dispatch` | 即時 | SoundOn 上架後手動 Run |

### Phase 1 — CI 自動（GHA，已實作）

| # | 項目 | 產出 | 備註 |
|---|------|------|------|
| 1 | Checkout + `npm ci` | — | Node 22 |
| 2 | Whisper 安裝（ffmpeg + large-v3） | `models/ggml-large-v3.bin` | 快取 ~3GB |
| 3 | iTunes Lookup → RSS | SoundOn 託管 feed URL | 無 API key |
| 4 | 解析 RSS、比對 `seenGuids` | — | 每輪最多 **3 集**新集 |
| 5 | 更新既有集 metadata | title／date／duration／summary | 不重下載音檔 |
| 6 | 下載新集音檔 | `public/stories/ep-N/audio.mp3` | 上限 50MB |
| 7 | 下載 Apple 封面 | `01.jpg` | 單圖 MVP |
| 8 | Whisper 轉錄 | `data/subtitles/ep-N.json` | 草稿，需人名校對 |
| 9 | 寫入 metadata | `data/apple-synced.json` | `pageCount: 1` |
| 10 | 更新狀態 | `data/apple-sync-state.json` | guid 對照 |
| 11 | 車種／標籤推斷 | vehicle、tags | 關鍵字或「其他」 |
| 11b | **找車車索引** | `data/browse-index.json` | 新車種 emoji、新主題 symbol；`npm run verify:browse-index` |
| 11c | **catalog sidecar** | `story-zones`／`reflection-prompts`／`story-dates` | 缺 key 才 upsert；解除完備測試擋 push |
| 12 | 字幕 backfill | 缺字幕的舊集補轉 | 同 run 內 |
| 12b | 簡轉繁 + 幻覺過濾 | `relocalizeSidecars` | 同 run 內 |
| 12c | **字幕自動 `--fix`** | 本輪新集／新轉錄 `ep-N` 品牌名修正 | 不 `--mark`；report 寫入 `proofreadAutoFixed` |
| 12d | **封面 blur** | `data/story-image-blurs.json` | 只補缺的封面；GHA 在 `npm test` 前再跑一次（#251） |
| 13 | `npm test` + `npm run build` | — | 有變更才跑 |
| 14 | Commit + push `main` | Vercel 部署 MVP | 見下方 commit 範圍 |
| 15 | **生圖通知** | GitHub Issue | 已實作：push 成功後開 `[illustrate]` Issue（`113680a`） |

**GHA 目前 `git add` 範圍：** `data/apple-synced.json`、`data/apple-sync-state.json`、`data/browse-index.json`、`public/stories/`、`data/subtitles/`、`data/story-zones.ts`、`data/reflection-prompts.ts`、`data/story-dates.ts`、`data/episode-faqs.ts`、`data/audio-lengths.json`、`data/story-image-blurs.json`。

**GHA 不會碰：** `public/.illustrate-staging/`、`data/apple-sync.defaults.json`（approve 寫入 overrides）、`data/characters.json`、`data/scenes/` — 生圖產物需**人工 commit**。

> **根因備註（#46，2026-07-15）：** 先前 sync 已成功下載／轉錄 ep-19，但 `npm test` 因缺 zone／reflection／dates 三 sidecar 失敗而永不 push。現改由 `scripts/lib/sync-catalog-sidecars.ts` 在新集寫入時自動 upsert，並納入上列 `git add`。
>
> **根因備註（#251，2026-10-21）：** PR #249 起 `lib/story-image-blur.test.ts` 要求每一集封面都有 blur。新集寫入目錄後尚未產生 blur，`npm test` 在 commit 前失敗，集數永不 push。現由 sync 與 workflow 在單測前補 `data/story-image-blurs.json`，並列入 `git add`。

### Phase 2 — 同步後人工（生圖前）

| # | 項目 | 負責 |
|---|------|------|
| 16 | 收到 GitHub Issue 通知 | 維護者 |
| 17 | 抽查站上 MVP | `/story/ep-N` 能播、封面正確 |
| 18 | 最終校稿 + `--mark` | GHA 已跑 `--fix`；人工抽查後 `npm run proofread:subtitles -- ep-N --mark`（[SUBTITLE-PROOFREAD.md](./docs/SUBTITLE-PROOFREAD.md)） |
| 18b | 覆寫反思 stub＋確認 zone | sync 寫入的 MVP stub／推斷 zone；改寫 `reflection-prompts.ts`、必要時改 `story-zones.ts` |
| 19 | 確認車種／標籤 | `apple-sync.defaults.json` overrides；必要時手動補 `data/browse-index.json` patterns |
| 20 | （可選）`npm run font:subset` | 新摘要有生僻字時 |

### Phase 3 — 生圖管線（本機，需 `OPENAI_API_KEY`）

| # | 指令／步驟 | 產出 |
|---|-----------|------|
| 21 | `npm run illustrate -- ep-N --segment-only` | `data/scenes/ep-N.json` |
| 22 | `npm run illustrate -- ep-N` | staging 圖 + `contact.html` |
| 23 | 審圖 | 逐幕檢查走樣／角色 |
| 24 | `--scene N`／`--char 名` | 單張重抽（可選） |
| 25 | `npm run illustrate -- ep-N --approve` | `02.jpg`～`NN.jpg` + `pageCount` + `captionTimes` + `captions` |
| 26 | `npm run verify:episodes` | 對照 ep-9／ep-10 標準（見 [docs/EPISODE-WORKFLOW.md](./docs/EPISODE-WORKFLOW.md)） |
| 27 | `npm run sync:apple && npm run build` | overrides 併入 synced |
| 28 | Commit + push | 含 `public/stories/`、`defaults`、`characters`、`scenes` |
| 29 | 關 Issue／清佇列 | 標記生圖完成 |

詳見 [README — 每集劇情插圖自動生成](./README.md#每集劇情插圖自動生成npm-run-illustrate)。

### Phase 4 — 營運（可選）

| # | 項目 |
|---|------|
| 29b | **YouTube 整集 mp4** | `npm run export:video -- ep-N` → Studio 手動上傳（[VIDEO-EXPORT.md](./docs/VIDEO-EXPORT.md)） |
| 30 | Threads／IG 貼文（單集 URL + OG） |
| 31 | 平台訂閱提醒 |
| 32 | 家長向新集說明（見 P2「新集通知路徑」） |

### 端到端時序（一集新故事）

```
T+0     SoundOn 上架
T+15m   外部 cron → GHA sync
T+20m   ep-N MVP 上線（1 封面 + 字幕草稿 + GHA 自動 --fix）
T+20m   GitHub Issue：「請生圖 ep-N」
T+1d    最終校稿 → --mark → illustrate → 審圖 → approve
T+1d    push 完整繪本版
T+2d    社群貼文（B 戰場）
```

### 生圖通知方案（實作優先序）

| 期 | 方案 | 說明 |
|----|------|------|
| **一期** | D commit 訊息強化 + A GitHub Issue | 已實作，零／低依賴，可追蹤 checklist |
| **二期** | C `illustration-queue.json` + Studio 顯示 | ✅ `3a0176f`（機器可讀 overlay + `/studio`；不自動生圖） |

**已砍：** 外部 webhook 即時推播。LINE 舊推播服務已於 2025-03-31 終止；現行 GitHub Issue + GitHub App 手機通知已足夠，不再新增 secret 或 webhook 維護面。

**GitHub Issue 範本（一期）：**

```markdown
## 新集待生圖：ep-N

- 同步：{ISO 時間} · 觸發：Apple RSS（SoundOn）
- 狀態：MVP 已上線（pageCount=1），待多頁插圖

### Checklist
- [x] GHA 已自動 proofread --fix（Bonbon／馬米等品牌名）
- [ ] 最終校稿 `data/subtitles/ep-N.json` → `npm run proofread:subtitles -- ep-N --mark`
- [ ] npm run illustrate -- ep-N --segment-only
- [ ] OPENAI_API_KEY=... npm run illustrate -- ep-N
- [ ] 審 public/.illustrate-staging/ep-N/contact.html
- [ ] npm run illustrate -- ep-N --approve
- [ ] npm run sync:apple && npm run build → commit push
```

### ep-18 上架進度（2026-07-07）

| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 189 句；噗噗豬／飄飄河／靛紫／鞦韆；刪除 Whisper 幻覺段；補收尾反思台詞 → `3cbb28d` |
| `illustrate --segment-only` → 生圖 → `--approve` | ✅ | 18 幕全幕繪本；場景手修 ep-16/17 標準；`verify:episodes` 全過 → `7d85fd3` |

### ep-19 上架進度（2026-07-15）

| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 115 句；重轉錄補齊 0–120s；刪幻覺／重複；`_proofread/ep-19.json` |
| `illustrate --segment-only` → 生圖 → `--approve` | ✅ | 17 幕全幕繪本；定裝手修；幕 6／7 改單純相撞（多多無車門）；`verify:episodes` 全過 → `0dd9705` |

### ep-22 上架進度（2026-07-24）

| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 184→180 句；刪「我叫Bonbon」幻覺；海龜老師暖暖／挖土機東東／笑話呢／又驚又喜；補「三號是誰」→ `_proofread/ep-22.json` |
| `illustrate --segment-only` → 生圖 → `--approve` | ✅ | 24 幕全幕繪本；車無手／#4#5 單臉／#11–12 多多不在台；見本 commit |

### ep-23 上架進度（2026-07-30）

| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 167 句；補開場「車車遊樂園」；再到／速限／勿拉長／蘭陽平原；刪幻覺句 → `_proofread/ep-23.json` |
| 定裝照 | ✅ | 小紅賽車的爸爸（俏皮翹鬍子在車前臉、號碼 1）；小紅 alsoIn +ep-23 |
| `illustrate --segment-only` → 生圖 → `--approve` | ✅ | 26 幕全幕繪本；禁手；定裝對齊；23／24 頁序對調 → `6d9012b` |

### ep-24 上架進度（2026-08-09）

| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 134→133 句；整集重轉錄補尾段；刪害羞重複句／「第一次發現」；修找找看／她／語病 → `_proofread/ep-24.json` → `0c4ccf6` |
| 定裝照（年齡變體） | ✅ | hero isolate：小紅賽車年幼版（青綠奶嘴）、小紅賽車的爸爸年輕版（正面翹鬍子）；年輕爸審後重抽 → `0c4ccf6` |
| `illustrate --segment-only` → 生圖 → `--approve` | ✅ | 19 幕全幕繪本；分齡定裝（回憶年幼／年輕爸、當下現在版）；#15–17 爸臉 FACE LOCK 重抽；keepCover 01 → `79ca151` |

### ep-21 上架進度（2026-07-29）

| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 132 句；彭彭→Bonbon、芝芝→知知；補開場「車車遊樂園」；修「上的車／出車／到鄉去／我還以為人家在開車」→ `_proofread/ep-21.json` |
| 定裝照 | ✅ | 自動駕駛計程車知知（ep-21 hero 隔離）；與 ep-3 黃色計程車分離 |
| `illustrate --segment-only` → 生圖 → `--approve` | ✅ | 18 幕全幕繪本；知知白車定裝；禁手；審後重抽 #2／6／8–11／12–14／17–18；見本 commit |

### ep-20 上架進度（2026-07-18）


| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 137 句；阿妮→阿尼、觀景台／TOMICA／玩完；`_proofread/ep-20.json` |
| 定裝照 | ✅ | 水泥車阿尼（封面 ref）；吊車阿公別名→吊車老爺爺；東東 alsoIn |
| `illustrate` → 審圖 → `--approve` | ✅ | 18 幕全幕繪本；重抽 06／11／14／15／18（去手臂、彩虹 101）；`verify:episodes` 全過 → `0e352f9` |

### ep-28 上架進度（2026-09-03）

| 步驟 | 狀態 | 備註 |
|------|------|------|
| 字幕校對 + `--mark` | ✅ | 131→130 句；刪英文幻覺；蹦蹦→Bonbon、吃吃→車車遊樂園、想象力→想像力、畫得、嗨 我是 Bonbon → `_proofread/ep-28.json` → 見本 commit |
| `illustrate --segment-only` | ✅ 手切 | OpenAI 429 改手寫 17 幕；`金龜車小紅豆` coverPage 1（≠小紅賽車）；爸爸不進 newCharacters → 見本 commit |
| 生圖 → `--approve` | 📋 | 須另文字准許；帳戶額度須先補上 |

### 現況缺口（勿忘）

- 同步與 `illustrate` 以 catalog `pageCount` + `data/illustration-queue.json` overlay 對齊；GHA sync **不寫**佇列檔（不動 workflow 白名單）。本機 `sync:notify`／`--approve` 才寫入。
- `illustrationStatus` 由 `pageCount` 衍生（`awaiting-illustrate`／`approved`），見 `data/illustration-queue.ts`。
- CI **不放** `OPENAI_API_KEY`；生圖永遠本機手動 + 人工審圖（設計如此）。

---

## 延後（現階段不優先）

| 項目 | 原因 |
|------|------|
| ~~Email 電子報~~ / 會員 | **名單收集已升級為主動任務**（見 [名單收集 × 內容再利用](#名單收集--內容再利用2026-07-03-品牌盤點) LIST-2：僅收名單不寄信）；**正式會員制見 STEM-P4** |
| 著色頁／活動單 PDF | **已納入 STEM-P3 列印物**；線上著色本 `/games/coloring-book` 已另開（與 PDF 分開） |
| 部落格長文 SEO | 初期單集頁 + 平台關鍵字效益較直接 |
| 網站內 RSS 播放器 | 訂閱導向 Spotify／Apple 即可 |
| Service Worker 離線快取 | 弱網需求成立但 MP3 快取容量／更新策略風險高；P1–P2 先做信任、訂閱與量測 |
| ~~睡前模式／季節主題皮~~ | **已完成夜晚模式＋跟隨系統**（見 Completed）；季節主題皮仍延後 |
| 全站 redesign／換字體 | 字型維持 Baloo＋huninn；chrome 已依 Apple 原則升級（2026-07-17），不做 SF Pro／成人產品換皮 |
| 首頁 3 欄 icon 功能介紹 | 違反 AI slop 黑名單，與品牌不符 |
| 首頁列表「大圖單欄」模式 | 需先確認主攻 3–5 歲與實際瀏覽行為；現左圖右文在 5+ 較合適，非本季主戰場 |
| 四款 pixel 精進 | 已移至 [RESEARCH.md — 四款小遊戲精進](./RESEARCH.md#2026-06-09四款小遊戲精進方案對標可市售-pixel-game)；玩法與美術升級全部 ❄️ FROZEN，待 STEM-P1 gate 後再排 |
| iOS sticky 篩選列復活 | 除非有 fixed 複製列方案且通過 iOS 26 實機 |
| 兒童照片上傳／分享手作作品 | COPPA／兒童隱私風險高；見 [RESEARCH.md](./RESEARCH.md) 待確認；可先只做本機「完成」勾選不傳圖 |

---

## 車車宇宙樂園地圖改善（資產／互動／許願／埋點）　`feature · M · /adventures`　〔eng+design〕

> **Gate：** 已核可並完成實作（2026-07-02）。

| Task | 狀態 | 主要產出 | Commit hash |
|------|------|----------|-------------|
| task-1 資產減重 WebP | 完成 | `optimize:adventures`、島 tile `<picture>`、SVG 海面 WebP 偵測 | `a527411` |
| task-2 鎖島微互動 | 完成 | 果凍晃動 + `playSfx(tap)` + 狀態泡泡 | `9eab5fd` |
| task-3 許願表單 + API | 完成 | `POST /api/zone-wish`、Neon schema、`ZoneWishForm` | `8a490c7` |
| task-4 埋點 | 完成 | `universe_zone_tap` 等四事件 | `5673f19` |
| task-5 深連結 | 完成 | `/adventures?zone=dino` + `router.replace` | `5673f19` |
| task-6 收尾 | 完成 | 本段 + 首屏傳輸對照 | `d54453d` |

### 首屏傳輸量（spec 定義：car-park@DPR + sea + 遠景 1x + map roamers）

| 資產 | PNG（改前） | WebP（改後） |
|------|------------|-------------|
| sea | 1952 KB | 56 KB |
| car-park@2x | 287 KB | 46 KB |
| far-island-a + b（1x） | 212 KB | 19 KB |
| xiao-hong + duo-duo | 67 KB | 67 KB（已有） |
| **合計** | **~2518 KB** | **~188 KB** |

### Vercel 後台 env

| 變數 | 用途 |
|------|------|
| `DATABASE_URL` | Neon Postgres（未設時許願表單降級 mailto） |

Migration：`scripts/migrations/001_zone_wishes.sql`

---

## 注意力鉤子三件套（familyActivity / 故事許願 / 集數↔地圖）　`feature · M · feat/attention-hooks`　〔eng+growth〕

> **Gate：** 已核可（plan-first）。分支 `feat/attention-hooks`；每 Task 獨立 commit，前綴 `feat(hooks):`。

| Task | 狀態 | 主要產出 | 驗證 | Commit hash |
|------|------|----------|------|-------------|
| HOOKS-1 familyActivity 三通路 | 完成 | `data/family-activities.ts` sidecar、`FamilyActivityCard`、RSS／FAQPage JSON-LD／llms-full 附加 | `npm test` + `npm run build` 全綠 | `ef1795e` |
| HOOKS-2 故事許願類型 | 完成 | `002_zone_wishes_category_message.sql`、表單 segmented control、`wish_submitted` 事件 | migration 冪等；無 DB 降級 | `d9524c3` |
| HOOKS-3 集數↔地圖互連 | 完成 | `data/story-zones.ts`、`getStoriesByZone`、`ZoneBadge`、ZoneSheet 故事清單、RSS 地圖深連結 | 雙向連結；首屏 bundle 不增重 | `2893e96` |

### 手動步驟（HOOKS-2 上線後）

- Neon：`psql "$DATABASE_URL" -f scripts/migrations/002_zone_wishes_category_message.sql`
- Vercel：沿用既有 `DATABASE_URL`，無新 env

---
## Completed（已歸檔）

- [docs/archive/TODOS-completed-2026-07-11.md](./docs/archive/TODOS-completed-2026-07-11.md)
- [docs/archive/TODOS-completed-2026-07-04.md](./docs/archive/TODOS-completed-2026-07-04.md)
