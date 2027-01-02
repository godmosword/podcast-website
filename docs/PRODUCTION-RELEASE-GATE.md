# Production Release Gate

這份文件是全站（遊戲之外）正式上線的操作契約。遊戲 baseline 維持既有
`e2e/smoke.spec.ts`、`e2e/a11y.spec.ts` 與遊戲專用測試；本 gate 只跑獨立的
public suite。

## Repository checks

CI 的 required check 名稱是：

- `quality`：production dependency audit、lint、typecheck、Vitest
- `build-and-public-e2e`：production build、public smoke、public axe

另有 `e2e-child-path`（`npm run test:e2e:ci`）會在 PR／`main` 跑兒童主路徑 Playwright；
**不是** ruleset required check 名稱。視覺回歸不進 CI。

public suite 包含首頁、故事、主題、角色、家長頁、訂閱、法律頁、故事播放、地圖入口，
以及 branded 404 與 mobile viewport。它只把未處理 `pageerror`、同源 4xx/5xx resource
與明確頁面錯誤當成 blocking signal；analytics warning 不會單獨擋版。

PR／`main` 另跑 `e2e-child-path`（smoke、axe 兒童路徑、宇宙地圖、遊戲頁、訂閱、
UX-P1-5 觸控）。這份 job **不是** GitHub ruleset `protect-main-web` 目前列出的
required check 名稱；合併阻擋仍以 `quality`／`build-and-public-e2e`／`Vercel` 為準。

`components/for-parents/PlayMap.test.tsx` 是 53 個 jsdom 互動測試的長跑回歸，獨立用
`npm run test:play-map` 執行（fork、single worker），不把它的 Vitest worker RPC
timeout 混進 required quality check；地圖 public smoke/a11y 仍在 required public suite。

## GitHub ruleset / Vercel 外部設定

目前 GitHub repository ruleset `protect-main-web` 已針對 `main` 啟用，要求以下三個
status checks 成功後才能 merge：

- `quality`
- `build-and-public-e2e`
- `Vercel`

這不是只存在於 YAML 的宣告：直接 push `main` 已被 GitHub `GH013` 拒絕，PR #95
及後續 PR 都在上述 checks 通過後 merge。最新 `f448a98` 的 Production deployment
及部署後 `verify-geo-live` 也都成功。

`protect-main-web` 的 bypass 目前只有 Admin 角色（`RepositoryRole` id 5）。個人倉
無法把 GitHub Actions **Integration**（app id `15368`）加進 bypass（API 422：
must be part of the ruleset source or owner organization）。把
`github-actions[bot]` 加為 `User` id `41898282` 也無法讓 `GITHUB_TOKEN` 直推
`main`（#129 重跑仍 GH013）。因此同步不再推 `main`，改推固定分支 `sync/apple`
（`force-with-lease`），開或沿用一張 squash auto-merge PR。job 不等 CI。
`GITHUB_TOKEN` 開的 PR 不會觸發 `pull_request` CI，所以另外
`workflow_dispatch` 補跑 required jobs。看門狗盯還沒合入的 sync PR，以及 RSS
有、站上還沒有的集數。無工作樹變更的排程本來就會成功並 resolve sync-failure issue。
路徑有限的 sync PR 如何只被 `sync-validate` 實質擋下、以及 Kaiyi 要在
ruleset 網頁上加這個 check 的步驟，見 [docs/SYNC-RULESET.md](./SYNC-RULESET.md)。
ruleset 不能依路徑拆 required checks，所以不要從 `protect-main-web` 拿掉
`quality`、`build-and-public-e2e` 或 `Vercel`。
已 `--mark` 的字幕側車不再跑 OpenCC 簡轉繁（避免「支持」被改成「支援」）。

GitHub ruleset 已可阻止未通過檢查的 merge；但 Vercel dashboard 的 Production
deployment protection／Ignored Build Step 不在 repository 內，仍需由 Vercel 專案
管理者確認 production deploy 是否也會等待同一組檢查。不能只用 CI YAML 推論這項
外部設定已完成。

## Post-deploy health

`.github/workflows/live-domain.yml` 在 push 到 `release` 後輪詢（`main` 只部署實驗站，要時手動執行）
`https://carcarplayground.com/build-info.json`，等正式網域換上該次 commit，才跑
`verify:geo-live --production` 與 IndexNow。不靠 Vercel 回報給 GitHub 的部署事件：
那邊的 ref 是 commit SHA、網址是單次部署的 `*.vercel.app`，官網專案也不一定建立
GitHub deployment（#338 合併後實測整個被跳過）。負責網域的分支 25 分鐘內沒換上就
失敗，通常是部署失敗，或 Vercel 回滾後關掉了正式網域的自動指派。
`.github/workflows/verify-geo-live.yml` 只剩手動入口，必須明確提供 base URL。
`--production` 會拒絕 preview origin。它檢查：

