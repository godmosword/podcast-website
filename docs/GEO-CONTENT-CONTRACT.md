# GEO 內容欄位契約

> 目的：釐清單集「家長向」內容欄位的責任邊界，避免同一套親子提示被兩處資料重複維護，也避免頁面為了 GEO 堆滿可見文字。  
> 關聯任務：REUSE-2（`parentGuide`）、GEO 第二階段（低干擾閱讀）。  
> 最後更新：2026-07-22

## 原則

1. **一個意圖、一個欄位、一個主通路** — 同一句親子提問不要同時寫進 `familyActivity` 與 `parentGuide`。
2. **可見層短、機器層全** — 頁面預設少字；完整語意走 JSON-LD、`llms-full`、VTT、RSS（見 `docs/geo-checklist.md`）。首頁與故事／主題／車種**聚合索引**的 answer-first 長導言以 `sr-only` 保留 SSR HTML；**單集 `definitionSummary`（本集介紹）仍預設可見**，不收進 `<details>`、不改 `sr-only`。沒有 `story.captions` 時不渲染模板「故事大綱」（「本集主題／適合年齡／親子延伸」那一套）。有場景字幕時，大綱預設收合，全文在 `<details>` 內。沒有場景字幕、但有完整逐字稿時，可另外收合「重點場景」：從逐字稿抽出的劇情片段，預設收合，文案必須說明這是重點、完整內容要聽故事，不得標成「完整逐字稿」或「WebVTT」，也不放「下載逐字稿」連結（機器層仍走 JSON-LD／RSS／VTT）。
3. **互動與 SEO 分離** — 播放器／結束畫面的互動提示，不另做成 FAQ。單集頁不輸出 FAQPage：結構化資料必須對得上看得見的內容。關於頁、角色頁、主題頁、車種頁若有看得見的問答，仍可輸出 FAQPage。

## 場景字幕 vs 完整逐字稿（P0 契約）

| 種類 | 資料來源 | 粒度 | 允許對外稱「完整逐字稿」 | 主要通路 |
|------|----------|------|--------------------------|----------|
| **場景字幕** | `story.captions` + `captionTimes` | 每翻頁一幕一句（看圖提示／故事大綱） | **否** | 有內容時才出現在故事頁「故事大綱」`<details>`（預設收合）；播放器翻頁輔助 |
| **重點場景** | 僅在沒有場景字幕時，由 `data/subtitles/<slug>.json` 抽出數句 | 沿時間軸的劇情片段，不是逐句全文 | **否** | 故事頁「重點場景」`<details>`（預設收合）。不得稱完整逐字稿，不放 VTT 下載連結 |
| **完整逐字稿** | `data/subtitles/<slug>.json`（`getSubtitles`） | 音檔逐句 `{ t, text }` | **是** | `/story/<slug>/transcript.vtt`、RSS `podcast:transcript`、JSON-LD `MediaObject`（`text/vtt`）、`llms-full`「完整逐字稿」行 |

**程式錨點（單一真相）：** [`lib/transcript.ts`](../lib/transcript.ts) — `hasSceneCaptions`、`hasFullTranscript`／`validateFullTranscript`、`hasTranscriptVtt`、`buildFullTranscriptVtt`；字幕側車由 [`lib/subtitles.ts`](../lib/subtitles.ts) 驗證非空文字、非負且單調時間，build gate 另以 `data/scenes/<slug>.json` 的 `audioDuration` 檢查 cue 不超出音檔；舊名 `hasVtt`／`buildStoryVtt` 語意已對齊完整逐字稿。

**禁止：** 用場景 `captions` 產生 `transcript.vtt`、在 JSON-LD／RSS／頁面文案把場景字幕標成「完整逐字稿」或「逐字字幕」。

## 欄位對照

| 欄位 | 資料來源 | 字數／語氣 | 頁面呈現 | RSS | JSON-LD | llms-full |
|------|----------|------------|----------|-----|---------|-----------|
| `familyActivity` | `data/family-activities.ts` | 短：1 題 + 選填 1 個小活動 | 單集頁 `#co-listen` 預設展開 | show notes 末段 `🏡 聽完聊一聊` | **不進**單集 FAQPage | 有則附問題行 |
| `reflectionPrompt` | `data/reflection-prompts.ts` | 短：孩子問句 + 家長追問 | 播放結束／`ReflectionPrompt`；單集頁「給爸媽」可複述 | **不進** | **不另加 FAQ** | **不進** |
| `parentGuide` | `data/parent-guides.ts` | 中：2–3 句摘要 + 1–2 延伸提問／小活動 | 單集頁 `#co-listen` 裡的 ShowNotes 仍預設收合 | 可選 1 段，**不得**複製 `familyActivity` 全文 | 可併入 `description` 衍生句，**不**重複 FAQ 題幹 | 可摘 1 段要點 |
| `episodeFaq` | `data/episode-faqs.ts` | 短：1 題緊扣該集劇情／主題 | **單集頁不渲染 UI** | **不進** | **不進**單集頁（看不到就不標） | 有則附 1 行 `❓` |
| `storyParentExtension` | `lib/story-geo.ts` 程式產生 | 通用共聽引導（非逐集手寫） | **不在單集頁渲染**（語意併入家長指南／FAQ） | **不進** | 已含於 `storyFaqs` 通用答案語意 | **不進** |
| `storyFaqs` | `lib/story-geo.ts` 程式產生 | 3 題模板化 FAQ | **單集頁不渲染** | **不進** | **不進**單集頁 | **不進** |

## `familyActivity`（已上線）

**定位：** 單集專屬的「聽完聊一聊」鉤子 — 一題口語化討論 + 可選離線小活動。

**允許通路：**

- 單集詳情頁：「出場角色」之後的 `#co-listen`（`StoryCoListen` + `FamilyActivityCard` + `ShowNotes`），預設展開、整頁只出現一次
- RSS：`lib/story-geo.ts` → `familyActivityShowNote`
- JSON-LD：不併入單集 FAQPage。看得見的問句在 `#co-listen`。
- `llms-full`：`scripts/generate-llms-full.ts`

**禁止：**

- 不要把同一 `question` 再寫進 `reflectionPrompt.child`
- 不要在 `storyParentExtension` 手動複製 `familyActivity` 文案
- 不要用 `familyActivity` 承載整段家長共讀長文（那是 `parentGuide`）

## `reflectionPrompt`（已上線）

**定位：** 播放體驗內的互動反思 — 孩子先答、家長再追問。

**允許通路：**

- `StoryPlayer`／`StoryEndScreen`／`ReflectionPrompt`（聽完才展開）
- 單集頁 `#co-listen` 可複述兩句供家長預覽

**禁止：**

- 不另產生 FAQPage 題目
- 不進 RSS show notes
- 不與 `familyActivity.question` 逐字相同（見 `lib/geo-content-contract.ts` 迴歸測試）
- 不在單集詳情頁再掛一份可見反思卡（避免與結束畫面／家長延伸重複）

## `parentGuide`（REUSE-2 已上線）

**定位：** 較完整的家長共讀指引（對標 Circle Round show notes），供想深挖的家長閱讀。

**資料來源：** `data/parent-guides.ts` sidecar，於 `data/content.ts` `enrichStory()` 合併。

```ts
type ParentGuide = {
  /** 「這集可以聊什麼」2–3 句 */
  summary: string;
  /** 1–2 個延伸到現實的提問或小活動 */
  prompts: string[];
};
```

**呈現：** `components/story/ShowNotes.tsx` 掛在單集頁 `#co-listen`（`StoryCoListen` 預設展開；長文仍收在 ShowNotes 自己的「這集可以聊什麼」）。與 `FamilyActivityCard` 並存時，卡片維持短鉤子，`parentGuide` 放長文。

**與 `familyActivity` 分工：**

| | `familyActivity` | `parentGuide` |
|--|------------------|---------------|
| 長度 | 1 題 (+ 選填 1 活動) | 2–3 句 + 多個延伸 |
| 目的 | 注意力鉤子、平台 show note | 睡前共讀深度指引 |
| 可見性 | 家長指南收合區 | 家長指南收合區 |
| 重複規則 | 若兩者並存，`familyActivity.question` 不得與 `parentGuide.summary`／`prompts` 任一逐字相同 |

**REUSE-2 開工條件：** 本文件 + `components/story/ShowNotes.tsx` 已上線；新增集數請補 sidecar 並跑 `data/parent-guides.test.ts`。

## `episodeFaq`（已上線）

**定位：** 每集專屬、緊扣該集劇情／主題的 1 題 FAQ，避免全站每集 `storyFaqs()` 首題都是同一套模板問句。

**資料來源：** `data/episode-faqs.ts` sidecar，於 `data/content.ts` `enrichStory()` 合併；`lib/story-geo.ts` `storyFaqs()` 有值時放在最前面，其餘 3 題通用 FAQ 順序不變。

**允許通路：**

- JSON-LD：不進單集頁（頁面沒有這題，不能標成 FAQPage）
- `llms-full`：有則附 1 行 `❓ <question>：<answer>`

**禁止：**

- 不得與同集 `familyActivity`／`reflectionPrompt`／`parentGuide` 文案逐字重複（`hasDuplicateGuideText`）
- 不得用「僅替換集名」的模板句（題目須綁該集具體劇情或角色）
- 未寫好的集數寧可留白，不得為了衝覆蓋率硬湊填充內容