- robots、sitemap、RSS、llms、最新 transcript
- 首頁與最新故事 JSON-LD、canonical、FAQ
- branded 404、security headers、最新集主圖與音檔

不對 production 打人為 500。`app/error.tsx` 與 `app/global-error.tsx` 負責 fallback，
Sentry 負責 client/server exception 與 request error；演練應在本機或 staging 進行。

建議另設一個 uptime monitor：每 5 分鐘 GET production `/robots.txt`（預期 200、
`text/plain`），再把通知目的地（Sentry email、GitHub、或團隊既有告警通道）填入
維運清單。這是外部服務設定，不由 repository 假裝完成。

目前外部配置狀態：

- GitHub required checks：已完成並以實際拒絕 direct push／成功 merge 驗證。
- Vercel production deployment protection：尚未能由 repository 或本機 CLI 驗證。
- Sentry DSN：程式碼與 PII scrubber 已就緒（2026-12-10 O1 收緊，見下方「Sentry 開 DSN」）；
  2026-12-12 官網專案 Production 已設 DSN 並重部署（Sentry 專案 US 區、已開「不儲存 IP」），
  隱私頁同步揭露（`/legal#privacy`、`DISCLAIMER.md`，政策版本 2026-12-12）。同日瀏覽器演練
  通過（Issue `CARCARPLAYGROUND-1`：無 IP、Email、cookie、網址參數、console；事件帶城市級
  地理資訊，已補進隱私頁）。同日負責人在 Sentry 設好告警規則（alert rule `6500102`），通知寄到
  專案信箱。演練做在設告警之前，所以告警信本身還沒被演練觸發過；伺服器端演練照下方第 5 步，
  等第一筆真的伺服器錯誤或在 Preview 演練。
- Upstash Redis：production fail-closed 行為與測試已完成；Production REST URL/token
  尚未有可驗證的 repository 證據。
- Uptime monitor：尚未配置。

## Sentry 開 DSN

送出前會清掉的東西（`lib/sentry/sentry-options.ts`、`lib/sentry/sentry-redact.ts`）：

- SDK 自己收的：使用者、cookie、標頭、內文、網址參數、區域變數一律不收（`SENTRY_DATA_COLLECTION`）。
- 錯誤事件：`request` 只留去參數的網址與方法（Node 的 `env` 會放 IP，不送）；`user`、`extra` 拿掉；錯誤訊息、`mechanism.data`、log、transaction、tags 的字串去網址參數與 Email（超過 8 KB 先截）；堆疊不送區域變數、檔案網址去參數；contexts 只留裝置、執行環境、追蹤編號這幾類。
- breadcrumbs：console 整類不送；`data` 只留方法、網址、狀態與大小，網址去參數；點擊只留選擇器。
- 不在對外請求帶 `sentry-trace`／`baggage`（`tracePropagationTargets: []`）；瀏覽器與伺服器都不送單一 session（session 會帶使用者的 `did` 與 IP，而且不經過 `beforeSend`），伺服器只留請求計數。
- 回歸：`lib/sentry/sentry-client.envelope.test.ts`（jsdom）、`lib/sentry/sentry-server.envelope.test.ts`（Node）用假收件端塞金絲雀字串走一次 SDK，收到的資料裡一個都不能出現。
- 範圍限制：Email 與網址是用規則比對，只是補強，不能保證抓到所有自由文字；不要把孩子或家長填的內容寫進錯誤訊息。Replay、User Feedback、attachments 不走 `beforeSend`，目前都沒開；要開之前先補對應的假收件端測試。伺服器 HTML 會帶 `sentry-trace`／`baggage` meta（追蹤編號、環境、取樣率，沒有使用者資料），讓瀏覽器接續同一條追蹤。

開 DSN（負責人在 Vercel 官網專案 `podcast-website-official` 的 Production 環境做）：

1. 在 Sentry 建一個 Next.js 專案，拿 DSN。
2. 設 `SENTRY_DSN`、`NEXT_PUBLIC_SENTRY_DSN`（同一個 DSN 即可）、`SENTRY_ENVIRONMENT=production`。
3. 重新部署：`NEXT_PUBLIC_` 開頭的變數是 build 時寫進去的，不重 build 瀏覽器端不會送。
4. 瀏覽器演練：開官網，DevTools Console 執行 `setTimeout(() => { throw new Error("sentry-drill-client") })`，Sentry 應在一分鐘內出現一筆；點進去確認沒有 Email、網址參數、console 紀錄。
5. 伺服器演練：不對 production 打人為 500。等第一筆真的伺服器錯誤，或在 Preview 環境設同一組變數後演練。
6. 在 Sentry 設告警規則與收件人，填入維運紀錄。