**覆蓋率：** `episodeFaqCoverage(allSlugs)` 回傳 `{ total, covered, ratio, missingSlugs }`；`verify:geo` 直接以此檢查故事 slug 與 sidecar slug，缺漏或多餘都會 fail，不是僅供觀察的 warning。目前 `getStories()` 20 集全數覆蓋；日後新增集數若暫時沒空寫，應讓 gate 明確失敗並補齊內容，不得為衝覆蓋率硬湊填充內容。

## 可索引路由（不在本契約檔列舉）

`lib/geo-content-contract.ts` **不**維護路由清單；build 後受管頁檢查集中在 [`scripts/verify-geo.ts`](../scripts/verify-geo.ts)（`checkStaticPage`／`checkCollectionPage`）。

| 路由 | 資料來源 | sitemap | llms-full | verify:geo |
|------|----------|---------|-----------|------------|
| `/adventures` | 世界地圖頁 | ✅ | `llms.txt` 路由地圖 | （地圖互動非本輪核心） |
| `/adventures/<zone>`（僅 `status === "open"`） | [`data/universe.ts`](../data/universe.ts) | ✅（沿用 `/adventures` lastmod） | `## 車車宇宙島嶼` 區塊（name／tagline／childHint／exploreNote＋島內故事） | `checkStaticPage`；非開放島 `robots: noindex`，不進 sitemap |

開幕時只要把島的 `status` 改成 `open`，sitemap／llms-full／verify:geo 會自動跟上（M0 單一資料來源）。

## 程式錨點

| 用途 | 檔案 |
|------|------|
| 契約常數與重複檢查 | `lib/geo-content-contract.ts` |
| 迴歸測試 | `lib/geo-content-contract.test.ts` |
| familyActivity／episodeFaq 合併 | `data/content.ts` → `enrichStory()` |
| episodeFaq sidecar＋覆蓋率 | `data/episode-faqs.ts` |
| FAQ／RSS 輸出 | `lib/story-geo.ts`、`lib/feed.ts` |
| 場景字幕 vs 完整逐字稿 | `lib/transcript.ts`、`lib/subtitles.ts` |
| 單集頁編排 | `app/story/[slug]/page.tsx` |
| 開放島 sitemap／llms／verify | `app/sitemap.ts`、`scripts/generate-llms-full.ts`、`scripts/verify-geo.ts` |

## 變更紀錄

- **2026-12-13：** 沒有場景字幕的單集頁可收合「重點場景」（從完整逐字稿抽出，不標成逐字稿、不放下載連結）。模板「故事大綱」仍然不渲染。共讀問題維持 1 題。
- **2026-12-13：** 單集頁移除 FAQPage JSON-LD。模板問答與 `episodeFaq` 沒有對應的可見區塊，不符合「結構化資料必須和看得見的內容一致」。`PodcastEpisode`、`BreadcrumbList`、`llms-full` 的 `❓` 行維持。關於頁等有可見問答的頁面仍可輸出 FAQPage。
- **2026-10-18：** `/for-parents` 併進 `/about` 並永久轉址；每集共讀／親子活動／家長指引從 `/for-parents#co-listen` 總表搬回各集故事頁 `#co-listen`（預設收合，頂部 CTA 跳過去自動展開）。家長 FAQ 與代表集數在關於頁「給家長的常見問題」，FAQPage JSON-LD 跟著搬。
- **2026-07-25：** 開放島 `/adventures/<zone>` 納入 sitemap、`llms-full`「車車宇宙島嶼」、`verify:geo` `checkStaticPage`；路由列舉仍在 verify 腳本，不進本契約常數檔。
- **2026-07-22：** 單集頁拿掉「常見問題」可見區塊（FAQ 僅留 FAQPage JSON-LD／llms）；角色圖鑑改掛頂欄；共讀／活動／指引遷至 `/for-parents#co-listen`；FAQ 曾短暫收合後改為不渲染 UI。
- **2026-07-22：** 單集頁精簡：共讀／親子活動／家長指引遷至 `/for-parents#co-listen`；FAQ 預設收合；角色僅一行＋圖鑑連結；接著聽併入 RelatedStories。
- **2026-10-02：** 單集頁沒有 `captions` 時不渲染模板大綱；有場景字幕時大綱預設收合。本集介紹仍預設可見。完整逐字稿的可見連結「下載逐字稿」只放在該收合裡。
- **2026-07-20（GEO P1）：** 新增 `episodeFaq` sidecar（每集專屬 1 題 FAQ），併入 `storyFaqs()` 第一題。
- **2026-07-20（GEO P0）：** 場景字幕 vs 完整逐字稿契約；`transcript.vtt`／RSS／JSON-LD 僅認 `subtitles` 側車。
- **2026-07-10（GEO-P3）：** 初版契約；`parentGuide` 仍待 REUSE-2 實作。