## Operator checklist before release

以下項目必須由具備對應服務權限的人完成；repository 內的測試不能替代這些外部
操作。完成時請保留設定頁截圖或服務事件連結，填入團隊維運紀錄：

| Gate | 必做操作 | 完成證據 |
| --- | --- | --- |
| Vercel production protection | 確認 Production deploy 會等待 `quality`、`build-and-public-e2e`、`Vercel`；確認 Production environment 具有 canonical `NEXT_PUBLIC_SITE_URL` | Vercel protection 設定或一次失敗 PR 的阻擋紀錄 |
| Sentry | 設定 Production DSN 與 environment，建立 client/server exception、unhandled rejection 告警；確認 scrubber 不送 email、token、家庭資料、進度 | 一筆 staging/local 演練事件與告警通知 |
| Upstash | 在 Vercel Production 設定 `UPSTASH_REDIS_REST_URL`、`UPSTASH_REDIS_REST_TOKEN`；確認公開表單限流在 Redis 失敗時回 503，而非 memory fallback | Upstash key/TTL 觀測或 staging 契約測試 |
| Uptime | 每 5 分鐘 GET canonical `/robots.txt`，預期 HTTP 200 與 `text/plain`，通知送至團隊告警通道 | Monitor 設定與一次成功探測 |
| Episode content | 官網清單裡目前沒有 `subtitle-unproofread` 集；若再出現，人工校對後執行 `npm run proofread:subtitles -- <slug> --mark`，再跑 `npm run release:approve -- <slug>`：它會跑官網版 `verify:release-content`，有 blocker 就不寫清單。此列刻意維持 `<slug>` 模板、不列當下 live slug，避免 Apple sync 新集時 vitest 擋下 sync | proofread marker、approve exit 0、清單 `qualityCheck.status` 為 `passed` |
| Physical device QA | 依 `docs/GAME_PHYSICAL_DEVICE_QA.md` 在真實 iPhone、iPad 執行 Safari、旋轉、切 app、畫線、音效與 mute 檢查 | QA checklist 與裝置/OS/日期紀錄 |

P2 的 stories/play-map URL state cache 調查不列入本次 release gate；若日後實作，必須
保留 `?tag=`、`?city=`、返回鍵與 `/topic`、地圖 collection SEO，並以獨立 PR 驗證。

## API safety

訂閱、許願與確認信 endpoint 使用可信 proxy IP + Upstash Redis atomic `INCR/EXPIRE`
limiter。production 缺少 Upstash 或 Redis 失敗時 fail-closed，回 503；429 回
`Retry-After`。email 另有 15 分鐘 cooldown，confirm redirect 使用 `Cache-Control:
no-store`。不要把 email、token、家庭儀表板或故事進度送進 Sentry。

本機驗證：

```sh
npm run lint
npm run audit:production
npm run typecheck
npm test
npm run verify:episodes
SITE_EDITION=official npm run verify:release-content   # 只看官網清單裡的集；不帶 SITE_EDITION 會連還沒上官網的新集一起檢查（新集未 --mark 或未歸主題會列為 blocker）
npm run build
npm run verify:official-build   # 在暫時目錄 build 官網版，確認英文版產物和 EN_OFFICIAL_ENABLED 一致；CI 也會跑
PW_REUSE_SERVER=1 npm run test:e2e:public
PW_REUSE_SERVER=1 npm run test:e2e:ci   # 兒童主路徑；非 ruleset required check
# 官網只上發行清單裡的集數：一定要帶 SITE_EDITION=official，否則會去找還沒發行的新集
SITE_EDITION=official NEXT_PUBLIC_SITE_URL=https://carcarplayground.com \
  npm run verify:geo-live -- --base-url=https://carcarplayground.com --production
```

## 官網網域

2026-11-21 起，`carcarplayground.com`（含 www）掛在官網專案 `podcast-website-official`，追 `release`。舊專案 `podcast-website` 追 `main`，是 `SITE_EDITION=lab` 的實驗站。

官網專案：Production Branch `release`，build command `npm run build:official`，環境變數 `SITE_EDITION=official`、`NEXT_PUBLIC_SITE_URL=https://carcarplayground.com`、`INDEXNOW_KEY`（與 GitHub Secret 同值）。實驗站：`SITE_EDITION=lab`、`NEXT_PUBLIC_SITE_URL=https://podcast-website-mu.vercel.app`。官網專案固定的 `podcast-website-official.vercel.app` 整站 308 轉到正式網域（`lib/redirects/official-alias-redirects.ts`，避免被收錄成重複內容）。實驗站固定網址 `podcast-website-mu.vercel.app` 同樣 308 到正式網域的同一路徑（`lib/redirects/lab-production-redirects.ts`）；`/studio`、`/api`、`/sw.js` 與還沒進發行清單的內容不轉。要看實驗站或繞過正式網域檢查，改用該次部署的獨立網址，或非 production 分支的預覽網址。308 會被瀏覽器長期快取：就算回滾這條規則，去過的瀏覽器仍會被帶到正式網域，檢查時改用無痕視窗或單次部署網址。ruleset `official-release` 只讓管理員建立或更新 `release`；每 15 分鐘的 sync 只更新 `main`。

發行時只把 `release` 快轉到 `main` 上已經驗過的 commit。推 `release` 之後，`live-domain` 會等網域換上該次 commit，再跑 `verify:geo-live --production` 與 IndexNow；25 分鐘內沒換上就失敗。

### 官網鏡像

Vercel Hobby 整個 team 每 24 小時最多 100 次部署，「Canceled by Ignored Build Step」也算一次。官網專案連本 repo 時，推任何分支都會多一次被略過的部署；2027-01-02 發行 #539 就因此被擋下。

`.github/workflows/mirror-official.yml` 在推 `release` 後，把同一個 commit 同步到公開 repo `godmosword/podcast-website-release`。那邊只有 `release` 一個分支，Actions 是關的，不要在那裡改東西。推送用的金鑰放在 environment `official-mirror`，只有 `release` 分支讀得到。

官網專案目前還連本 repo。改連鏡像由負責人在 Vercel 做：

1. 先確認鏡像的 `release` 和本 repo 是同一個 commit，並記下 Ignored Build Step 的規則與環境變數名稱。
2. Settings → Git 改連 `podcast-website-release`；Settings → Environments → Production → Branch Tracking 確認是 `release`。
3. 在 `podcast-website-official` 按 Create Deployment，選 `release`；看 `/build-info.json` 換成新部署，再手動跑一次 `live-domain`。

- 同步失敗：官網停在舊版，`live-domain` 會逾時。重跑 `mirror-official`。
- 部署被額度擋下（`Deployment rate limited`）：不會自動補。額度恢復後，在官網專案按 Create Deployment 選 `release`。
- 退回原本的做法：在 Vercel 改連回本 repo，確認 Production Branch 是 `release`。

切站時遇過的狀況：

- Instant Rollback 之後，Vercel 不會把新部署自動指到網域，要 Undo Rollback 或手動 Promote。`live-domain` 逾時，先查這個。
- Production Branch 沒設成 `release` 時，推 `release` 只會產生 Preview。
- 只做在 `release` 上的 commit（例如測試用的空 commit）要讓 `main` 快轉跟上，否則下次 `release` 沒辦法快轉。
- 移網域不會產生 push。之後若再搬網域，要到 Actions 對負責的分支手動跑一次 `live-domain`。
- 兩邊都沒有正式資料庫與寄信，表單回 `available:false`。切站時這一關以「兩邊狀態一致」視為通過；之後要開放，先決定接哪個專案並另外驗證。

`verify:episodes` 的 warning 不等於 release blocker：Apple sync 可保留已知的
`illustrate-pending` MVP warning；正式內容發布前則用 `verify:release-content` 分類，
官網清單裡目前沒有 `subtitle-unproofread` blocker（`ep-27` 已 `--mark`），日後新集未校對時仍必須先處理。

## 發行清單的內容檢查

`npm run release:approve -- <slug>` 寫清單前，會對「加進這集後的官網集數」跑 `verify:release-content` 同一套檢查（`scripts/lib/release-quality.ts`）。上官網由負責人決定；agent 經同意後才代跑。

- 中英一起上：這集沒有英文版（`english-missing`），或中文改過、英文還沒重看（`english-stale`），都算 blocker。做法見 [EPISODE-WORKFLOW.md](./EPISODE-WORKFLOW.md#英文版)。
- 有 blocker：分成「這次要核准的集」和「已在官網上的集」兩組列出，每條附下一步，結束碼 2；清單、素材表、`sw.js` 都不寫。
- 檢查本身出錯（讀檔權限、壞掉的 JSON）：結束碼 1，也不寫檔。
- approve 沒過不會改任何檔；過了就直接寫進清單，等於核准。還沒決定上官網的集，不要拿 approve 來試。
- 官網上已有的集有 blocker 時，哪一集都不能核准：先修那一集；修不了的話，由負責人決定要不要 `release:revoke` 拿下。
- 沒有略過檢查的選項。
- 印出「這次檢查算進了這些還沒提交的改動」時，那些檔要和清單在同一個 commit。

`npm run release:revoke -- <slug>` 不會被檢查擋住：清單照樣拿下該集，剩下集數的檢查結果一起記進清單；檢查程式本身出錯也只記 `not-run`。清單拿下不等於官網已下架：要提交、合併進 `main`，再由負責人快轉 `release`，官網下次 build 才會刪素材。下架也由負責人決定。

`qualityCheck` 欄位：

| 欄位 | 意思 |
| --- | --- |
| `status` | `passed`：檢查當下清單裡的集 0 blocker。`failed`：下架後剩下的集有 blocker（清單照樣拿下該集）。`not-run`：沒檢查或檢查沒跑完 |
| `command` | 重跑同一份檢查的命令，固定是 `SITE_EDITION=official npm run verify:release-content` |
| `storyCount`、`blockerCount`、`acceptedWarningCount`、`blockerSlugs` | 檢查當下的集數與結果；有問題的集全列 |
| `note` | 哪個動作、哪一集觸發；檢查沒跑完時只寫錯誤種類（例如 `EACCES`），原文只印在終端機 |

`passed` 是那一次檢查的紀錄，不保證之後沒人改過內容；現況由下面的守門測試在每次 `npm test` 重驗。

兩種 `verify:release-content`：不帶 `SITE_EDITION` 檢查全目錄（含還沒上官網的新集）；帶 `SITE_EDITION=official` 只看 `data/official-release.json` 現在列的集（讀檔案，不管有沒有提交）。

守門測試（`lib/official-release.test.ts`，在 `npm test` 裡）：

- 不看 `qualityCheck.status`，每次都對清單裡的集重跑檢查。改壞已上官網的集（例如拿掉主題、先提交插圖做到一半的場景檔）會紅。
- 清單和素材表要對得上：沒走 revoke 就手改 `stories` 拿掉一集，素材表還留著那集，也會紅。
- 要完整故事目錄，帶 `VISUAL_FIXTURE=1` 跑會直接失敗。
- 紅了就修內容；這集要不要先拿下由負責人決定。不要手改 `data/official-release.json`（`qualityCheck`、`stories`）讓它變綠。
- 緊急下架的 PR 若碰上別集讓它紅，由負責人 bypass CI 閘門合併。

要刷新紀錄（例如 `failed` 的問題修好了），重新核准剛修好的那一集（例如 `npm run release:approve -- ep-40`）；`sourceCommit`、`approvedAt` 會跟著更新。不要隨便挑別集：approve 會把那集現在的素材雜湊一起寫進素材表。

## 官網持續改善節奏

2026-12-08 起的固定巡檢。目的是讓問題在例行檢查裡被看到，不必等臨時審核。

**每次推 `release`**

1. `.githooks/pre-push` 視覺閘門：這次推的範圍裡有改到 `app/`、`components/` 卻沒附基準時會擋。先跑 `npm run test:visual:trusted` 全綠，再由負責人自己帶 `SKIP_VISUAL_GATE=1` 推。
2. `live-domain` 自動跑：等 build-info 換上、`verify:geo-live`、IndexNow。
3. 手動抽查三項：播放最新一集、貼一個單集網址看分享預覽、`/subscribe` 的登記關閉畫面。
4. 測試矩陣：各 PR 只跑受影響的瀏覽器／尺寸／日夜組合；推 `release` 前完整跑一次。

**每週（跟著新集）**

- sync 後 7 天內：歸主題、字幕校對與 `--mark`、寫英文版，`npm run release:approve -- <slug>`，合併後推 `release`。`content-pending` Issue 會提醒。
- Search Console 對新集網址「要求建立索引」（負責人手動）。

**每月第一週**

- `npm run measure:mobile:official`：對 carcarplayground.com 量，結果在 `docs/qa/mobile-performance/official/REPORT.md`（原始 JSON 太大、不進 git，`before.json` 留在量的那台機器當基準）。和上個月的「看板 3-4 條件」表比對。量的是部署中的站，含真實 CDN 與網路波動，差幾十 ms 不算數。
- `npm audit`、外連與分享圖抽查。
- Search Console「網頁」報表的已收錄數，對照 `sitemap.xml` 筆數，未收錄的原因交給 agent 一起看（負責人手動）。
- 開一張新的審核看板（逐項判定＋官網實測表），排出下一輪批次。
