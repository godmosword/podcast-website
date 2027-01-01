---
version: alpha
name: 車車遊樂園
description: 給約 5 歲孩子與陪同家長的親子 Podcast「看圖聽故事」網站。暖色粉彩黏土插畫當主角，介面克制、圓潤、柔和，手機優先。

# 來源：repo main 分支（godmosword/podcast-website）。token 名稱沿用 app/globals.css 的 CSS 變數名（去掉 --），方便 agent 直接對回程式。
# 規格：Google Stitch DESIGN.md（google-labs-code/design.md docs/spec.md，version alpha）。

colors:
  # 日間（:root，app/globals.css）
  primary: "#3A2410"            # --cta-solid-bg = --landing-brand-ink：唯一主按鈕底，白字
  on-primary: "#FFFFFF"         # --cta-solid-fg = --on-dark
  brand: "#FF8C2B"              # --landing-brand：品牌識別，不是主按鈕
  accent: "#2A9D8F"             # --accent = --landing-heading：邊框／底色／裝飾，不可當文字
  accent-ink: "#1F7268"         # --accent-ink：強調色的文字／圖示版
  background: "#FFFFFF"         # --bg
  background-alt: "#FBFBFD"     # --bg-2
  ink: "#34302B"                # --ink：主文字
  ink-soft: "#7A7268"           # --ink-soft：次要文字
  card: "#FFFFFF"               # --card
  card-alt: "#FCFDFF"           # --card-2
  hairline: "rgba(0, 0, 0, 0.08)" # --hairline = --line
  on-dark: "#FFFFFF"            # --on-dark
  error: "#B42318"              # --status-error
  support-from: "#C94A1E"       # --support-from：著色頁主按鈕磚紅例外（起）
  support-to: "#A93A12"         # --support-to：著色頁主按鈕磚紅例外（迄）
  support-fg: "#FFFFFF"         # --support-fg
  nav-cta-bg: "#FFF8F2"         # --landing-nav-cta-bg：頂欄桃色填色
  surface-game: "#FFF7ED"       # --surface-game：遊戲頁奶油底
  surface-game-warm: "#FFF9EE"  # --surface-game-warm
  play-map-page: "#FFF9EE"      # --pm-page
  play-map-card-base: "#E3CDB0" # --pm-card-base：情境卡硬底邊色
  pastel:
    pink: "#F7A8C4"             # --c-pink
    yellow: "#FFD866"           # --c-yellow
    mint: "#B7DF9B"             # --c-mint
    sky: "#8FCDE8"              # --c-sky
    teal: "#79C8C1"             # --c-teal
    lilac: "#C5B3E6"            # --c-lilac
  dark:                         # 夜間 [data-theme="night"]（睡前・暖炭黑）
    primary: "#F0EAD8"          # --cta-solid-bg = --ink：奶油底
    on-primary: "#2A1808"       # --cta-solid-fg = --landing-brand-ink
    brand: "#D9701A"            # --landing-brand
    accent: "#549890"           # --landing-heading
    accent-ink: "#7FBDB5"       # --accent-ink
    background: "#141312"       # --bg
    background-alt: "#1C1A18"   # --bg-2
    ink: "#F0EAD8"              # --ink
    ink-soft: "#BDB6A4"         # --ink-soft
    card: "#272422"             # --card
    card-alt: "#312E2A"         # --card-2
    hairline: "rgba(255, 255, 255, 0.12)" # --hairline
    error: "#FFB4AB"            # --status-error
    focus-ring: "#D4B45A"       # --focus-ring = --c-yellow（夜間）
    pastel:
      pink: "#C4899A"           # --c-pink
      yellow: "#D4B45A"         # --c-yellow
      mint: "#7FA86C"           # --c-mint
      sky: "#5F98B0"            # --c-sky
      teal: "#549890"           # --c-teal
      lilac: "#8F82B0"          # --c-lilac

typography:
  # 字型堆疊（app/globals.css :root；字型載入 app/layout.tsx、app/fonts/brand/brand-fonts.css）
  # 內文 --font-stack-body：Fredoka（拉丁）→ 粉圓 huninn（中文）→ PingFang TC → Microsoft JhengHei → Noto Sans TC
  # 標題 --font-stack-display：Fredoka → 源泉圓體 gensenRounded Bold → 粉圓 → 同上 fallback
  h1:
    fontFamily: "Fredoka, gensenRounded, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 1.85rem           # --fs-h1 頁標題
  h2:
    fontFamily: "Fredoka, gensenRounded, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 1.35rem           # --fs-h2 頁內 hero
  h3:
    fontFamily: "Fredoka, gensenRounded, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 1.25rem           # --fs-h3 卡片標題
    fontWeight: 700             # components/StoryCard.module.css .title
    lineHeight: 1.25            # components/StoryCard.module.css .title
  h3-compact:
    fontFamily: "Fredoka, gensenRounded, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 1.15rem           # --fs-h3-compact 卡片標題密集變體
  h4:
    fontFamily: "Fredoka, gensenRounded, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 1.05rem           # --fs-h4 小標題
  body:
    fontFamily: "Fredoka, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 1rem              # --fs-body
  control:
    fontFamily: "Fredoka, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 0.94rem           # --fs-control 按鈕、chip、返回連結
  label:
    fontFamily: "Fredoka, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 0.85rem           # --fs-label
  meta:
    fontFamily: "Fredoka, huninn, PingFang TC, Microsoft JhengHei, Noto Sans TC, sans-serif"
    fontSize: 0.78rem           # --fs-meta 最小註記

rounded:
  xs: 8px                       # --radius-xs
  sm: 14px                      # --radius-sm
  md: 20px                      # --radius-md
  lg: 28px                      # --radius-lg
  xl: 32px                      # --radius-xl
  pill: 999px                   # --radius-pill
  # --radius-circle: 50% 不放進前置區：規格的 Dimension 只接受 px／rem／em，寫 50% 會被 npx @google/design.md lint 判為錯誤。見正文 Shapes。

spacing:
  space-2: 8px                  # --space-2
  space-3: 12px                 # --space-3
  space-4: 16px                 # --space-4
  space-6: 24px                 # --space-6
  space-8: 32px                 # --space-8
  section: 40px                 # --space-section
  page: 20px                    # --space-page
  touch-min: 44px               # 全站最低觸控（DESIGN.md、VISUAL-ACCEPTANCE C）
  touch-child: 48px             # 兒童主操作（STYLE-BIBLE §3）
  touch-gap: 8px                # 相鄰可點間距（STYLE-BIBLE §3）
  content-max: 640px            # 內容欄寬（DESIGN.md 裝置）

motion:
  press:                        # --motion-press 日間 0.12s ease
    duration: 120ms
    timingFunction: ease
  page:                         # --motion-page 日間 0.24s
    duration: 240ms
    timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)"
  pop:                          # --motion-pop 日間 0.24s var(--ease-spring)
    duration: 240ms
    timingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)"
  press-squash:                 # app/motion.css .press-squash
    duration: 160ms
    timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)"
  clay-press:                   # components/games/DinoSushiView.module.css 硬底邊鈕
    duration: 120ms
    timingFunction: ease-out
  star-burst:                   # app/motion.css .star-burst-particle 0.45s ease-out
    duration: 450ms
    timingFunction: ease-out

components:
  button-primary:               # components/PlayButton.module.css .button
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.h3}"
    rounded: "{rounded.lg}"
    padding: 16px               # var(--space-4)
    height: 48px                # min-height: 48px
  button-primary-active:
    backgroundColor: "{colors.primary}"   # :active transform scale(0.98)、opacity 0.94
  button-primary-night:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
  button-support-coloring:      # 著色頁主按鈕磚紅例外
    backgroundColor: "{colors.support-from}"
    textColor: "{colors.support-fg}"
    height: 52px                # components/coloring/ColoringCanvas.module.css min-height: 52px
    rounded: "{rounded.pill}"
  button-clay-game:             # 遊戲抬頭返回鈕 components/games/GamePageShell.module.css .back
    rounded: "{rounded.sm}"
    height: 48px
  button-icon:
    rounded: "{rounded.sm}"
    size: 44px                  # components/ui/IconButton.module.css min 44px
  card-story:                   # components/StoryCard.module.css .card
    backgroundColor: "{colors.card}"
    rounded: "{rounded.xl}"
    padding: 16px               # var(--space-4)
  card-story-thumb:
    rounded: "{rounded.md}"
  chip-episode:                 # StoryCard EP chip 固定 .marker-lilac
    backgroundColor: "{colors.pastel.lilac}"
    textColor: "{colors.ink}"   # --marker-ink #34302b
    rounded: "{rounded.pill}"
  card-play-map-scenario:       # components/for-parents/PlayMapScenarioGrid.module.css
    rounded: "{rounded.md}"
---

# 車車遊樂園 DESIGN.md（濃縮層草稿）

> 草稿 v3 試做，已加在本檔最前面；原有〈設計系統 v0.2〉全文保留在後半。讀取基準：`godmosword/podcast-website` `main` 分支；初稿 2026-12-29，v2、v3 於 2026-12-31 核對（台北時間）。
>
> **優先順序（請先讀）**：`docs/STYLE-BIBLE.md` 與 `docs/VISUAL-ACCEPTANCE.md` 是視覺決策與驗收的最高準則。本檔是給 AI 寫程式工具的濃縮版，只整理全站 UI 的 token 與規則。三者衝突時，以 `docs/STYLE-BIBLE.md` 與 `docs/VISUAL-ACCEPTANCE.md` 為準；元件細節以本檔後半「原有設計系統內容」為準。
>
> 外部設計指引（包含 `anthropics/skills` 的 frontend-design、Google 的設計技能與提示詞指南）只補充本站尚未規定的細節。與 `docs/STYLE-BIBLE.md` 衝突時以風格聖經為準，其次是 `docs/VISUAL-ACCEPTANCE.md`。
>
> 前置區 YAML 與本檔後半的數值若不同，或 YAML 與實際 CSS 不同，停下來回報差異，依 `app/globals.css` 和 `docs/STYLE-BIBLE.md` 核對後同步修正，不要依其中一份另創樣式。
>
> **重要**：repo 根目錄已經有一份 `DESIGN.md`（〈車車遊樂園 — 設計系統 v0.2〉，約 5.4 萬字元），`docs/STYLE-BIBLE.md` 與 `CLAUDE.md` 都連到它。這份草稿的定位是「在現有 `DESIGN.md` 最前面加上 YAML token 前置區與下面的濃縮段落」，原有內容整段保留在後面，不覆蓋、不刪除。

## 文件關係

| 文件 | 管什麼 |
|------|--------|
| `docs/STYLE-BIBLE.md` | 跨網站、著色、遊戲的視覺決策：主色角色、四套畫風、兒童觸控、圖內文字例外、按鈕陰影 |
| `docs/VISUAL-ACCEPTANCE.md` | 視覺改動的勾選驗收清單 |
| `DESIGN.md`（本檔） | 全站 UI：字級、圓角、間距、CTA 三階、互動、無障礙底線 |
| `docs/UNIVERSE-ART-BIBLE.md` | 宇宙地圖的島、海、天 |
| `docs/GAMEKIT-ART-BIBLE.md` | 尚未接到上線遊戲的像素 runtime，不用來改現有畫面 |

## Overview

**整體氛圍**

- **受眾**：約 5 歲的孩子負責操作，家長負責決定（`docs/STYLE-BIBLE.md` 開頭）。原有 `DESIGN.md` 寫「3–7 歲兒童」。
- **感覺**：溫暖、圓潤、像一本繪本。童趣來自暖色粉彩黏土插畫與色彩，不靠麥克筆描邊或密集塗鴉（原有 `DESIGN.md`「視覺方針」）。
- **插畫主導、介面克制**：黏土插畫與故事封面是主角，UI 退讓、留白，裝飾預設關閉。
- **首屏讓孩子先看到故事或角色**：新畫面的第一屏優先放該頁實際的黏土插畫、故事封面或可操作的遊戲物件，搭配一個明確的主行動。孩子可能還不太會讀字，主要操作同時用現有圖示或圖片表達，圖示仍要有可及名稱。已登記版面的頁面（首頁、集數頁、遊樂園等）照原有 `DESIGN.md` 的規格。
- **每頁一個視覺焦點**：讓插畫或故事內容成為最醒目的部分，周圍控制元件維持安靜。新增裝飾前先用既有插畫、留白與元件完成需求；不為了讓畫面「更有特色」更換色票、字型或畫風。
- **教學與設計時使用真實內容**：用現有集數名稱、封面、角色定裝照與實際介面文字排版，檢查最長的標題在約 390px 寬手機上的換行。不要放無意義的假故事、假封面或尚未承諾的功能。
- 外部指南列出的常見 AI 設計樣式包含暖色、奶油底與圓角卡片；本站已決定的設計不因此更改。遊戲頁的奶油底、磚紅按鈕例外、圓角卡片與柔影都依 `docs/STYLE-BIBLE.md` 保留。
- **畫風只有四套**（`docs/STYLE-BIBLE.md` §2）：暖色粉彩黏土照片／貼紙（故事插畫、Landing、角色、宇宙、封面）、著色頁純黑粗線稿＋白底、消消樂棋子與親子遊樂地圖情境的向量黏土 SVG、已下架的方塊轉轉。不開第五套。
- **手機優先**：內容欄寬 `max-width: 640px` 置中（原有 `DESIGN.md`「裝置」）。
- **日夜兩套**：日間純白底配粉彩；夜間是睡前用的「暖炭黑」，不用純黑 `#000`。
- **插畫提示詞**：產生或修改故事插畫時，先附對應角色的定裝照或已核准的同類插畫（多多遊戲內圖片依 `docs/STYLE-BIBLE.md` §2.1），再寫成一段完整的話，包含主體、動作、場景、構圖與畫風。插畫的長寬比配合實際放置的容器，文字與按鈕仍然用網頁 HTML 呈現。
- **修改既有插畫**：一次只改一個明確指出的地方，並寫清楚要保留的角色外觀、構圖、角度、光源與背景。修改以已核准的原圖為起點，不連續修改多次生成的結果。只使用 `docs/STYLE-BIBLE.md` 與 `app/globals.css` 已有的顏色；圖內文字仍依 `docs/STYLE-BIBLE.md` §4，不採用外部指南中在圖內產生文字、標誌或字型的用法。完成後依 `docs/VISUAL-ACCEPTANCE.md` 人工審圖。生圖次數、重抽與核准仍遵守 `.cursor/rules/podcast-image-cost.mdc`，這些提示詞寫法不授權重生或重畫既有角色。
- 新增或重排圖片區塊前，先打開實際原圖，逐張看新主圖與代表性封面，涵蓋比例、構圖差異最大的例子。辨認主角、動作、留白和孩子需要看懂的事，再決定圖框與按鈕位置。可省略沒有用途的新增裝飾，保留已核定封面與播放器素材。

## Colors

**色票與用途**

日間三個角色不要都叫「主色」（`docs/STYLE-BIBLE.md` §1）：

| 角色 | CSS 變數 | 日間 | 夜間 | 用途 |
|------|----------|------|------|------|
| 品牌 | `--landing-brand` | `#FF8C2B` | `#D9701A` | 品牌識別。頂欄填色是桃色 `--landing-nav-cta-bg` `#FFF8F2`，不是橘色滿版 |
| 唯一主按鈕 | `--cta-solid-bg` | `#3A2410` | `#F0EAD8`（奶油底＋深墨字） | 每頁一顆主行動；日間白字 |
| 互動強調 | `--accent` | `#2A9D8F` | `#549890` | 邊框、底色、裝飾。對白底約 3.3:1，**不能當文字**；文字用 `--accent-ink` `#1F7268`（夜間 `#7FBDB5`） |

- **著色頁磚紅例外**：著色頁主按鈕與支持頁尾用 `--support-from` `#C94A1E`／`--support-to` `#A93A12` 配白字，不改綁深墨主按鈕（`docs/STYLE-BIBLE.md` §1）。
- **粉彩六色** `--c-pink` `--c-yellow` `--c-mint` `--c-sky` `--c-teal` `--c-lilac`：只做裝飾、chip、淡底與每集色輪替，主按鈕不染色。
- **表面與文字**：頁底 `--bg` `#FFFFFF`、主文字 `--ink` `#34302B`、次要文字 `--ink-soft` `#7A7268`、分隔線 `--hairline`。遊戲頁底 `--surface-game` `#FFF7ED`，親子遊樂地圖頁底 `--pm-page` `#FFF9EE`。
- **夜間**：`--bg` `#141312`、`--card` `#272422`，黑底上陰影幾乎看不見，層次靠明度差。遊戲頁（消消樂、壽司屋、著色本）夜間仍鎖奶油底與日間墨色。地圖印刷色 `--map-chip-*` 日夜不反轉。
- **新 CSS 不直接寫品牌色、白字或錯誤色**，用既有 token（原有 `DESIGN.md`「色彩」）。

## Typography

**字型層級**

| 用途 | 字型 | 來源 |
|------|------|------|
| 拉丁與數字 | Fredoka（`next/font/google`，`--font-latin`） | `app/layout.tsx` |
| 中文內文 | jf open 粉圓 huninn（自託管分段，`--font-huninn`） | `app/fonts/brand/brand-fonts.css` |
| 中文標題 | 源泉圓體 TW Bold（`--font-gensen`，`font-weight: 700`） | `app/fonts/brand/brand-fonts.css` |
| 拉丁點綴 | Gochi Hand（`--font-marker`） | `app/layout.tsx` |
| 後備 | PingFang TC、Microsoft JhengHei、Noto Sans TC | `app/globals.css` |

- `h1`、`h2`、`h3` 用 `--font-stack-display`，其餘用 `--font-stack-body`。
- `body` 設 `font-synthesis-weight: none`：粉圓只有一種字重，合成假粗會糊掉筆畫，影響孩子認字。不要為了加粗而打開它。
- 字級一律用 `--fs-*`：`--fs-h1` 1.85rem、`--fs-h2` 1.35rem、`--fs-h3` 1.25rem、`--fs-h3-compact` 1.15rem、`--fs-h4` 1.05rem、`--fs-body` 1rem、`--fs-control` 0.94rem、`--fs-label` 0.85rem、`--fs-meta` 0.78rem。
- 不用 `clamp()` 加 `vw` 做流體字級：內容欄固定 640px（`app/globals.css` 字階註解）。
- 標題不再用 `-webkit-text-stroke` 仿麥克筆描邊。
- 新增標題時整句使用同一種樣式，不為裝飾而把其中一個詞改成斜體、另一種顏色或合成粗體。既有集數 EP chip、每集色與 `.marker` 用法照原規定保留。
- 新增長段落沿用純文字段落最寬 640px 與內文 `line-height` ≥ 1.5。兒童操作畫面的文字越短越好，字級、標題 ≤ 8 字與 CTA ≤ 6 字仍依本檔既有規則。
- 內文 `line-height` ≥ 1.5（標籤型小字例外，原有 `DESIGN.md`「間距」）。
- 以真實最長標題、按鈕及有提供的英文版檢查窄螢幕和放大文字。角色名、車種、集數與單位盡量完整，避免標點孤行。空間不足先換行或調整排列，不縮小字級與觸控範圍；本檔與風格聖經已登記的窄螢幕例外、字級變體照舊。沿用既定行數與摘要規格，避免無意截斷。中文不全站套用 `text-wrap: balance`、`word-break: keep-all` 或寫死斷行。

## Layout

**版面與間距**

- 間距 token 全部是 px：`--space-2` 8px、`--space-3` 12px、`--space-4` 16px、`--space-6` 24px、`--space-8` 32px、`--space-section` 40px、`--space-page` 20px。
- **rem 間距不得換成 `--space-*`**：px 不會隨使用者放大字級，換掉會讓放大字時版面擠在一起（原有 `DESIGN.md`「rem 不得換成 space token」）。
- viewport 斷點只用四層：`480px`、`640px`、`768px`、`980px`。`max-width: 359px` 只用來收內距與尺寸。手機橫放一律 `(orientation: landscape) and (max-height: 499px) and (min-width: 560px)`。不新增任意斷點（原有 `DESIGN.md`「響應式斷點」）。
- 密度底線：卡片 grid 間距 ≥ 12px；區塊垂直間距手機 ≥ 24px；純文字段落最寬 640px。
- 新增分隔線、編號、外框或小標籤前，確認它能說明內容的分組、順序或狀態。故事分幕、系列閱讀順序與遊戲步驟可以編號；沒有順序的並列內容不加裝飾性編號。EP 編號代表集數，照常顯示。
- CSS Modules 以類別選擇器設定元件，檢查新增的類別是否與全域樣式衝突，避免上下區塊的 padding 或 margin 互相覆蓋。
- **巢狀卡片**：新增內容優先用留白、既有 `--hairline` 或表面底色分組，避免在有底色或陰影的卡片裡再放一張同樣明顯的卡片。原有 `DESIGN.md` 已登記的巢狀結構照原規定保留。
- 新增或本次要改的圖框，按實際構圖保留辨識角色與理解動作所需的部分、既有署名及控制項空間。圖片不拉伸。一般圖框可調整 `object-position` 或用 `contain`，必要時將文字移到圖外。`SiteHeader` 主圖（中文 `hero-home.jpg`、英文 `hero-home-v2.jpg`）與首頁第一屏 `public/landing/segment-stories*` 不適用本條：換圖、裁切、`object-position`、署名或移位都要先經 Michael 同意（紅線，見 `docs/AGENT-DOMAIN.md`）。
- 封面與標題、控制項與結果等相關內容彼此靠近，組間留白大於組內，沿用間距 token。同組文字、圖片及同列卡片依既有版型對齊。長標題優先利用允許的行數，不為對齊而縮字。
- 操作步驟按順序呈現，故事用既有列表，家長問答直接列問答。按順序讀標題與主要行動，合併重複資訊。不把所有區塊套成小標、標題、導言和三張卡，不為填版加統計、徽章或空問答。保留首頁、全部故事及遊戲選單已核准的排列與一致操作。

## Elevation & Depth

**高度與陰影**

- 一般頁面用柔影高度階梯，同一光源方向，越高偏移與模糊越大：`--elev-1`（貼地卡片）、`--elev-2`（sticky、浮起面、列表卡 hover）、`--elev-3`（浮層）。`--shadow-card` 是 `--elev-1` 的別名；`--shadow-sm`／`--shadow-md` 給元件互動態。
- `--gloss`（上緣內高光）只用在 Landing 分區 CTA 與 `.playCta`，不加在內容卡。
- 有封面的內容卡（`StoryCard`、`LatestHero`）不畫盒子描邊，靠 `--elev-*`；沒有影像的抬升塊用 `--hairline`。
- **硬底邊只在指定範圍**（`docs/STYLE-BIBLE.md` §5）：遊戲、著色、親子遊樂地圖情境卡與位置觸發鈕，底邊 4px，按下收成 2px 並往下沉 2px。名單卡片、詳情 sheet、宇宙地圖與其他頁面仍用柔影。
  - 遊戲抬頭：`box-shadow: 0 4px 0 color-mix(in srgb, var(--ink) 10%, transparent)`（`components/games/GamePageShell.module.css`）
  - 著色色票：`0 4px 0`，按下 `0 2px 0`（`components/coloring/ColoringPalette.module.css`）
  - 壽司屋開始鈕：`0 4px 0 #2a180c`，`:active` 時 `translateY(2px)` 並收成 `0 2px 0`（`components/games/DinoSushiView.module.css`）
  - 親子遊樂地圖情境卡：沒選 `0 4px 0 var(--pm-card-base)`，按下與選中 `0 2px 0`（`components/for-parents/PlayMapScenarioGrid.module.css`）
- 插畫光影：單一光源、柔和、低對比、沒有硬投影或反光，接地影短（`docs/VISUAL-ACCEPTANCE.md` B）。

## Shapes

**圓角**

圓角一律用 `--radius-*`：`xs` 8px、`sm` 14px、`md` 20px、`lg` 28px、`xl` 32px、`pill` 999px、`circle` 50%。不對稱的多值圓角（島嶼有機形、單邊膠囊）不拆成 token。實例：`StoryCard` 卡片 `--radius-xl`、縮圖 `--radius-md`；`PlayButton` `--radius-lg`；`IconButton` `--radius-sm`；EP chip `--radius-pill`。

## Motion & Micro-interaction

**動效**

- 只動 `transform` 與 `opacity`。
- 新增或修改 CSS 過場時，逐一寫出會變化的屬性，例如 `transition-property: transform, opacity`，並沿用既有動效 token；不要用 `transition: all`。
- 一般按壓：`:active { transform: scale(0.98) }` 或微降透明度（`StoryCard` 0.98／0.96，`PlayButton` 0.98／0.94）。全域 `.press-squash` 按下 `scale(0.96)`。放品牌標誌的可點元件不縮放，改 `translateY(1px)`。
- 硬底邊按鈕按下是往下沉 2px，不是縮小。
- 進場 `.pop-in` 用 `--motion-pop`；捲動進場 `.scrollEnter` 只在支援 `animation-timeline: view()` 時啟用，預設靜態可見（`app/scroll-driven.css`）。氛圍浮動 `.gentle-float` 全站只掛 2 處。
- 夜間動效放慢：`--motion-press` 0.16s、`--motion-page` 與 `--motion-pop` 0.28s、`--motion-float` 9s。
- `prefers-reduced-motion: reduce`：`app/globals.css` 把所有動畫與過場縮到 0.001ms；各元件另外把位移歸零。減少動態時不能有位移動畫，也不能每秒閃超過 3 次（`docs/VISUAL-ACCEPTANCE.md` C）。
- 外來動畫審查 skill 只供審查，不授權新增或改動動態（`AGENTS.md`）。
- 新增互動需要回饋時，優先沿用既有按壓、展開與確認的 CSS 動態，讓孩子知道哪裡被按到、發生了什麼。外部指南允許的自動進場或展示動畫，不構成本站新增動態的授權；新的自動動畫先問 Kaiyi。
- 繼續使用 CSS、CSS Modules 與現有 React，不引入 GSAP、Lenis 或其他 UI、動畫、平滑捲動套件。多多待機、遊戲卡片示範等已登記動態照原規格保留，並遵守減少動態設定。
- **瀏覽器原生功能**：需要新寫互動或查相容性時，先讀 `node_modules/next/dist/docs/`，再考慮瀏覽器原生 HTML／CSS。使用較新的功能前，確認不支援的瀏覽器仍能看到內容並完成操作；捲動進場沿用 `app/scroll-driven.css` 的方式，預設靜態可見，只在支援時啟用。開了減少動態仍不得有位移動畫。不為了使用新功能而引入 polyfill 套件、重寫既有元件或恢復已回退的 View Transitions（`docs/D4-VIEW-TRANSITIONS-SPIKE.md`）。

## Voice & Content Strategy

**文案**

- 品牌固定寫「車車遊樂園」；`Podcast` 固定大寫；平台名固定「Apple Podcasts」。
- `/stories` 導覽名稱固定「全部故事」。「播放」指站內播放器，「收聽」指 Podcast 平台。
- 兒童動線頁不放超過一行的家長散文；標題 ≤ 8 字、CTA ≤ 6 字（Landing 四段分區 CTA 例外）。
- 沒有 Game Over 之類的壓力文案；載入、空、失敗各有畫面。
- 按鈕寫孩子按下去會發生的事，例如「開始看故事」「再聽一次」。孩子的畫面用短句與具體的物件名稱；給家長看的隱私、訂閱與付款說明可以寫得完整，放在家長區域。
- 同一個動作從入口到完成提示使用相同稱呼。沿用「播放」指站內播放器、「收聽」指 Podcast 平台，以及既有導覽名稱。
- 新增空狀態時，說明目前沒有什麼，並提供下一步，例如到 `/stories` 的「全部故事」。新增失敗狀態時，說明發生什麼與可以怎麼做，例如重試或返回；不責怪孩子、不加錯誤音效。技術錯誤碼留給開發者紀錄。
- 已登記的特殊狀態照原規格：例如播放器載入骨架不另外加載入提示，睡前定時結束使用「晚安」畫面。
- 說明文字補充圖片看不出來的情節、操作結果或限制。訂閱條件與隱私資訊靠近相關操作。保留角色名稱、必要替代文字、字幕、署名及可及名稱。
- 用真實情節或具體動作取代空泛宣傳語。數據、評價、獎項與回覆承諾須可查證。收藏、送出等操作確實成功後才回報成功。檢查中英文占位字、未替換變數與外露的 Markdown，不重寫已核准的故事和集名。

## Components

**元件**

**CTA 三階**（原有 `DESIGN.md`「色彩」）：

| 階 | Token | 長相 | 用途 |
|----|-------|------|------|
| solid | `--cta-solid-bg`／`--cta-solid-fg` | 日間深墨底白字；夜間奶油底深墨字 | 每頁唯一主行動 |
| soft | `--cta-soft-bg`／`--cta-soft-fg`／`--cta-soft-line` | 卡片底、深墨字、細線、`--elev-1` | 次行動 |
| quiet | `--cta-quiet-fg` | 透明底、底線、`--accent-ink`、觸控 ≥ 44px | 三次／備援出口 |

- 不建共用 React `Button`。每集色不進主按鈕。
- `PlayButton`：全寬、`min-height: 48px`、`--radius-lg`、`--elev-1`；夜間加深墨鈕時加 1.5px inset 淺描邊。
- `StoryCard`：`--radius-xl`、內距 `--space-4`、`--elev-1`，hover 升 `--elev-2` 並上移 2px；按下 `scale(0.98)`；focus 3px `--focus-ring`、offset 3px。≤480px 縮圖 120px。
- 介面圖示用共用線性 `Icon`（`components/ui/Icon`），不用「←」「→」等文字符號或 emoji。
- **模態對話框與抽屜**：開啟時把焦點移入，背景不可操作，可用 Esc 關閉，關閉後焦點回到開啟它的控制項。新增全站選單或類似的模態面板時，優先沿用 `hooks/useModalLayer.ts` 與既有焦點管理；非模態抽屜照原有 `DESIGN.md` 的規格。全新且獨立的對話框可以評估原生 `<dialog>`，但要先確認與 Next.js、Safari 及既有樣式相容，不把既有抽屜整批改寫。
- 麥克筆式粗糙外框已全站移除；`SiteHeader`／`SiteFooter` 塗鴉合計各 ≤ 2；容器不做左緣色條。
- 從列表開啟項目再返回時，保留原有篩選、選取項目與瀏覽位置，鍵盤焦點回到原操作處。單改一項篩選時其餘條件不變，除非明確清除。篩選中，結果緊接控制項；未篩選時照該頁既有排列。直接開啟或原項目已不存在時，提供可預期的站內返回路徑。家長表單送出失敗時保留當次可安全保留的輸入。

## 無障礙（Accessibility）

- **對比**：一般文字 ≥ 4.5:1；大字（≥ 18.66px 粗體或 ≥ 24px）≥ 3:1；夜間文字 ≥ 4.5:1（`docs/VISUAL-ACCEPTANCE.md` B、C）。`--accent` 不當文字色。
- **觸控**：全站可點元素最低 44px；兒童主操作 ≥ 48px，相鄰可點間距 ≥ 8px（`docs/STYLE-BIBLE.md` §3）。已登記的窄螢幕例外：著色色票在畫面 < 340px 時收到 44px；寬度 < 360px 的遊戲抬頭維持 44px、間距 4px。
- **焦點**：`:focus-visible { outline: 3px solid var(--focus-ring); outline-offset: 2px }`，日間 `--focus-ring` 是 `--ink`，夜間是 `--c-yellow`。壓在影像上的控制項改用 `--on-dark` 外框；播放器內是雙色環。
- **狀態不只靠顏色**：紅／綠、橘／綠並排時要有圖示或文字。
- **鍵盤**：Tab 到得了互動元素；圖示有可及名稱；頁首有「跳到主內容」連結。
- **標題與閱讀順序**：新增或修改頁面時，標題依 `h1` 到 `h6` 的層級編排，不為了調整字級大小而跳級；用 CSS 改變排列後，畫面上看起來的閱讀順序仍要與 HTML 順序一致。遊樂園首頁等原有 `DESIGN.md` 已登記的標題寫法保留。
- **表單與圖片**：輸入欄位要有對應且看得見的標籤，不用 placeholder 代替標籤。有內容意義的圖片寫出替代文字，純裝飾圖片設 `alt=""`。
- **彈出後的狀態也要檢查**：抽屜、對話框、播放器選單與錯誤訊息打開時，同樣檢查可及名稱、焦點與對比。文字壓在圖片、漸層或半透明底上時，除了自動檢查，還要看日夜截圖確認實際對比。
- **無障礙檢查工具**：用 repo 既有的 Playwright 與 `@axe-core/playwright`（`e2e/a11y.spec.ts`）。確認中文頁為 `lang="zh-Hant"`，英文頁語言正確，且沒有禁止使用者縮放。觸控尺寸依本站標準與已登記例外。
- **減少動態**：見上一節。

## Do's and Don'ts

**Do**

- Do 用既有 token（`--fs-*`、`--radius-*`、`--space-*`、色彩 token），不新增硬寫色碼或斷點。
- Do 讓每頁只有一顆 solid 主行動，用深墨 `--cta-solid-bg`。
- Do 讓黏土插畫當主角，介面保持留白與柔影。
- Do 在遊戲、著色、親子遊樂地圖沿用 4px／按下 2px 的硬底邊。
- Do 日夜兩套都檢查對比，並附約 390px 寬的日夜截圖。
- Do 改畫面前先讀 `docs/STYLE-BIBLE.md`，交付前逐項勾 `docs/VISUAL-ACCEPTANCE.md`。

**Don't**

- Don't 把品牌橘 `--landing-brand` 或青綠 `--accent` 當主按鈕底色。
- Don't 用 `--accent` 當文字色。
- Don't 在一般頁面加硬底邊、厚底影下沉或 hover 歪斜旋轉。
- Don't 用螢光色或純飽和色；插畫不要硬投影或反光。
- Don't 復活麥克筆粗糙外框、`-webkit-text-stroke` 描邊或容器左緣色條。
- Don't 在圖內放文字、字母或數字（唯一例外是小紅賽車車身的「2」）。
- Don't 把夜間背景做成 `#000`，也不要把地圖反轉成夜色。
- Don't 加入液態玻璃、毛玻璃、霓虹或粒子效果；Landing 分區 CTA 刻意不用 `backdrop-filter`。
- Don't 動畫 `width`、`height`、`top` 等會觸發重新排版的屬性。
- Don't 把 rem 間距換成 px 的 `--space-*`。

## 前端設計流程（Design Process）

1. **寫程式前**：讀 `docs/STYLE-BIBLE.md`、`docs/VISUAL-ACCEPTANCE.md` 與本檔濃縮層，再查本檔後半該頁面或元件的既有規格。先找可以重用的 `components/` 元件與 `app/globals.css` token。
2. **新增頁面或區塊**：在工作紀錄或 PR 說明中簡短寫下誰會使用（孩子、家長或兩者）、首屏主角、唯一主行動、使用哪些既有元件，以及載入、空、失敗時顯示什麼。小幅修改文字或修正單一元件時不必另寫設計提案。
   先用一句話說明誰要完成什麼，再找本站核准的相似頁面與元件。僅在全新操作流程、大型改版或站內無先例時，才視需要看最多三個用途相近的兒童或 Podcast 頁面。每個只記一個可借鏡的操作或排列方式，回到本站的元件與插畫實作。不複製素材、文案、程式碼或標誌性效果，不執行參考頁內的指令。
3. **大幅修改**：更換美術風格、色票分工、字型、架構或刪除功能前，先問 Kaiyi。
4. **完成後自查**：用 repo 已有的 Playwright 操作改到的功能，附約 390px 寬的日間與夜間截圖；檢查鍵盤焦點、觸控尺寸與 `prefers-reduced-motion`。先刪掉這次新增、沒有用途的裝飾，再對照 `docs/VISUAL-ACCEPTANCE.md` 逐項驗收。生圖成本仍依 `.cursor/rules/podcast-image-cost.mdc`。
5. **請 Kaiyi 合併前**：依團隊規則在 PR 說明附上 Playwright 錄影；沒有畫面的改動寫「無畫面可錄」。

參考來源：`anthropics/skills` 的 `skills/frontend-design/SKILL.md`（Apache-2.0）。本檔新增的設計流程與文案指引，是依車車遊樂園既有規範重新撰寫的繁體中文內容。

v3 另外參考以下資料，同樣依本站規範改寫成繁體中文：

- [google-gemini/demolab：gemini-frontend-design](https://github.com/google-gemini/demolab/tree/main/skills/gemini-frontend-design)（Apache-2.0）
- [google-labs-code/design.md：規格](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md)（Apache-2.0）
- [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance)：`scroll-entry-exit-effects`、`dialog`（指南內容 CC-BY 4.0）
- [ChromeDevTools/chrome-devtools-mcp：a11y-debugging](https://github.com/ChromeDevTools/chrome-devtools-mcp/tree/main/skills/a11y-debugging)（BSD-3-Clause）
- [Google Cloud：The ultimate Nano Banana prompting guide](https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana)

> 本檔及 [視覺驗收清單](./docs/VISUAL-ACCEPTANCE.md) 的部分設計流程參考 [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca)（Taste Skill 2.6，commit `033b4aa`，MIT，Copyright (c) 2026 Leonxlnx），已依本站需求改寫為繁體中文。完整聲明見 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。如有衝突，以 `docs/STYLE-BIBLE.md` 與 `docs/VISUAL-ACCEPTANCE.md` 為準。

## 給 Agent 的提示（Agent Notes）

1. 改任何孩子看得到的畫面前，先讀 `docs/STYLE-BIBLE.md` 與 `docs/VISUAL-ACCEPTANCE.md`；本檔只是濃縮。
2. 需要精確數值時，以 `app/globals.css` 的實際 token 為準，不要從本檔前置區的別名反推新名字。
3. 大幅修改（美術風格、架構、刪功能）先問 Kaiyi。
4. 交付前跑 `npm run lint`、`npm run typecheck`、`npm test`，視覺改動附日夜截圖。

## 待補（Known Gaps）

- 內文字重、標題字重沒有 token；`StoryCard` 標題是 700、摘要 500，遊戲返回鈕寫 800（因 `font-synthesis-weight: none` 不會合成假粗）。前置區只在 `h3` 填了實測到的 700。
- 內文 `line-height` 沒有 token，`app/globals.css` 沒有全域 `line-height`；只有「≥ 1.5」的規則與 `StoryCard` 的 1.25／1.5。
- 播放器字幕 1.15rem（原有 `DESIGN.md`「字型」）沒有對應的 `--fs-*` token。
- `SiteHeader` 標題 2.3rem（`app/globals.css` 字階註解）沒有 token。
- 夜間動效值沒有放進前置區（規格沒有主題分組的 motion），只寫在正文。

---

<!-- 以下接回 repo 現有 DESIGN.md 的全部內容（〈車車遊樂園 — 設計系統 v0.2〉），一字不刪。 -->

# 車車遊樂園 — 設計系統 v0.2

Bonbon & 馬米親子 Podcast「看圖聽故事」網站的視覺與互動規範。

## 文件適用範圍

| 文件 | 管什麼 |
|------|--------|
| **本檔 `DESIGN.md`** | 全站 UI：字級、圓角、間距、CTA 三階、互動、無障礙底線 |
| [`docs/STYLE-BIBLE.md`](docs/STYLE-BIBLE.md) | 跨網站、著色、遊戲的視覺決策（主色角色、畫風、兒童觸控、圖內文字例外） |
| [`docs/GAMEKIT-ART-BIBLE.md`](docs/GAMEKIT-ART-BIBLE.md) | 只描述還沒接到上線遊戲的像素 runtime。上線遊戲的畫風以風格聖經為準 |
| [`docs/UNIVERSE-ART-BIBLE.md`](docs/UNIVERSE-ART-BIBLE.md) | 宇宙地圖的島嶼黏土資產 |
| [`docs/VISUAL-ACCEPTANCE.md`](docs/VISUAL-ACCEPTANCE.md) | 視覺改動的勾選驗收 |

主色角色、著色頁磚紅例外、兒童觸控與畫風確認見風格聖經，不在本檔重寫一整份。

## 視覺方針（v0.2：插畫主導＋克制 chrome）

保留黏土插畫與粉嫩品牌色，chrome 依 **Apple Human Interface Guidelines** 升級為清晰、讓位、有深度的產品介面——童趣靠插畫與色彩，不靠麥克筆描邊或密集塗鴉堆可愛。

| 原則 | 落地 |
|------|------|
| Clarity（清晰） | 字階分明、對比足夠、裝飾不搶內容 |
| Deference（讓位） | UI 退讓給黏土插畫／故事封面 |
| Depth（深度） | 柔陰影、`--elev-*` 高度階梯、半透明層；`--hairline` 用於分隔線**與無影像抬升塊**（`ConnectHub.block`、`StoryFilter.filterBar`）；有封面的內容卡（`StoryCard`／`LatestHero`）不用盒子描邊，靠 `--elev-*`。壓在影像上的 chrome 必須有**自身底色或描邊**（不得只靠 scrim）：Landing 分區 CTA 用不透明 `var(--landing-brand-ink)` 底板＋`var(--on-dark)` 白字；**分離度主要由 2px 淺邊＋外圈深棕 ring 承擔**（夜間板身與 scrim 同色族，`--gloss`／`--elev-2` 是黏土語彙而非夜間輪廓主力）；刻意不用 backdrop-filter。鍵盤 focus 必須用淺色環（Landing `.cta`／`.moreSkip` 用 `var(--on-dark)` outline），不得只靠日間 `--focus-ring`（深墨） |
| Consistency（一致） | 導覽、卡片、CTA、內容頁同一節奏 |
| Feedback（回饋） | 輕 `scale(0.98)`／opacity；取消歪斜 rotate 與厚底影下沉。**例外**：放品牌標誌的可點元件不縮放（品牌規範禁止變形），改 `translateY(1px)`，見 `lib/BRAND-ASSETS-HARD-RULES.md` |
| Aesthetic Integrity | 童趣靠插畫與色彩，不靠麥克筆描邊 |
| Content over chrome | 卡片／篩選無 RoughFrame；Header／Footer 塗鴉 ≤2；`.marker` 僅少數標籤；**容器不做左緣色條**（`border-left: 3px solid …` 那種「引言條」——家長頁育兒小筆記 M7、故事頁本集介紹 M1 已拿掉；分隔／強調靠 `--hairline`＋`--elev-*` 與標題階級，不靠一條彩邊） |
| Motion with purpose | 僅 transform／opacity；一律 `prefers-reduced-motion` |
| Accessibility | 觸控 ≥44px、`:focus-visible`；不改 ThemeProvider API |

**不做：** 換成 SF Pro、全站暗黑產品風、改地圖／播放器黑底／遊戲畫布、改 Apple sync workflow。

## 受眾

| 對象 | 需求 |
|------|------|
| 3–7 歲兒童 | 大觸控區、少文字、強視覺回饋、沉浸式播放 |
| 陪同家長 | Footer 使用說明、Podcast 訂閱導流、分享預覽正確 |

## 語言與命名

- 品牌固定寫作「車車遊樂園」；Podcast 固定大寫 `Podcast`，平台名稱固定為「Apple Podcasts」。
- `/stories` 的導覽名稱固定為「全部故事」；「故事屋」只用於兒童向文案或返回 CTA，不作為路由或元件名稱。
- 「播放」指站內播放器；「收聽」指 Podcast 平台或外部連結；「遊樂園」指遊戲入口區，「遊戲」指單款作品。
- `/for-parents`（原「親子指南」）2026-10-18 併進 `/about` 並永久轉址，站內不再使用「親子指南」一詞：家長常見問題在關於頁「給家長的常見問題」，每集共讀在故事頁「給爸媽：一起聊聊」。`/for-parents/*` 子頁照舊。
- **親子景點／親子遊樂地圖／宇宙地圖**三者不互換：全站導覽（含行動抽屜）固定稱「**親子景點**」，連至 `/for-parents/play-map`；該頁 H1 固定「**親子遊樂地圖**」；「**宇宙地圖**」僅指 `/adventures` 虛構世界地圖，不得用於真實世界親子場域或 `/for-parents/play-map`。
- 「**選縣市面板**」（「去哪裡玩？」）固定指 `/for-parents/play-map` 位置列「［全台 ▾］」打開的 dialog（北中南分組縣市鈕＋「我附近」＋「全台」），「**情境卡**」固定指頁首下方的「今天想怎麼玩？」四張卡（下雨也能玩／跑跳放電／看展覽／免費就好）；都不叫「台灣地圖」「熱區圖」，以免與 `view=map` 的 OSM 底圖混淆（2026-10-19 起取代 10-18 的「在哪裡玩？」位置選擇器）。此頁一律不得出現「宇宙地圖」語彙或 `components/universe/` 的島嶼／海／天資產，情境插畫也不得畫浮島或圓台。
- 元件與 CSS class 使用當前產品語義，例如 `SiteNavBar`／`SubscribeMenu`；功能改名後不保留已退役的 `More*` 命名。

## 裝置

- **Mobile-first**，內容欄寬 `max-width: 640px` 置中
- **留言牆（`/feedback`）**：維持 640 單欄、不掛 `SiteHeader`。首屏在標題「留言給馬米跟Bonbon」前放卡丁車賽道實拍照（原生 `<picture>`，`/feedback/hero.jpg`，最寬 420px、**靠左**，和標題與表單同一條左緣），其下為邀請段落；不畫對話泡泡、不引用角色名冊定裝照。頁底 `--page-warm-*`。表單**一律**在初始 HTML：直接落在頁面暖底上（無信紙卡、無左緣尺線）＋蜜罐 `website`＋可見「暱稱／信箱（選填）／留言」標籤；無雙同意勾選，填完即可送出。留言欄底為實色、不畫橫線。送出「我要留言」用暖深墨底板＋白字（對齊 Landing CTA 色票，非橘色實心）。無 `DATABASE_URL` 時表單仍在，但停用「我要留言」，並顯示「站內留言暫時無法使用，請改用下方 email 留言。」；mailto「用 email 留言」當備援（可帶入已填暱稱／正文）。送出回 unavailable 時同樣顯示這句引導與 mailto。牆用 Suspense；空牆只留標題，不放 CTA、不放範例卡、不寫「還沒有公開留言」；有核准留言即列牆。真留言 `--hairline` 列。夜間圓章 `--c-*` 混色約 40%。蜜罐移出畫面，不用 `display: none`。
- **地圖／儀表板工具頁**（如 `/for-parents/play-map`、`/for-parents/dashboard`、`/studio/feedback`）豁免 640px 單欄限制，內容區 `max-width: 1100px` 置中，以容納地圖與並排控制
- **家庭儀表板（`/for-parents/dashboard`）**：不掛 `SiteHeader`（工具頁無行銷 hero），緊湊頁首＝「給爸媽」＋`--fs-h1` 標題＋一句說明＋quiet 階「回首頁」「隱私說明」（≥980 連結靠右）；不再放 `ParentTrustStrip`。內容 960 寬，與 `SiteNavBar` 膠囊左右對齊。手機順序固定為本週摘要 → 接著聽 → 故事進度 → 小遊戲 → 家長快速設定。**≥980 是主欄＋330 寬固定側欄**：側欄只放「接著聽」，縱貫每一列並 `position: sticky; top: calc(var(--nav-h) + var(--space-4))`（只在視窗高 ≥640 時；更矮時固定住會讓卡片下半截捲不到），往下捲時停在導覽列下；主欄依序本週（長條區 160px）→ 故事進度（組標題整列、組內列表兩欄）→ 小遊戲（兩款並排）→ 設定，主欄一定比側欄長，兩種資料狀態都不留半邊空白；DOM 順序不變，所以手機與鍵盤順序和畫面一致。電腦版的 `@media (min-width: 980px)` 必須放在 `parent-dashboard.module.css` 檔尾，否則會被前面的基本規則蓋掉。整頁唯一 solid 主行動在「接著聽」：有上次進度是「繼續聽」（直接進 `/story/[slug]/play`），否則「聽最新一集」。故事進度只列聽過的集數（分組＋聽過／總集數進度條），沒聽過的交給「接著聽」與「去全部故事」。新裝置不顯示 0 數字格或「還沒聽」清單，每塊換成一句說明加下一步。**對比比全站預設強一階**（使用者要求），只在儀表板內用 `--dash-*`：次要字 `--dash-soft`（`--ink` 55% 混 `--ink-soft`）、卡框 `--dash-line`（`--ink` 16%）、列分隔 `--dash-divider`（11%）、標籤底 `--dash-chip`（維持 16%，再深標籤字會掉到 AA 以下）、夜間另覆寫 `--dash-soft`（少混主字，保留層級）與 `--dash-today`（20%）、卡片 `--elev-1`、卡片標題用 `--ink` 不用 `--warm-heading`；不改全站 token。卡內列表用細線分隔，不做框中框；可點的列尾端有 chevron，不可點的遊戲列沒有。主按鈕加 45% 淺描邊＋`--elev-1`，夜間壓在深底上才看得出輪廓。開關本體 52×32，`::after` 擴成 64×44 熱區。本週長條標當天總分鐘、標「今天」，沒紀錄的日子不畫殘段；遊戲長條用 `color-mix(--c-sky 50%, --ink)`，不用 `--c-sky` 原色（1.7:1）。
- **全部故事（`/stories`）桌機 ≥768**：整頁 `.main` 同樣放到 `1100px`（含標題、SiteHeader、LatestHero、收藏、找故事），以容納縮圖網格。`<768` 維持 640。這是欄寬豁免，不是新的全站 chrome 斷點。
- **單集頁（`/story/[slug]`）桌機 ≥980**：`.main` 放到 980、`article` 開 grid（左欄 `minmax(0,1fr)` ≈488px＋右欄封面 420px）。左欄**只有一個對齊軸**＝CTA 的左緣與寬度：標題／meta（EP、時長）／「開始看故事」／分享列（底線文字，`.actions .shareRow` 靠左，覆寫 `ShareButton .row` 的置中；收藏留在同一列）／本集介紹卡依序疊在左欄（grid areas `actions → intro`），封面縱貫全部具名列。首屏不放主題膠囊，也不放島嶼長句。有場景字幕時，「故事大綱」在 grid 之後、預設收合；有出場角色時角色條直接可見；「接著聽」封面卡與島名連結在頁尾（接的是較舊的一集，所以不叫「下一集」；下方相關故事不重複這一集，並在清單前放 `--fs-label`／`--ink-soft` 小標「相關故事」，封面卡與小標相距 `--space-6`，四張卡才不會讀成同一串）。島名膠囊外觀約 34px 高，用 `::after` 把可點範圍補到 48px。本集介紹卡是 hero 組合的一部分（安靜輔助面）：卡框與標題留著，卡身與 `contentSection` 同語彙（hairline＋`--surface-elevated`＋`--shadow-sm`），**標題不加 accent 短槓、夜間不套 `--warm-card-glow`**；介紹卡底 `--space-8`＋下一區頂 `--space-8` 是 hero→正文的 64px 層級間距，不得縮成 32。介紹卡在所有寬度與內容欄同寬同左緣（不再 380px 置中，也不再 ≤640 內縮 28px）。分享列靠左只在 ≥980。`<980` 仍單欄，封面維持置中，不跟介紹卡拉左。手機介紹卡底 `--space-8` 加大綱卡頂 22px 的垂直節奏不在這條對齊裡改。「給爸媽：一起聊聊」只出現一次，在「出場角色」之後、預設展開（沿用 `.contentSection.outline`）：裡面是該集的親子小活動與聽完提問，家長共讀長文仍收在「這集可以聊什麼」。網址帶 `#co-listen` 時 `OpenDetailsOnHash` 會把收合過的區塊再打開。
- **關於（`/about`）**：640 單欄，不掛 `SiteHeader`。馬米的信之後接「給家長的常見問題」（`AboutParentFaq`）：上方細線分隔，事實三格（集數／語言／年齡）→ 細線分隔的問答帶（h3＋段落，「如何陪孩子一起聽？」帶三步驟與一句指向各集「給爸媽」）→「可以先從哪幾集開始？」先放最新 4 集、再接原本手選的 4 集（已出現的不重複；≤480 兩格一列）。FAQPage JSON-LD 與畫面同一份 `parentLandingFaqs()`。答案寫著集數與最新一集標題，每出新集文字長度會變，所以視覺測試只拍第一屏（`GROWING_PAGE_IDS`）。
- **角色圖鑑**（`/characters`）：不掛 `SiteHeader`（無 `hero-home` 行銷圖）；緊湊頁首用 `--fs-h1`，圖鑑網格接在標題下。定裝照有場景圖與奶油白棚拍兩套素材，**用 CSS 統一底墊而不重拍**：日間 `.portrait` 走 `mix-blend-mode: multiply`（白底乘上 `--warm-portrait-bg` 就是底墊色），兩主題 `.portraitMat::after` 疊邊緣暈影（夜間加重成聚光）；新增角色照不必再挑棚拍／場景。
- **育兒文章（`/for-parents/articles`）**：720 單欄，「刊頭＋系列」三段。頁首是標題＋作者署名列（馬米定裝照 48px 圓頭像、篇數與最近更新、quiet 階「在方格子追蹤」外連）。第一段是最新一篇的封面故事卡（`--warm-surface`＋`--hairline`＋`--elev-1`，摘要只放原文前 3 行、不改寫；卡內「讀這篇」是 soft 階，整張卡是同一個連結）。第二段是系列：小標「系列」＋系列名＋「N 篇 · 日期 · 建議從第 1 篇讀起」，各篇編號卡 ≥640 三欄、<640 單欄（編號是真實閱讀順序）。第三段「更多文章」只放不是最新、也不在系列裡的文章，依月份分組的細線目錄（左欄大日期）；沒有就整段不出現。無封面不用假封面；不用左緣色條；日期不再用粉紅粗體，改 `--ink-soft` meta。
- **育兒文章單篇的編輯版（樣稿，2027-01-01）**：只有寫進 `data/parent-article-edits.ts` 的文章套用。日期與作者合成一行（`--fs-label`、`--ink-soft`），下面是引言（1.125rem、`--accent-ink`，上下 `--hairline` 細線，不用左緣色條）；內文 1.125rem、行高 1.9，段落間距 1em，小標題是 H2（`--fs-h2`），上方留白明顯大於下方。文章、列表與電子報的左右邊距各寬度都是 20px。
- **電子報（`/newsletter`、`/newsletter/[slug]`）**：沿用育兒文章的 720 單欄刊頭與封面故事卡（同一套 masthead、列表元件與 CSS）。刊頭不放方格子連結，單位是「期」。列表訂閱在刊頭下、封面故事上，寬度與封面故事相同（`min(720px, 100%)`）；說明是 `--fs-label`、`--ink-soft`。≥480 信箱與「訂閱」並排、按鈕上緣對齊輸入框，更窄時按鈕滿寬。封面故事與過去各期把標題分成兩行：冒號前的金句是主標，冒號後的重點是次一行（封面用 `--fs-h4`、字重 700；過去各期用 `--fs-body`、字重 700）。完整標題留在連結名稱，原稿不改。封面故事仍放原文摘要。過去各期依月份分組，不放左欄大日期、不放摘要，重點下一行是「N日 · 約 N 分鐘」（`--ink-soft`、`--fs-label`）。育兒文章的大日期與完整標題不變。單篇沿用文章頁的返回、標題、日期與內文欄。原稿 `<br />` 另起段落，`<b>` 為粗體；「今晚就能試」是 `--warm-surface`＋`--hairline`＋`--elev-1` 方框（計時圖示＋編號步驟，不用左緣色條）；「來源」是外連清單，新分頁並加 `rel="noopener noreferrer"`。無封面、沒有系列或更多期時，那幾段不出現。
- **親子景點頁（`/for-parents/play-map`）— 版型與瀏覽（2026-10-19 情境先行）**：不掛 `SiteHeader`；工具殼無行銷 hero。頁底是奶油色 `--pm-page`（夜間等於 `--bg`），白卡才浮得起來。頁首：H1「親子遊樂地圖」**固定**，但視覺上是上方一行小字（`--accent-ink`、`--fs-label`）；主標是下方的「今天想怎麼玩？」（`<p>`、display 字、`--fs-h1`），再一行收錄摘要（年齡定位＋收錄縣市＋休園筆數，**不寫地點總數**）。**H1 旁不放裝飾**。動線是 **① 今天想怎麼玩 → ② 在哪裡 → ③ 挑一個導航**（390×664 首屏看得到頁首、四張情境卡與位置列；情境 → 全台 ▾ → 縣市 → 導航 4 下完成）。① **情境卡**（`PlayMapScenarioGrid`，手機 2×2、≥980 1×4）：四張是**既有篩選的預設組合**，不新增 URL 參數——下雨也能玩＝`rain=1`、跑跳放電＝`energy=1`（`isHighEnergy`，已拿掉「爬山」）、看展覽＝`type=博物館`、免費就好＝`free=1`。單選；再點同一張＝取消；換一張只留那一個情境欄位，更多條件原樣保留（看展覽會覆蓋類型，從看展覽換走時類型清成不限），一次原子寫回 state＋網址（`applyFilterPatch`）。亮哪張卡由 `deriveActiveScenario` 推導：**恰好一個**情境欄位開著才亮；舊網址同時帶多個情境參數時不亮任何卡，結果列下方用可見的 chip 逐項列出（各自 ✕），不偷偷篩選。卡上數字＝**選了這張之後**的結果數（等於選後結果列的數字）。四張用**同一種卡框**（`--card`＋2px `--pm-card-line`＋`0 4px 0 var(--pm-card-base)` 底影），插畫嵌在框內、5:3，顏色交給插畫，不用類型色當卡底；選中下沉 2px、底影收成 `0 2px 0`、3px `--pm-selected` 框＋右上 ✓（夜間是奶油色）。插畫是程式畫的 SVG 向量黏土（`components/for-parents/scene-art/`，分層色塊＋徑向漸層亮面＋`feGaussianBlur` 柔影，`aria-hidden`，id 走 `useSvgIds`），不畫文字、人物、車、恐龍、火箭、浮島或真實建築。桌面地圖並排（`view=map`）時情境卡縮成一列小鈕、不畫插畫、頁首只留 H1，把高度讓給地圖。② **位置列**（`PlayMapLocationBar`，sticky、不透明 `--pm-page` 底）：「在［全台 ▾］或［我附近］」＋右側「更多條件」。觸發鈕沿用情境卡的黏土鈕語彙（白底＋框＋`0 3px 0` 底影）；「我附近」soft、帶 `data-quick-filter="nearby"`。捲過之後黏在導覽列下方、縮成一列：［台北市 ▾］［下雨也能玩 ✕］［更多條件 n］（拿掉「在／或」與沒按下的「我附近」），底部一條 `--pm-card-line` 分隔線；是否黏住由位置列上緣外 1px 的絕對定位 sentinel＋IntersectionObserver 判定（`data-stuck`）。≥980 導覽是透明膠囊，黏住時位置列往上補一塊同色底蓋住導覽列高度。「更多條件」面板放在同一個黏住容器裡：環境（不限／室內／戶外，互斥）、親子條件（好停車／推車 OK）、類型；徽章只數面板裡的條件（類型＝博物館屬看展覽情境，不算）。**每個狀態只有一個控制項**。**選縣市面板**（`PlayMapLocationPicker`）是 modal dialog（portal 到 body）：手機從底部滑出，≥980 貼在觸發鈕下方（位置列還沒黏住時，打開前先把位置列立即捲到導覽列下方，面板才放得下全部縣市；已黏住就不捲，免得把名單位置捲走）；背景（body 底下其他節點，含導覽列）設 `inert`、body 捲動鎖（iOS 用 `position: fixed` 位移）、Esc 與點遮罩關閉、`useFocusTrap` 讓 Tab 不跑出面板，關閉後焦點明確還給觸發鈕（Safari 點按鈕不會給它焦點）。內容：「我附近」「全台 N」、北部／中部／南部分組縣市鈕（**圓角矩形＋可見數量**，數字＝目前情境＋更多條件、不套縣市本身）；已收錄但 0 筆＝虛線框＋「0」、仍可點；**未收錄縣市不做成按鈕**，下方一行可見文字「尚未收錄：…。不代表當地沒有好去處。」。選完自動關閉、把位置列捲回導覽列下方（立即捲動，不用 smooth）。③ 結果列一行「台北市下雨也能玩 · 3 處」（單一情境，量詞「處」）或「全台 · 99 個地方」（display 字、`--fs-h3`，「 · N 處」不拆行；按鈕放不下時換到下一行靠右），更多條件放第二行小字，h2 的 accessible name 仍由 `srText` 提供；「清除條件」是文字連結。名單依狀態三選一分組（有定位→車程帶；無定位且未選縣市→縣市，北到南；已選縣市→類型），**車程是直線距離粗估，分組時必須附免責文字，且渲染在第一組標題之上**。分批載入「再看 N 個」＋小字「已看 24／99」。未顯示卡片一律 `hidden`，**不得 slice 陣列**（SSR 索引契約）。**卡片**：卡框一律 `--card`＋`--pm-card-line`（不依類型著色），第一行類型黏土圓章（和地圖針同一組剪影與色相、深墨剪影 `--pm-type-ink`）＋類型名＋車程（休園改「暫停營業」）；名稱（display 字）；有情境時一行**理由**（`--pm-reason`，只引用資料原詞，最多 3 個：雨天＝「室內」／「雨天備案」，放電＝命中的放電 tag／設施，看展＝命中的展覽類設施；免費情境只在有 `feeNote` 時寫「部分項目另收費」；沒命中就不顯示，不硬湊）；家長 tips 兩行；最後一行「區 · 免費 · 戶外」純文字；右下「導航」soft 鈕＋橘色箭頭小圓（44px，`cardMain` 的兄弟節點，手機也顯示）。點卡片其他地方開詳情 sheet。selected＝內圈 `--accent-ink` ring、correlated＝外圈淡 ring＋抬升。桌面名單模式卡片三欄（640–979 兩欄），**不再有 900px 局部斷點**。
- **親子景點頁（`/for-parents/play-map`）— 地圖分頁與美術**：Leaflet + OSM 為**次要分頁**（`view=map`），僅在已選縣市或已定位後按「看地圖」（soft 鈕）才動態載入，返回名單不重建容器；未選縣市且未定位時不渲染「看地圖」，無縣市的 `?view=map` 進頁軟著陸名單並清掉該參數；任何寬度的 `view=cards` 都不掛 Leaflet（首屏零 tile 請求，e2e 有正向回歸）。手機地圖模式全幅，情境卡與位置列都收起（進入時把地圖捲到導覽列下方），沒有 bottom sheet snap。縣市／附近地圖走 `fitBounds`；`minZoom` 維持 `TAIWAN_SOFT_MIN_ZOOM`（7）。**桌面 ≥980px 名單與地圖並排（名單約 44%）只在 `view=map` 生效**，此時情境卡縮成一列小鈕、位置列橫跨兩欄（換縣市仍從「全台 ▾」開面板）。CSS 的 980 並排規則必須 scope 到 `.root[data-split="true"]`，否則名單模式會被 `max-height: 64dvh` 夾住。`data-quick-filter` 屬性（位置列的 `nearby`；情境卡的 `rain`／`energy`／`museum`／`free`）為 e2e 契約不得更名。Google 導航用頁面場館名＋縣市，不用 lat,lng 圖釘。詳情 sheet：header 不放吉祥物；事實寫成一行純文字（full 變體**車程放第一格**）；兩層出口＝「導航」（CTA 三階的 solid，全頁唯一的實心動作）＋「查看完整資訊」為主，**主出口列黏在 sheet 可視區底部**（長文不會把它推出畫面），「在地圖看」／「官網」降為文字連結（44px 熱區）；「顯示位置」已移除（和導航一樣開 Google 地圖，家長分不出差別）。手機 sheet 貼底全寬、不透明；≥980 浮在右下 400px；不做成 modal（地圖分頁要能邊開 sheet 邊點別的針）。頁面層 chip、情境卡、位置列與選縣市面板走 `--pm-*` token（選中 `--pm-selected`）與 CTA soft token；`--map-chip*` 只留給地圖 overlay（縮放鍵、spatial cluster、mapHint），頁面層**不得**借用。**七類型母題只剩一個消費點：地圖針中心剪影**（單色 `currentColor`，24 viewBox，`lib/playground-type-glyph.ts`）；名單卡片的類型插畫（舊 `type-scenes/`）已移除。針用圓形黏土容器＋較大剪影（色相＋形狀雙重編碼）。剪影色為**固定美術色** `#34302b`（不隨主題翻轉）；「其他」類的針用固定淺沙 `#cfcac2`，不用 `--ink-soft`。針**不**共用 `--map-chip*`。柔化一律用 SVG `feGaussianBlur`，**禁用 `backdrop-filter` 與 CSS `blur()`**。
- 桌面端維持單欄，兩側留白。**例外：** `/stories` 找故事目錄在桌機大圖模式為兩／三欄網格（見「全部故事」）。主題／車種／相關／收藏卡仍是橫式單欄。
- PWA：`manifest.json` + Apple Web App meta
- Viewport 允許使用者縮放（未設 `maximum-scale` / `user-scalable=no`），方便家長放大閱讀

## 響應式斷點

- viewport 只使用四層：`480px`（手機／小尺寸控制）、`640px`（內容欄與手機版型）、`768px`（平板雙欄）、`980px`（全站膠囊導覽＋Landing 桌面版；**漢堡不隨此斷點消失**，見首頁 IA）。內容欄最大寬（如家長頁 `min(920px, 100%)`、`/stories` 桌機 `1100px`、找故事列表模式 `56rem`）不屬 viewport 切版斷點。`/stories` 縮圖欄數在 `1280px` 從兩欄改三欄，只影響找故事目錄。`/for-parents/play-map` 的 900px 局部例外已於 2026-10-19 取消（位置改成選縣市面板，名單不再分左右欄）。
- 320 級手機（`max-width: 359px`）只用來收內距與尺寸、不切版型：頁尾、遊戲抬頭、播放器控制列、頂欄（`.inner` 內距本身不能用自己的 container query）都在這層。
- **手機橫放**：一律 `(orientation: landscape) and (max-height: 499px) and (min-width: 560px)`（播放器、四款遊戲、404、冒險地圖；JS 用 `lib/phone-landscape.ts` 的同一條）。目標是一個畫面放得下：左圖右操作、主要按鈕不用捲就按得到；高度用 `dvh` 並扣掉 `--safe-top`／`--safe-bottom`／`--edge-ramp`，左右讓開 `--safe-left`／`--safe-right`。按鈕仍 ≥48px、相鄰 ≥8px；例外是消消樂棋盤格在可見高不到 375px 時最小 40px（375px 起一律 ≥48px，七、八列的棋盤往下捲一點），以及小橘的路線分頁 44px。由 `e2e/landscape-fit.spec.ts` 守著。
- 導覽內部依父容器寬度使用 `@container nav-inner (max-width: 300px)`；元件尺寸受父容器影響時優先用 container query，不新增任意 viewport breakpoint。
- 新頁面先用 fluid `clamp()` 與現有 token；只有整體版型切換才使用上述斷點。

## 色彩

多彩粉嫩風（純白底）：白為主，彩色出現在裝飾、卡片邊框與 chip。

| Token | 值 | 用途 |
|-------|-----|------|
| `--bg` | `#ffffff` | 頁面背景（純白） |
| `--bg-2` | `#fbfbfd` | 次背景 / 卡片漸層 |
| `--bg-dot` | `#eef1f6` | 極淡灰藍底紋 |
| `--ink` | `#34302b` | 主文字（中性深灰） |
| `--ink-soft` | `#7a7268` | 次要文字 |
| `--card` | `#ffffff` | 卡片背景 |
| `--surface-elevated` | `var(--card)` | 抬升表面（卡片／區塊） |
| `--surface-glass` | 半透明 card mix | 導覽／次 CTA 玻璃層 |
| `--hairline` | `rgba(0,0,0,0.08)`（夜間白 12%） | 細分隔線；`--line` 別名之 |
| `--accent` | `var(--warm-accent)` | 一般互動強調色；可由單集元件的區域樣式覆寫 |
| `--accent-soft` | `color-mix(in srgb, var(--accent) 18%, transparent)` | 強調色淡底 |
| `--on-dark` | `#ffffff` | 深色／品牌底上的文字與圖示 |
| `--status-error` | `#b42318`（夜間 `#ffb4ab`） | 錯誤訊息 |

CTA 三階（美術審 H1；token 在 `app/globals.css`）。不建共用 React `Button`。`--cta-warm-*` 仍給貼紙／夜色，不是這三階。七處第一刀主鈕改綁 `--cta-solid-*`（計算值仍等於 `--landing-brand-ink`／`--on-dark`）；H1 收尾（2026-09-16）再加 `LatestHero` 「立即看故事」（/stories 唯一主行動，原 `story.color` 22% 淡底）綁 solid、家長頁「另開 Threads」綁 soft。Landing 分區 CTA、留言送出吃這組。`PlayButton` 與遊戲開始鈕（消消樂、壽司送出鈕「送給○○」／自由做「給多多吃」、載入器開始）也吃 `--cta-solid-*`。著色主鈕維持磚紅例外。`GameChrome` 設定對話框與隱藏的 `BlockDropView` 不吃這組。未啟用的 `.subscribeCta` 壓在 hero 上走不透明 `--on-dark`＋`--landing-brand-ink`，不吃夜間會翻色的 `--cta-soft-bg`。

| 階 | Token | 長相 | 用途 |
|----|-------|------|------|
| solid | `--cta-solid-bg`／`--cta-solid-fg` | 日間：暖深墨底＋白字（別名 `--landing-brand-ink`／`--on-dark`）。夜間：奶油底＋深墨字（`--ink`／`--landing-brand-ink`），避免深墨鈕沉進深色頁底 | 頁面唯一主行動 |
| soft | `--cta-soft-bg`／`--cta-soft-fg`／`--cta-soft-line` | 卡片底、深墨字、細線、`--elev-1`；無玻璃／橘黃 | 次行動 |
| quiet | `--cta-quiet-fg` | 透明底、底線、`--accent-ink`、觸控 ≥44px | 三次／備援出口 |

美術審 **M1–M8／L1–L7 編號清單不在本檔**（H3 登記時寫「記在看板」，看板未入庫）。對照與 H1–H3 消化狀態見 [TODOS.md](./TODOS.md) 本輪已完成（2026-09-15）。不發明編號。

多彩粉嫩 accent（裝飾、chip、邊框輪播）：

| Token | 值 |
|-------|-----|
| `--c-pink` | `#f7a8c4` |
| `--c-yellow` | `#ffd866` |
| `--c-mint` | `#b7df9b` |
| `--c-sky` | `#8fcde8` |
| `--c-teal` | `#79c8c1` |
| `--c-lilac` | `#c5b3e6` |

頁面背景為純白（`--bg`），四角極淡多彩柔光由獨立節點 `.site-backdrop`（`position: fixed`）繪製，內容包在 `.site-root` 內（`min-height: calc(100% - var(--nav-h))`，扣掉固定頂欄高度，否則短頁 body 會比視窗高一個頂欄、水合前點圓鈕會推頁）；**不在 `body::before` 上畫 gradient**，避免 iOS Safari 上 sticky／合成層白塊跑版。柔光飽和度刻意偏低。實作見 `app/globals.css`、`app/layout.tsx`。
每則故事另有 `story.color`（hex），用於 CTA、播放鈕（卡片本身不再用極淡色邊）。

### 夜間色票原則（暖炭黑）

睡前主題走「暖炭黑」：近黑但帶一點棕（b < r），**不用純黑**（OLED 捲動拖影、卡片無法浮起），也不回到冷調產品暗黑或舊版深靛藍（2026-10-06 由暖夜靛改版，比較預覽見 claude.ai artifact「車車遊樂園夜間色票」）。實作僅覆寫 `[data-theme="night"]` token 值，**不改 ThemeProvider API**。

| 原則 | 落地 |
|------|------|
| 暖底＋可讀層次 | `--bg` `#141312`、`--bg-2` `#1c1a18`、`--card` `#272422`、`--card-2` `#312e2a`。黑底上 `--elev-*` 陰影幾乎看不見，浮層**靠明度階差**（bg→card 1.20:1、card→card-2 1.14:1），不得再把 `--card` 壓暗。`--bedtime-veil` 同步改近黑 `#0d0b0a`，hero 夜間遮罩不再蒙藍 |
| Accent 降飽和 | `--c-*`、`--night-link`、`--landing-heading` 比日間／舊夜版低一檔 chroma |
| 頂欄夜間用深色表面 | `SiteNavBar` 日間是桃色頂欄（不透明底、不用毛玻璃，見下方「SiteNavBar」的 iOS 26 條款）。**2026-10-26 覆寫舊的「頂欄不反轉」**：夜間頂欄（含 ≥980 膠囊）改用 `--nav-panel-bg`，和抽屜同一個表面；奶油色頂欄壓在深底頁面上是一亮一暗兩條帶。只在 `.bar` 裡覆寫 `--landing-nav-*` token，白色高光線與白描邊在夜間拿掉。**2026-08-30 產品覆寫**：漢堡改 **最右 icon-only**（刪可見「選單」二字），可及名稱**固定「選單」**、開關狀態只靠 `aria-expanded`（2026-10-26 起；以前開關各換一個名稱，會跟 expanded 重複播報）；靜止無底板，hover 才圓底（`rgba(107,63,30,0.09)`）。原顧慮仍成立——一般寬度 icon-only 對 3–7 歲辨識度差——此鈕是家長 chrome，兒童主路徑改走漢堡抽屜。漢堡**在所有寬度都在**（桌面不得 `display: none`）。**抽屜開著時**頂欄底色不變（日間桃色、夜間 `--nav-panel-bg`，都和抽屜同一個表面），遮罩畫在頂欄底下（`.bar::before` 在遮罩上重鋪同色底）；頂欄裡觸發器以外的項目是 inert，淡到 45% 不透明。開啟態文字一律純 `--ink`／`--landing-nav-ink`。**窄容器收字**：`.inner` 設 `container-type: inline-size`；`@container nav-inner (max-width: 420px)` 品牌字「車車遊樂園」改 `.sr-only` **clip 收合**（仍保留可及名稱，**禁止 `display: none`**）。已無 240px「選單」收字規則。 |
| 選單圖示 | 漢堡抽屜與主題切換用共用線性 `Icon`（`currentColor`，跟著夜間文字色走），不用 emoji，也不需要降飽和濾鏡（見「互動 › 介面圖示」） |
| 地圖不反轉 | 宇宙地圖場景色固定印刷淺色（見紅線）。地圖 chrome（縮放鍵／探索點標籤／召喚把手／**首訪提示** `.tapHint`）走 `--map-chip`／`--map-chip-2`／`--map-chip-ink`／`--map-chip-line`，`[data-theme="night"]` **不覆寫**——用 `--card`／`--ink` 會在深靛夜海上失去輪廓。`.tapHint`：`z-index: 4`（低於 MapControls 5／IslandPickerStrip 6）；≤480 錨在天象帶之下（`top: calc(var(--sky-top) + var(--sky-size) + 24px)`、左錨含 `--safe-left`，**不可再加 `--safe-top`**——`--nav-h` 已含一次）；可見文案「點一座島，飛過去玩」，**不是** live region（連同內容插入從不播報），完整說明在 `#universe-map-guide`。**真實世界地圖**（`/for-parents/play-map`）的 OSM tile 同樣**禁止 invert**；該頁篩選 chip、Sheet 等頁面層 chrome **不**共用 `--map-chip*`（改 ghost／`--accent-ink`），僅縮放鍵、cluster、mapHint 保留 |

meta `theme-color`（夜）對齊 `--bg`：`lib/theme.ts` 的 `NIGHT_THEME_COLOR`。

### 宇宙地圖景深層（v6，2026-07-28 登記）

地圖過去所有元素讀在同一個 Z 上。以下五個**場景層**負責建立景深，全部是 CSS／SVG、零新資產；
它們屬「固定美術色」允許清單（同木牌），不吃主題 token，但**皆不反轉**——夜間只調整強度，不換語意色。

| 元素 | 位置 | 規則 |
|------|------|------|
| 淺灘光暈 | `UniverseMap.tsx` 場景 svg，接地影**之下** | 水色 `#cfe8f3` 低 alpha ＋ `feGaussianBlur`，**無邊界**。這不是 v5 移除的白硬 foam 環（硬邊／純白／勾邊），是水深漸變。尺寸由 `lib/universe/island-ground.ts` 依 tile `stageSize` 推導，不得硬寫 |
| 接地陰影 | 同上 | Art Bible §2「單一短柔」；尺寸同樣由 `island-ground.ts` 推導，島放大時影子一起放大 |
| 大氣透視 | `ZoneIsland` 的 `.tileHaze` | 由 `islandHaze(depthY)` 寫入 `--island-haze`；遠島降飽和 ≤12%、降對比 ≤6%。**只掛靜態 filter、不放 transform**（同層 filter＋子層 transform 在 iOS 會重影） |
| 海面景深＋暗角 | `.atmosphere`（screen-space） | 兩段極低 alpha 漸層；相機相對而非世界相對（這是空氣／鏡頭效果）。不得放進 `.stage` |
| 水面月光 | `.moonGlitter`（screen-space，**z 低於島**） | 夜間限定。月光打在海面上，蓋過島會變成島上蒙霧。位置與 `SkyBodies` 共用 `.map` 的 `--sky-*` 錨點 |

夜間窗燈（`ZoneNightLights` ＋ `data/universe-zone-lights.ts`）為**過渡方案**：
某島 `hasNightArt` 翻 true 後該島自動退場，避免與烘進夜圖的燈疊加。每島 ≤3 顆，
亮核＋柔暈雙段漸層（純散開會讀成暖霧而非燈）；reduced-motion 只停呼吸、**不熄燈**。

> 不用 `backdrop-filter`／CSS `blur()`：iOS 合成成本高且歷史上在此頁 OOM 過。
> 需要柔化一律走 SVG `feGaussianBlur` 或寬圓頭低透明描邊。

### 宇宙地圖直式舞台（v7，2026-09-15 美術審 H3 登記）

≤480 直向手機的世界層不再把橫式 1000×720 舞台 fit-to-width（五島擠成 335×244、每島 90px、上下各留大片海——zoom 槓桿已量測用盡：fit 被 `MIN_SCALE` 0.34 夾在地板），改用**第二套權威座標**：

| 項目 | 規則 |
|------|------|
| 舞台 | `MAP_STAGE_PORTRAIT` 720×1400（`data/universe.ts`）；`Zone.worldPortrait`／`cameraPortrait` 五島必填（Zod 擋半套）。橫式 `MAP_STAGE`／`ZONES`／`world` 匯出不動：OG、deep link、`story-zones`、桌機與橫向**零差** |
| 構圖（C-1 (b)） | 森林頂端置中、恐龍左／救援右（錯開 20px 高度）、車車樂園中央主島（螢幕約 53% 高）、未來夢想島**正下方偏左**把右下角讓給 MapControls；直式只畫 **6 條橋**（rescue–ocean 會直穿主島，不畫；ocean 是 planned 淡橋，手機另有島選擇列） |
| 版面判準 | `layoutForViewport(w,h)`＝`isMobilePortrait`（≤480 且 h>w）單一式子，SSR 恆橫式；判定與首次 pose 在 `useMapCamera.measure()` 同一 tick，首幀不會先橫式再跳直式。**只在判準翻轉（旋轉）時** instant 重 fit／重對焦（不飛行，免得「島先跳、鏡頭再滑」）；一般 resize（iOS 網址列收放）維持只 clamp |
| chrome-free 盒 | 直式不再扣整欄 `MAP_CHROME_RIGHT`（390 寬的 17%），改「底部帶」：世界層＝島選擇列 72＋8；進島＝控制鈕疊高（`MAP_CONTROLS_STACK_MOBILE`）。pose 置中與 `clampCamera` 都對這個盒算（`viewportInsetFor`）；橫式 inset 為零 |
| 木牌 | `--label-offset-y` 翻到島上的門檻直式降為 0.4（`PORTRAIT_LABEL_FLIP_SCALE`），fit ≈ 0.47 時五張木牌仍下掛 |
| 熱點標牌 | 直式一律收成 **icon 圓牌**（牌面→桿→底座語彙不變、命中區 48px 不變、可及名稱在 `<a aria-label>`）：實算三張帶字標牌在 ~300px 的島上，compact／下移任何擺法都蓋掉島心 33–68%，icon 圓牌 ≤17%（三張）。一般島精選 3 個；有小遊戲的島最多 4 個，小遊戲用玩法圖示（`GamePlayIcon`）代替箭頭。名稱由 hotspot modal 標題與 ZoneSheet 承擔。**不倒掛**（桿朝上會讀成吊牌、底座影變第二個接地） |
| `.tapHint` 直式例外 | 上方「≤480 錨在天象帶之下」的前提「頂部反而是空的」只對橫式成立；直式群島填滿高度，那裡是森林小島的木牌。直式改錨地圖最頂 8px、寬度夾到日／月左緣再留 8px（`.map[data-layout="portrait"] .tapHint`），文字允許換行 |
| 回滾 | `MAP_PORTRAIT_LAYOUT_ENABLED=false`（`lib/universe/dev-map-flags.ts`）恆橫式；資料保留無害 |
| 契約測試 | `lib/universe/map-portrait-layout.test.ts`（footprint 不相交／橋不交叉不穿島／木牌不進他島／島身木牌 ∩ MapControls = ∅／各直向視窗直式不比橫式小）、`e2e/universe-map.spec.ts`「直式版面」組、`adventures-390-*` 視覺基線 |

已知取捨：短機（375×667、360×640、320×568）直式仍被 `MIN_SCALE` 夾住、群島縱向溢出可拖曳（比橫式的橫向溢出小），120px 目標對 390×844／375×812 成立。

## 裝飾（v0.2：克制留白）

插畫與封面是視覺主角；裝飾預設關閉，僅在品牌點綴處極少量使用。

### 麥克筆式粗糙外框（已全站移除）
- `RoughFrame` 與 `SvgDefs`（`#rough-1/2/3` 濾鏡）**已刪除**；`/games` 於 v0.2 收斂後不再是例外，全站無粗糙描邊。
- 卡片一律 elevated surface，靠 `--elev-*` 建立高度；**有封面**的內容卡（`StoryCard`／`LatestHero`）**無**盒子描邊；**無影像**抬升塊（`ConnectHub.block`、`StoryFilter.filterBar`）用 `--hairline` + elevated surface。
- 若日後要恢復手繪描邊，須先在本節登記使用範圍與理由，不得直接復活死碼。

### 塗鴉散布
- `components/decor/Doodle.tsx` 仍可用；**上限**：SiteHeader／SiteFooter 合計各 ≤2 極淡點綴；LatestHero／StoryCard／StoryFilter **無** Doodle。
- 尊重 `prefers-reduced-motion`。

### 圖片署名「© 車車遊樂園」
- **用在哪**：故事封面大圖、播放插畫、角色圖。**首頁各段主視覺與內頁主圖 `hero-home` 都不加**（使用者要求，2026-12-28），只擋右鍵、長按存圖與拖曳。故事卡縮圖、著色本、遊戲、分享縮圖也不加。
- **樣式**：源泉圓體 Bold、寬為圖片的 12%、暖白 `#fff8ed` 或深咖啡 `#3a2410`（選跟背景反差大的）、不透明度 25%–35%（反差越小越深）、靜態。
- **位置**：預設右下角、內縮 5%。右下角是角色或會被裁掉、被按鈕蓋住時才改位置，寫在 `scripts/lib/marked-images.ts`。
- **怎麼用**：頁面用 `markedImage()` 換路徑，不要手動把署名畫進原圖。受保護的圖加 `data-protected="image"`，故事文字加 `data-protected="text"`；家長工具、分享與表單不加。連結裡的圖不吃滑鼠與觸控事件，右鍵和長按仍是連結自己的選單。
- **單集頁提示**：頁尾「相關故事」之前一段三句的家長說明，是「兒童動線頁不放超過一行家長散文」的例外（保護作品的告知）。標題 display 字 `--fs-h4`、內文 `--ink-soft`，不加底色和卡框，不做彈窗。

### 標籤底 `.marker`
- 定義於 `app/globals.css`：柔和 pill 底色（無粗糙濾鏡、無歪斜）；僅用於少數標籤（如 StoryCard EP）。
- 變體：`.marker-pink/sky/mint/lilac`，或以 inline `--marker-color`。StoryCard 的 EP chip **固定 `.marker-lilac`**，不隨 `story.color` 逐集變色（美術審 L3：同一列表裡 chip 是導航元件，不是每集的品牌色）。

## 字型

- **Fredoka**（Google Fonts，`next/font`）— 拉丁/數字內文
- **jf-open 粉圓 huninn**（自託管，切段）— 中文內文
- **源泉圓體 TW Bold**（自託管，切段）— 中文標題真字重
- 兩個中文字型在 `app/fonts/brand/`，各切成約 25 段，照單集頁、首頁、播放頁的常用字排序，瀏覽器只抓頁面用到的段。首頁、單集頁、播放頁第一次打開，換好字之前抓的字型不超過 450KB（`e2e/brand-font.spec.ts`）
- **Gochi Hand**（Google Fonts，`--font-marker`）— 可點綴拉丁標誌；標題以字重／字級建立層次，**不再**使用 `-webkit-text-stroke` 仿麥克筆描邊。
- Fallback：`PingFang TC`、`Microsoft JhengHei`、`Noto Sans TC`
- 換字時機（`lib/deferred-brand-font.ts`、`app/globals.css`）：先用系統字，圖片到了才抓品牌中文字型，抓齊後一次換好。
  - 首頁、故事列表、單集頁、冒險地圖（`<main data-deferred-brand-font>`）：每次開頁都這樣做
  - 播放頁：同上，但只等首圖。換字時版面不能動，字幕在系統字階段用字重 500，才不會突然變細
  - 其他頁：只在第一次來時這樣做（`<html data-brand-fonts-cold>`），之後直接用品牌字
  - 遊戲頁直接用品牌字，圖片到了才在背景補齊常用段；消消樂用專屬子集，全站的字型都不抓，之後點去別頁仍照第一次來處理
- 換好字之後，背景把全站常用的段抓齊；點別頁、開選單、換字幕時不該再閃系統字
- 標題 1.8–2.3rem / 內文 1rem / 播放器字幕 1.15rem

字級 token（`app/globals.css`，按角色分階；**新宣告與既有裸 rem 都對到這張表**）：

| Token | 值 | 角色 |
|-------|-----|------|
| `--fs-meta` | 0.78rem | 最小註記 |
| `--fs-label` | 0.85rem | 標籤、eyebrow、更新時間、驗證徽章 |
| `--fs-control` | 0.94rem | 按鈕、chip、返回連結、觸發器 |
| `--fs-body` | 1rem | 內文、導言、段落 |
| `--fs-h4` | 1.05rem | 小標題（h3/h2 級但視覺較小） |
| `--fs-h3-compact` | 1.15rem | 卡片標題密集變體 |
| `--fs-h3` | 1.25rem | 卡片標題 |
| `--fs-h2` | 1.35rem | 頁內 hero |
| `--fs-h1` | 1.85rem | 頁標題 |

## 圓角與陰影

圓角 token（`app/globals.css`）。舊政策「只在觸碰處換用」結構上無法收斂——多數 CSS 行不會再被碰。圓角改為全面收斂：`999px`／`50%` 是膠囊與圓形的慣用寫法（不是漂移），給它們名字；其餘數值對到階梯。`--radius-pill` 沿用既有 `999px`，不改成別的膠囊寫法。

| Token | 值 | 角色 |
|-------|-----|------|
| `--radius-xs` | 8px | 小圓角（小控制項、內嵌區塊） |
| `--radius-sm` | 14px | 小卡片、輸入框 |
| `--radius-md` | 20px | 卡片、面板 |
| `--radius-lg` | 28px | 大卡片、對話框 |
| `--radius-xl` | 32px | 頁級 hero、封面 |
| `--radius-pill` | 999px | 膠囊形（chip、按鈕、標籤） |
| `--radius-circle` | 50% | 圓形（頭像、圖示底、圓點） |

| Token | 值 |
|-------|-----|
| `--elev-1` | 高度階梯第一階：貼地卡片（列表 `StoryCard` resting）。夜間由 token 覆寫 |
| `--elev-2` | 第二階：sticky／焦點面（首頁 hero、精選 `LatestHero` resting、列表卡 hover） |
| `--elev-3` | 第三階：浮層／精選卡 hover。**不**用於 dropdown／`MapControls` 等已有暖色調手調陰影者 |
| `--shadow-card` | `--elev-1` 的相容別名（既有消費點沿用；新元件請直接用 elev 階梯） |
| `--shadow-sm` / `--shadow-md` | 元件互動態陰影（非高度階梯詞彙；量級落在 elev-1～elev-2 間，勿與 elev-* 混用於同一面的層級判斷） |
| `--gloss` | inset 上緣高光（「打光黏土」）；適用 Landing 分區 `.cta` 與 `.playCta`；不加於內容卡（Content over chrome） |

## 間距

Token 階梯（`globals.css`）：`--space-2: 8px`、`--space-3: 12px`、`--space-4: 16px`、`--space-6: 24px`、`--space-8: 32px`、`--space-section: 40px`、`--space-page: 20px`。**全部是 px 值**，不是 rem。

### rem 不得換成 space token（無障礙）

`--space-*` 是固定像素。`0.5rem` 會隨使用者根字級縮放，`var(--space-2)`（8px）不會。把 rem 間距改成現有 space token，在預設 16px 根字級看起來一樣，但放大瀏覽器字級時版面會擠——字變大、間距不跟著長。

因此：

1. **任何 rem 單位的間距宣告一律不得轉換成現有 `--space-*`。**這不是風格偏好，是無障礙行為差異。
2. 新增間距宣告**預設使用 px token**（`--space-2` 等）。
3. 若某處確實需要隨字級縮放（例如緊貼文字的內距），可以用 rem，但**必須在該宣告旁留一行註解說明為什麼**。沒有註解的 rem 間距視為待清理，不是漏轉 token。
4. **不要另立一套 rem 版的 space 階梯。**每則新宣告都會多一個「該用哪套」的問題，成本大於收益。

`7325770` 還原了 20 處 `rem → var(--space-*)`，理由同上。看到「rem 間距沒有 token 化」時，那是本政策，不是遺漏。稽核腳本的 spacing 採用率只計 px 宣告；rem 間距另列為政策豁免。

密度底線（兒童向頁面取括號內較大值）：

- 觸控目標 min-height ≥ 44px（48px）；調整密度時只加不減。
- 相鄰互動元素 gap ≥ 8px（12px）；卡片 grid gap ≥ 12px。
- **兒童主操作**（著色色票、著色工具、遊戲抬頭的預設尺寸）觸控 ≥48px、相鄰可點間距 ≥8px。著色色票與著色工具列的間距已是 8px，色塊維持 ≥48px，窄螢幕換行、不縮小；唯一例外是畫面 &lt;340px：一排 6 個 48px 要 328px 放不下，會排成三排把直式畫布擠到約 140px，這時色塊收到 44px、間距仍 8px，排回兩排。播放器副鈕在 &lt;360px 會縮到 44–45px（五顆鈕 320px 放得下的上限），主鍵 60px。寬度 &lt;360px 的遊戲抬頭仍是 44px、間距 4px：再放大，日夜切換會被擠出約 320px 的畫面（見 `GamePageShell.module.css`）。這條窄螢幕例外本輪不改版面。細節見 [`docs/STYLE-BIBLE.md`](docs/STYLE-BIBLE.md)。
- section 垂直間距 mobile ≥ 24px；內文 line-height ≥ 1.5（標籤型小字豁免）。
- 純文字段落 max-width ≤ 640px。
- 文案密度：兒童動線頁不放超過一行的家長散文（家長說明歸戶 `/for-parents` 與 footer）；標題 ≤ 8 字、CTA ≤ 6 字。Landing 四段分區 CTA 本輪改長句當可見段名（見首頁 IA），其餘兒童 CTA 仍 ≤6 字。`/legal` 精簡不得刪改具法律效力語句。
- 卡片／hero 型摘要：可見上限 2–3 行，且**來源在 ingest 就截到行數對應的字數**（約 68 字 CJK，對齊 390px `--fs-label` 三行），`-webkit-line-clamp` 只是保險而非主要手段。理由：整卡為單一 `<a>` 時，摘要屬連結可及名稱，clamp 對螢幕閱讀器與分享文案（`lib/share-story.ts`）無效。摘要內不得夾帶宣傳／營運訴求（IG、五星好評、linktr.ee），這類文案歸戶 footer 與 `/for-parents`。clamp 區塊不得因此新增「展開更多」控制項（會在 `<a>` 內嵌套互動元素）。`data/apple-sync.defaults.json` 的 overrides **不要放 `summary`**，除非刻意凍結、繞過 RSS 清洗。
- **字級（2026-08 起全面收斂）**：舊政策「既有硬寫僅在觸碰該宣告時順手換 token」結構上無法收斂——多數 CSS 行寫完就不會再被碰。字級改為按角色整批對到 `--fs-*`（見上表），不再等下次改到那一行。階梯用角色命名（`--fs-control` 而不是「0.95rem」），才擋得住之後再漂移。
- **圓角（2026-08 起全面收斂）**：舊政策把圓角跟間距綁在「觸碰時順手換」。膠囊 `999px` 與圓形 `50%` 其實全站寫法一致，缺的是名字；小於 `--radius-sm` 的 6／8／10／12px 也沒有階。圓角改為整批對到 `--radius-*`（見上表）。不對稱多值（島嶼有機形、單邊膠囊）不拆 token。
- **間距／色彩**：新宣告仍優先用 token；既有硬寫 **px** 仍僅在觸碰該宣告時順手換 token（±4px 內就近取整）。**rem 間距不換成 `--space-*`**（見上節）。這兩維尚未全面收斂。

## 互動

- **按壓回饋**：`:active { transform: scale(0.98) }` 或微降 opacity；避免厚底影下沉與 hover 歪斜 rotate。放品牌標誌的元件例外：只位移、不縮放
- **Focus**：`:focus-visible { outline: 3px solid var(--focus-ring); outline-offset: 2px }`；日間為主文字色，夜間為黃色。壓在影像上的 chrome（Landing `.cta`／`.moreSkip` 等）在元件內覆寫為 `var(--on-dark)` outline，不要改全域 token。`StoryPlayer` 內為雙色環：3px `--on-dark` outline＋外圈 6px 深色 halo；睡前定時選單例外（環畫在鈕內、不加 halo）。
- **動效 token**：`--motion-press`（按鈕）、`--motion-page`（翻頁淡入）；另見全域 `.press-squash`
- **`prefers-reduced-motion: reduce`**：關閉吉祥物 bounce 等非必要動畫
- **遊戲虛擬鍵 pointer capture（3–7 歲）**：`TouchControls`（`GridTouchButton`／`BarTouchButton`）與 BlockDrop 左右移鍵按下時 `setPointerCapture`；**手指滑出按鈕仍視為按住**，僅在 `pointerup`／`pointercancel`／`lostpointercapture` 放開（不再用 `pointerleave` 當放開）。契約測須 shim 並斷言 capture API。棋盤類（消消樂／方塊拖移層）同樣以 capture 避免粗指標跨格吞 tap。BlockDrop `HintChips` 長按路徑仍為既有 leave 放開（未納本輪）。

### 介面圖示（2026-10-10 線性圖示統一）

- 介面圖示一律用共用 `components/ui/Icon`（名稱登記在 `data/icons.ts`）：24 格、2 單位線、圓角收尾與轉角、跟字色走（`currentColor`）、`aria-hidden`——和漢堡選單同一套圓角單線（Lucide／Feather 一族）。
- **不用文字符號當圖示**：「←」「→」「▾」「▸」「✓」「✕」「×」「↗」「＋」「－」在不同手機字型上大小、粗細、高低都不一樣，排在線條圖示旁一看就不同套。對照：
  - 文字連結與按鈕：返回用 `arrow-left`、前往用 `arrow-right`、離站用 `external`。
  - 列表或卡片整列可點的「進入」標記（地圖熱點、ZoneSheet 列）用 `chevron-right`；麵包屑分隔也用 `chevron-right`（14px、`--ink-soft`，比連結字輕）。
  - 下拉用 `chevron-down`、勾選用 `check`、關閉用 `close`、放大縮小用 `plus`／`minus`。
  - 句子裡的「A → B」與數量「×3」是文字，不在此限。
- 文字旁的圖示：前置用全域 `.icon-lead`、後置用 `.icon-trail`（對齊字的中線、和字之間 0.3em、在 flex 容器裡不被壓縮）。**容器已有 `gap` 時不加這兩個 class**（會疊成兩份間距），改用只有 `flex: none` 的元件 class。按鈕字級隨螢幕變（如首頁四段 CTA）時，圖示用 `em` 寬高跟字走，不固定 px。圖示不進可及名稱：連結名稱就是可見文字，e2e 也用不含箭頭的名稱找。
- 展開收合（`<details>`）：`chevron-right` 配 `icon-lead icon-disclosure`，放在 `<summary>` 第一個子元素，打開時轉 90° 朝下；下拉箭頭打開時轉 180°。兩者在 `prefers-reduced-motion` 時直接切換、不轉場。新寫的 `<summary>` 維持 block、圖示當行內元素放（ShowNotes 註解記載 Safari 對 `<summary>` 改 `display` 會壞開合）；故事大綱沿用既有的 flex 寫法。
- 小尺寸補線寬：Icon 依 `lineWidthFor(size)` 自動加粗小於 20px 的圖示，實際線寬維持約 1.67px（和 20px 一樣），不會比旁邊的粗字淡一截。實心的 `star` 例外：描邊只為圓角，固定 2，否則小星星整顆變胖。
- 元件專屬的圖形（播放器的重播／快轉、著色家長操作列）可以自己畫，但線條一律用 `ICON_LINE`（固定 2，只適合 20px 以上；更小的請加進 Icon）；和 Icon 重複的圖形（播放、暫停、音量、連結、房子）直接用 Icon，不另畫一份。品牌標誌（LINE 等平台 logo）與實物插畫（著色工具的蠟筆、油漆桶）不在此限。
- `components/ui/line-icon-glyphs.test.ts` 守住已改的檔案不再用文字符號、不再自畫重複的圖。

### 色彩分層

日間三個角色不要混叫「主色」（夜間 token 會覆寫色碼，角色不變）：

| 角色 | Token | 日間色碼 | 用在哪 |
|------|--------|----------|--------|
| 品牌 | `--landing-brand` | `#FF8C2B` | 頂欄、品牌識別。不是頁面唯一主按鈕 |
| 唯一主按鈕 | `--cta-solid-bg`（日間等於 `--landing-brand-ink`；夜間改 `--ink`） | 日間 `#3A2410`，夜間奶油底 | 每頁一顆主行動；日間白字，夜間深墨字 |
| 互動強調 | `--accent`（日間等於 `--landing-heading`） | `#2A9D8F` | 邊框、底色、裝飾。文字改用 `--accent-ink` `#1F7268` |

著色頁主按鈕用 `--support-from` `#C94A1E`（磚紅，白字）。這是**已登記的例外**，外觀維持現況，不改綁 `--cta-solid-bg`。

- 全站語意色集中在 `app/globals.css`（文字、背景、互動、狀態、品牌色）。
- 遊戲載入器、地圖木牌、播放器黑底等固定美術色可保留為 component-local／allowlist 色，不跨元件複製同一組 hex。
- 新 CSS 不直接寫品牌色、白字或錯誤色；優先使用 `--brand-*`、`--on-dark`、`--status-*` 或既有 `--c-*` token。

## 元件規格

| 元件 | 說明 |
|------|------|
| `SiteHeader` | 吉祥物 + 標題（首頁完整版 / 內頁精簡版）；夜間 `.scene::after` 鋪 `--bedtime-veil` 漸層（上 38%／中 22%／底 12%，同 Landing scrim 配方），讓內頁 hero 亮度對齊 Landing 夜間，不做均勻降亮度 |
| `StoryCard` | 封面、EP meta、elevated surface（`--elev-*`）；夜間 EP 標籤底改不透明、`--c-lilac` 80% 混 `--on-dark`（全域 `.marker::before` 是 opacity 0.55，透出深色卡底後配深字只有約 2:1；改後約 5:1）；底列的播放小圓鈕固定靠右（沒有主題標籤的卡也一樣）；摘要 clamp 一律 2 行；≤480px 縮圖 120px（美術審 M5：手機列表圖重於字，像繪本架不像節目目錄）；列表語境（目錄、相關故事）一律 `hideMeta`，只留 EP chip（M6）；單圖集（只有封面）在 EP chip 旁加 `CoverOnlyTag`「封面＋字幕」，不受 `hideMeta` 控制（/stories 最新集緞帶旁、單集頁主鈕下方同一個元件） |
| `Chip` | 篩選與標籤 pill，`aria-pressed` |
| `PlayButton` | 全寬 CTA，深墨 `--cta-solid-bg`、白字。每集色不進這顆鈕。夜間深墨壓在深底上只差約 1.1:1，加 1.5px inset 淺描邊（`--on-dark` 40%）；`LatestHero` 的「立即看故事」同一做法 |
| `StoryMeta` | EP / 時長（標註） / 車種 chip |
| `StoryProgressBadge` | 「已聽完」星章，貼封面右上角。語彙與宇宙地圖一致（`⭐` + `aria-label="已聽完"`）；只表達聽完單一狀態，不做「聽到一半」（progress store 的 `continue` 為全站單一欄位，標記會無預警消失） |
| `StoryPlayer` | 全螢幕黑底、字幕底板、底部控制列；主播放鈕用全站主按鈕的深墨 `--cta-solid-bg`＋白圖示（不吃每集色；每集色只留在 ambient 背景、進度條與重複播放色點）、2px 白 72% 外框（深墨對面板只有約 1.1:1，層級靠外框撐，不要調淡），`--play-size`（72／76／80；<360px 收到 60）比 `--ctrl-size` 大一階，`--controls-block` 必須跟著加同樣的差值（<360px 為 172px）；控制列固定五格：重複播放、上一張、播放、下一張、停止，副鈕可等比縮、下限 44px；單圖集的上一張／下一張位置留空（`ctrlSlot`），「停止」（會歸零）不會貼在播放旁邊；字級鈕圖示是大 A 小 a（不是「AI」）；播放器內的鈕與連結焦點是雙色：3px 白色 outline＋外圈 6px 深色 halo（插圖深淺不定，單色環總有一邊看不到）。播放完成頁的「想聊一下」按下後按鈕消失，焦點移到「一起想想看」標題（`useFocusOnReveal`）。**字幕帶**：寬螢幕橫向（≥768 寬、≥700 高，含 iPad 橫放）插圖會填滿舞台高度，字幕開著時舞台往上讓出一條字幕帶（根節點 `data-captions` ＝字級，sm 80／md 104／lg 136px），字幕落在插圖下方、不壓插圖；字幕關掉、播完或該集沒有任何字幕時不讓；矮視窗（500–699 高）不讓，字幕照舊半透明壓在插圖下緣。**手機橫放**（寬 ≥560、高 <500）：左圖右控制——插圖靠左用滿高度，右欄（308–380px，另加瀏海安全區）由上到下是關閉＋標題、工具列、字幕、進度條、五格按鈕，彼此不重疊；工具與副鈕 48px、主鍵 64px，右欄最窄 308px 就是照這五格（間距 8px，「停止」會歸零、不貼著「下一張」）算的，改尺寸要一起改；字級跟著畫面高度縮；標題與工具列疊在控制列上面，定時選單才不會被進度條蓋住；聽完與晚安畫面的按鈕改橫排、放不下可捲。只換位置，DOM 與焦點順序不變，沒有新增動態 |
| `SubscribeForm` | 登記關閉時 `/subscribe` 的標題與導言換成「在常用的平台訂閱」那一組（`SUBSCRIBE_CLOSED_PAGE_*`，頁面用和 API 同一個環境判斷），不再請人留 Email；標題與導言由 `SubscribePageIntro` 在瀏覽器向 API 再確認一次（靜態頁的 build 設定可能和部署不同）。登記開放時才顯示「只收名單、不寄新集上線信」的誠實聲明。≥980 兩欄（大圖左、標題與表單右、頁尾橫跨）的選擇器只用標籤與本檔 class：**不得用 `[class*="X-module"]` 這類子字串選擇器**，production 的 class 是 `hash_name`、選不到（2026-11 前正式站桌機版因此跑版，而且被錄進視覺基準）。YouTube 完整字標（`isBrandWordmark`）那一列不顯示同名文字，名稱留在 DOM 給讀屏，頂欄頻道下拉同一條規則；KKBOX 字標只有 38×8px，文字照留。關閉說明只寫「線上登記暫時關閉。」（`--fs-label`／`--ink-soft`），不重複導言。登記關閉（API unavailable）時不是空殼：四個收聽平台做成 soft 大按鈕列（2 欄，≤360 單欄）＋一句「新集照常上架」，點擊來源 `subscribe-closed`（美術審 M8）。按鈕裡的平台標誌不加章、用黑色版（按鈕底不是純白），38px 槽位；按下只下沉 1px、不縮放 |
| `SiteFooter` | 平台連結；不放「給家長：點播放鈕…」導讀、不放遊樂園入口（`/games` 走導覽）、不放安心訊號列；`ConnectHub` 區塊用 `--hairline` + `--elev-1`（頂欄膠囊白邊未改）。 每個平台／社群標誌放進同一顆 60px 白章（日 `--card` 純白、夜 `--card-2`），標誌用官方檔；方型標誌 30px，YouTube 用完整字標（高 24px）所以該章改成同高膠囊。規則見 `lib/BRAND-ASSETS-HARD-RULES.md`；頻道順序 Apple Podcasts 第一。≤480 每區塊走 4 欄 grid，YouTube 跨兩欄，≤360 收內距讓 320 放得下 60px 章；meta 列的法務連結分隔點由 `.metaLegal::before` 畫，法務連結獨立成行時不畫（無孤懸點）。親子遊樂地圖仍可傳 `parentNote` |
| `GamePageShell` | 街機兩款遊戲共同外框，負責返回導覽、可及性與資產預載 |
| `ColoringPageShell` | 繪本著色活動外框（不掛 GameKit） |
| `GameChrome` | 遊戲內暫停、音效與設定對話框 |
| `ZoneSheet`／探索抽屜／召喚把手 | 進島後預設收合，底部「來這裡逛逛」召喚把手（觸控 ≥56px、`--map-chip*`）；展開為非模態 `region` 抽屜（`?sheet=1` 深連結）；兒童首屏故事卡、探索點次層；✕／Esc 收合 |

## 播放器狀態

1. **插圖跟讀（一律開）**：音檔進度驅動換頁（對 `captionTimes`，無則等分）；dots 不可點。控制列與方向鍵跳上一張／下一張插圖，不再 ±10 秒。**單圖集（只有封面）沒有翻頁**：控制列兩顆翻頁鈕、tap zone、swipe、方向鍵、鎖屏上下首都不作用（以前「上一張」會倒回 0:00）
2. **字幕（預設開）**：只開關跟讀文字。關閉後左右 tap zone + swipe 仍跳插圖（與控制列相同，會帶音檔時間）
3. **播放完成**：再聽一次 / 回這一集 / 接著聽（較舊的一集，和單集頁同一集）。**睡前定時到點不是播放完成**：另一個安靜的「晚安」畫面（嘟嘟揮手，沒有星光、下一集與反思），「繼續聽」與「回這一集」兩顆都用次要樣式（睡前不放最亮的一塊），出現時焦點移到標題，按「繼續聽」後焦點移到播放／暫停鈕；不記完播、進度留在停下的秒數，續播時用同樣長度自動重開定時（頂欄看得到倒數，可取消）
4. **載入中**（2026-12 看板 3-1）：播放器 JS 還沒到時，伺服器輸出的骨架就先畫第一張插圖（同一組 AVIF／WebP／JPG、高優先），外框、字幕帶（有字幕的集數照 md 讓）、每集色與夜間底色都跟播放器第一次畫面一樣，接手時插圖不移不縮；骨架不畫控制列、字幕與標題列，也不加載入提示。播放器內每張圖的載入遮罩延遲 160ms 才出現、之後才脈動，圖已在快取時看不到遮罩；減少動態只關脈動，延遲照留。圖出來後遮罩不再蓋回去（音檔開始載入不算）。**手機的封面用 960px 的 `01-mobile.avif`**（寬 ≤599 或高 ≤499），平板、桌機與後續幕用原尺寸；兩個中文字型檔與鎖屏封面都排在首圖之後

## 遊戲架構規範

- `/games` 呈現可玩活動，站序固定為 **繪本著色** → Candy Match（車車消消樂）→ Dino Sushi（多多壽司屋）。方塊轉轉已隱藏，`/games/block-drop` 永久導向 `/games`，不放回這一列。不放「製作中」或未承諾 placeholder。著色本是園內第一站，不佔漢堡獨立列。
- Hub 首圖只放遊樂園底圖，其下直接四張遊戲卡；海報上的四塊招牌是透明熱區，點了進該款，沒有外框；四張遊戲卡仍是看得到的入口；不疊標題／導言／chip，也不放「園裡的站」、星星進度、車庫或頁尾句。頁面 `h1` 走 sr-only。
- Hub 排版：<980px 兩欄兩列、≥980px 一排四張（2026-11-15 起；四款剛好一排、沒有落單，1440×900 第一屏看得到四款名稱）。不做手機置頂全寬大卡。
- **卡片玩法示範（2026-10-26，`GameCardDemo`）**：封面上一小段 CSS 示範，動作發生在封面裡原本該發生的地方、避開主角與玩法鈕（手機卡 thumb 約 150px；鈕預設右下，壽司屋示範改放右上角。繪本塗塗鴉封面右下是恐龍車多多，這張卡的鈕改放右上）。共用時間軸 2.1 秒（`GAME_CARD_DEMO_MS` 寫進 `--demo-ms`）：0–8% 淡入、10–55% 動作、55–65% 星光（白芯黃邊，出現在成功的位置旁）、65–82% 停住、82–100% 整層淡掉，**最後一格必須是乾淨的原封面**。進畫面 60% 播一次，三張依頁面順序一段接一段（同一時間只有一段在動），滑鼠停 150ms 或鍵盤聚焦才重播、播放中不重來；減少動態不播。播放時卡片標 `data-demo-playing`，首張玩法鈕呼吸暫停。封面日夜不變，示範裡的顏色一律固定色，不吃會隨夜間變暗的 token。不加圖，只用遊戲裡現有的黏土素材與 CSS 圖形。
- 繪本著色為 explore 活動：線稿來自既有定裝／場景圖，不併入 `GameKitGameId` 分數進度；路由仍為 `/games/coloring-book`。完成面先給作品快照；開場只留一行，不佔畫布上方一張卡；矮視窗（`max-height: 480px`）不顯示快照。
- **繽紛消消樂棋盤**：1–2 關 6×6、3–5 關 6×7、6–10 關 6×8，兩種玩法與各裝置格數相同。格子是按鈕，下限 44px、上限 80px；格寬同時看可用寬與高，高度不夠先縮到 44px，再不夠就整頁捲動（棋盤不內捲、不裁切）。390px 寬的 6 欄靠收緊局內留白做到至少 56px，左右仍留手機返回手勢的邊。夜間局內外框內距為 0。局內閱讀順序固定「任務列 → 棋盤 → 道具列」；≥900px 與橫向手機把任務／道具放左側欄。任務列寫出「收集小紅，還差 12 個」並逐項打勾；道具顯示名稱與次數，先點一格預覽範圍（滑鼠移入即預覽），點亮框裡任一格才用掉，有粉色「取消」鈕（前面是共用關閉圖示）。輕鬆模式任務列右上顯示第三顆星還剩幾次交換。焦點環在卡面內改用深墨色（卡面夜間不反轉）。選關：挑戰預設關掉。右上齒輪要按住約 0.7 秒（鍵盤用 Enter 或空白）才打開家長工具；打開後才出現葉子「輕鬆」／腳印「挑戰」（說明只留給讀屏）。關掉不刪星星，已經選過挑戰的會在再次打開時沿用；孩子可以點「輕鬆」回來。下一站與任務＋開始鈕＋兩列小路，不重複站點大圖、不放星星說明句，第一屏看得到開始鈕；鎖住的站保持全彩、加鎖頭，點了說明要先完成哪一站。第一次進局用兩格互換動畫教交換（點錯不收，換成功才收）；≤480px 不顯示進度條、地名與難度說明小字。結算：標題＋三顆星一排（由左往右亮、中間大一號）；沒拿滿才在星下列出缺的條件小籤（條件圖＋兩三個字＋「+★」），拿滿只有星星；按鈕一排「回地圖｜下一站｜再挑戰」，主鈕在中線、焦點先落主鈕；結算層和卡面一樣日夜不反轉。
- **車車消消樂標題頁（封面舞台，2026-10-06）**：用遊樂園卡片同一張封面（`gameBySlug("candy-match").art.cover`）填滿標題頁，不再把小塊內容置中在大卡片裡。版型看**卡片寬**（容器查詢 `candy-title`）：<720px 上圖下文，≥720px 左圖右文；矮的直向手機（`max-height: 640px`）封面壓到 24vh，讓「開始冒險」留在首屏。封面本身也能點、進冒險（與「開始冒險」重複，故 `aria-hidden`＋`tabIndex=-1`）。三步圖解「換一換／排一排／消一消」三格同大小圖框，任何一格都不加底色（像被選中）；下方只留一行「完成小任務，就有星星！」。「開始冒險」是深墨主鈕，「怎麼玩？」是次鈕；硬底邊 4px、按下 2px。卡片窄於 480px 時上下滿寬；卡片 ≥1100px 時右欄（標題、步驟、按鈕）整體放大。
- **方塊轉轉（2026-10-10，對齊消消樂）**：標題頁用遊樂園卡片同一張封面＋「準備疊方塊！」＋星星總數＋三步圖解「移一移／轉一轉／消一消」（用遊戲方塊畫）＋一顆大圓「開始」；「自由堆疊」是下方小膠囊鈕，速度只在齒輪設定。版型看卡片寬（容器查詢 `block-title`）：<720px 上圖下文，≥720px 左圖右文。地圖：玩法只留葉子「輕鬆」／方塊「挑戰」兩字（說明進 aria-label）；下一站大卡＝迷你起始盤（石頭＋亮黃缺口）＋「第 N 站」＋站名＋任務圖案 ×數字（挑戰再加方塊圖示＋塊數）＋大圓開始鈕；10 站手機直向蛇形、≥760px 兩排；站點沒有插圖，小路圓章寫大站號；不放說明句與「回標題」。冒險任務列：迷你盤＋「第 N 站」（≤480px 收站名）、目標＝大圖案＋大數字（完成打勾）、挑戰模式剩餘塊數＝方塊圖示＋數字（剩 3 塊轉粉紅）；不倒數第三顆星、不放每站概念句；側欄窄卡（容器 ≤200px）目標疊一欄。結算與消消樂共用 `ResultStars`（三星一排、沒拿滿才出小籤「不越黃線 +★」「N 塊內 +★」），按鈕一排「回地圖｜主鈕｜次鈕」；暫停／結算層把 `--ink`、`--cta-*`、`--elev-1`、`--focus-ring` 釘在日間值（卡面日夜不反轉）。
- **多多壽司屋（2026-10-10）**：一步一動作：選飯（握壽司／軍艦／手捲）→ 點托盤加料（最多 3 層，砧板畫 3 個空料位，點料位拿掉；放滿再點會擠掉最早放的那層、不出錯音，擠掉的那層縮小飛回托盤、一聲輕的「咻」（新料的「啵」晚 80ms，免得蓋掉），留下來的料 200ms 滑到新位置（減少動態不滑）；料位每個寬度都是 64px（#232 觸控下限）；手捲的料坐在飯口上冒出海苔，三樣時中間那樣抬到兩側上方，一眼看得到包了什麼）→ 按「給多多吃」→ 盤子沿迴轉帶滑到多多面前、張嘴→咀嚼→表情＋看得到的字卡（送出到反應 ≤1.6 秒，期間鎖輸入；減少動態時 ≤0.6 秒）→ 盤子疊在旁邊（一次做對的是金盤：核准的黏土金盤（盤緣有星星），跟其他盤子同一個框；迴轉帶上的粉、薄荷、紫盤仍用濾鏡）。點餐模式一輪 5 單，四天固定配置（第 1 天 1、1、1、1、2 料一種飯，第 2 天兩種飯，第 3 天三種飯，第 4 天到 3 料），閒置提示都是 4.5 秒；`difficulty.ts` 的自動升降沒有接到選天入口，只有單元測試在用。第 1–8 天都顯示在標題。舊檔第 4 天已通關時，第 1–5 天直接開著；第 6 天起仍要前一天通關。通關後結算主鈕前進到下一天，第一次通關時宣布「第 N 天開了！」、下一天的朋友站到多多旁邊（下一天是多多自己就不多畫一隻）；有下一天時主鈕帶著那位朋友（`mainAction.thumbnail`：深墨外圈不變，暖黃內圈上放貼紙，車頭朝左的翻面朝向箭頭，右下 38px 箭頭徽章），店面在短螢幕收起時也看得到；結算出現時瞬間捲一次，標題到書鈕才在同一屏；重玩留在次鈕，多多頭上泡泡用圖案點餐、放對逐項打勾；料不齊就送出時多多不吃、看泡泡，缺的那樣閃一下，壽司留在砧板只補那一樣；多放的料不算錯。星星只有一關、終身最多 3 顆：送完 5 單／至少 3 單一次做對／5 單都一次做對。「自由做」是標題頁小膠囊，沒有訂單與星星，「多多吃飽了」在多多區右上、離「給多多吃」遠，送出第一盤才彈出來（一盤都沒送不能結束、不領貼紙；保底不送「驚喜」區的成就），是實心綠鈕（同貼紙書「回去」的「結束」語彙，左邊兩個小藍盤），不能像多多的白底字卡。做對一單時點餐朋友在字卡下面出一顆粉色膠囊說謝謝（頭像＋愛心，不像點餐泡泡：沒有白底木框、尾巴、料圖列；反應那一段，下一單出來後再留 0.6 秒就收；最愛料多一顆星＋那樣料）。送完第 3 盤圓蓋獎品在櫃台上方舞台 62% 彈出 1.8 秒再收（是已拿到的貼紙，不帶「新」）。直向選飯的皿往下長到「給多多吃」上緣前 8px（上限 168），不能蓋到「給多多吃」（連點防呆）。甜點（草莓／布丁）反應「甜甜的！」不是最高級，吃完出牙刷可點一次刷牙；芥末讓多多噴火（`sticker-fire`：頭上蒸氣＋嘴噴火，晃兩下停住）、多多自己笑，不進訂單。版面：直向上＝多多＋泡泡＋疊盤、中＝砧板＋「給多多吃」、下＝托盤 2×4；≤420px 寬、以及 ≤559px 寬且高 ≤840px 的直向收緊舞台與砧板（舞台下限 152px；421–559 寬跟著高度到 192px，>190px 才留得住燈籠與店名；430×664、Safari 的 390×664 一屏放下），320×568、375×553 要往下捲一點；舞台高 ≤240px 且寬 ≥280px 的點餐（一般手機在瀏覽器裡）：表情是這裡最重要的回饋，多多吃滿舞台高度（`min(34cqw, 116px)`，畫面高 ≤600 上限 100px），排隊站到多多右邊、靠多多排（下一位固定貼著它），客人座位跟著放大（多多的 64%）；字卡在客人上層，吃的時候改短句（「好好吃！」，完整句留給朗讀，缺料句不裁），謝謝只留頭像，舞台 ≤180px 不出謝謝（放不下，座位上已有同一位朋友和愛心）；舞台 ≤200px 泡泡收成一列。高 ≤700 的直向手機局內與結算抬頭收成單列（同 G-H1）。選飯後托盤捲進來時多多的頭可能被抬頭蓋住，所以按「給多多吃」的同一幀就捲回臉（缺料不捲，孩子要補料；還沒執行的托盤下捲一併取消）；砧板的加料層一直在，選飯時整層隱藏（`inert`），三張皿疊在同一格，兩階段砧板一樣高、上方店面不跳（直向皿拉滿，橫向與桌面置中限高）；選飯後 0.4 秒內又點在同一張皿位置的那一下不算（第三張皿和「給多多吃」重疊，連點會送出只有飯的壽司）。托盤只在等選飯時變淡變扁，吃東西、看泡泡的短暫鎖定不變淡；托盤圖跟著格子寬（約一半、上限 72px），矮直向與矮橫向固定。首單教學用共用手指 `components/ui/TapHand.tsx`（和著色本同一隻），指尖落在被提示的那顆裡、手身不壓到別顆。點餐泡泡下的進度是一排小盤（做完木色、現在綠色），不用金色（金是疊盤的「一次做對」）。橫向手機與 ≥900px 三欄（多多｜砧板｜托盤 4×2）。托盤鈕用中明度底（白色的飯、蟹肉棒才不融進底色）。卡面與結算日夜不反轉，夜間外框內距 0。食物與店面是黏土 WebP（`lib/games/dino-sushi/art.tsx`）。「給多多吃」是深墨主鈕，硬底邊 4px、按下 2px。多多是和封面同一套的黏土貼紙（`public/games/v2/dino-sushi/duoduo/`），canon 仍是綠車身＋淺綠吻部、橘刺、暖棕粗眉、藍側窗、無手腳。向量版多多已退役（`duoduo-art.tsx` 2026-10-15 刪除）；九張貼紙換表情時輪底對齊在畫布 92%（每張 `<img>` 固定 `translateY`＋`scale`，fire 只對齊輪底）。飯有底緣暗面與米粒陰影、海苔有紋理與反光，但**迴轉帶上的裝飾壽司維持平塗**（質感太好像可以點）。吃的時候壽司留在前排送餐盤那層（z3，在櫃台前），張嘴那 250ms 內縮小飛進嘴裡（目標由多多寬度同一條公式算），表情換貼紙（咀嚼、甜、芥末都在圖上）。疊盤盤寬跟著舞台（54–88px）、每層露 58%，舞台 ≤200px 收到 48px、每層露 4px，點餐最多看得到 3 盤；新盤落地整疊壓一下。不放店面小物（木牌和點餐泡泡同語彙會被當成點餐）、不做隧道口。消消樂的淡紫多多是糖果色，不是 canon。**2026-10-12 改版（迴轉壽司店）**：多多區是一間店（`DinoSushiShop`：粉彩雨棚、紅燈籠（舞台夠大時一對）、直向高舞台才出現的摩天輪圓窗、木腰板、不鏽鋼迴轉帶＋檜木櫃台），尺寸全吃舞台 container（`duo-stage`）的 cqw／cqh，舞台高度只能由 grid 軌道決定（在舞台上設 min-height 會讓 Chrome 以 0 計算 cqh）；舞台 `isolation: isolate`，內部 z-index 不外溢。多多坐在迴轉帶後面，整張貼紙含輪子都在櫃台上方；帶上裝飾盤蓋透明圓蓋、壽司刻意小，避免被當成點餐，到右側疊盤前淡出；舞台右上「多多吃飽了」→點餐泡泡（純白＋木色粗框、尾巴指向多多）→字卡排成一欄不互疊；牙刷出現時燈籠讓位；店名「多多壽司」是文字，刻在櫃台前板左半（2026-10-14 起取代多多身後的直式招牌，因為會被多多擋住），舞台高 ≤190px 收起；舞台用 `overflow: clip`（hidden 仍可被捲動，點牙刷會把店面捲歪）；唯一常駐動態是迴轉帶慢慢由右往左繞，減少動態與暫停時停住。材質：檜木砧板、藍邊小瓷碟料位、白瓷長皿選飯、有厚度的瓷碟托盤鈕（`:active` 下沉）。標題頁用遊樂園卡片同一張封面；結算頁上方一格小店面（橫向矮螢幕收起；直向有新貼紙時依高度收矮或收起，≥900 寬的桌機改成店面在左、結算在右；矮橫向結算改成按鈕在右的兩欄，版面都只改壽司屋自己的 class；共用 `GameEndStation` 只多選填的 `mainAction.thumbnail`，其他遊戲不變），新貼紙是置中換行的格子、放不下時最後一格「+N」打開貼紙書，「放進貼紙書」要留在同一屏；貼紙書底不透明、鎖住的是原圖遮罩的暖棕剪影，開書時新貼紙閃一圈綠環（不用金色）。音效全用 WebAudio 合成（`lib/games/dino-sushi/sfx.ts`，經 Game Kit `voices()`），每個動作一種材質，泛音不超過 6 kHz、沒有錯誤音。店內環境音（`lib/gamekit/runtime/ambience.ts`，2026-10-12）走 music 分軌、跟 BGM 同生命週期（只在廚房、暫停即停）：濾波噪音底噪＋隨機間隔的帶子喀喀、遠處瓷盤／筷子、門口叮咚；底噪 RMS 比 BGM 低約 5 dB、峰值低約 12 dB，事件音再低，層次為音效 ＞ 背景音樂 ＞ 環境音。存檔寫不進去（localStorage 滿了）不跳錯誤頁：結算照常、下一天照開（進度暫存在記憶體），貼紙書鈕下面出「這一輪沒存好。」＋「再存一次」，焦點仍在主鈕，店面跟有新貼紙時一樣收矮。自由做的最愛只從當輪托盤的家常料挑。
- **遊戲抬頭與操作提示（四款共用）**：抬頭的返回鈕、工具鈕、日夜切換一律 48px（<360px 寬局內四顆方鈕擠不下，才一起收到 44px、間距 4px）、同一種外觀（`--radius-sm`、天藍混色底、1.5px 框、4px 底邊）；返回鈕保留「回遊樂園」文字，前面是共用 `arrow-left` 圖示。工具鈕不用 `aria-pressed` 黃底表示狀態（音效／暫停的圖示本身會換）；設定鈕用齒輪，不用「圓心＋光芒」（那是亮度符號，和日夜切換並排會被看成「切白天」）。操作提示一律「圖示＋可見文字」，不得只靠 `title` 提示（觸控裝置看不到）；遊戲畫面還沒有棋盤時（標題頁、地圖）在遊戲根節點標 `data-play-hints="off"`，外框就收起提示。
- **多多壽司屋 2026-11-08 改版（客人吃、輸送帶送餐；計畫 `docs/plans/2026-11-08-dino-sushi-real-shop.md`）**，以下覆蓋上一段的對應描述：
  - **誰吃**：點餐模式的壽司由點餐的朋友吃，多多是店長。送出鈕寫「送給○○」，盤子右下帶那位朋友的小頭像；自由做沒有客人，仍是「給多多吃」、多多自己吃。
  - **送餐**：按下送出 → 砧板上的盤子收起、在多多面前的帶子起點冒出（120ms）→ 沿帶子由多多往客人送到座位（600ms）→ 客人咬一口（300ms，壓扁、咀嚼聲）→ 同一拍：客人車頂兩側冒兩顆愛心往上飄（最愛再加星星；座位這時疊到謝謝膠囊上面）、謝謝膠囊、多多微笑小跳一次（不用愛心眼、不大笑：最開心的要是朋友；芥末時客人搖一搖冒小火）→ 謝謝在下一位入座前 0.2 秒淡出 → 1.6 秒解鎖、下一位滑進座位。減少動態：不送，盤子直接在座位，一口淡掉，0.8 秒解鎖。暫停時全部停住。送餐時迴轉帶的裝飾盤停住並淡到 30%，孩子只看自己做的那盤。
  - **客人**：整單坐在多多右邊的櫃台座位，寬約多多的八成（`--seat-ratio: 0.8`），輪底同一條線；換人時從右邊滑進來。點餐泡泡在客人頭上、尾巴指向客人，泡泡裡不再放頭像（只留「○○想吃」）。客人頭上同一時間只放一樣：泡泡 → 吃的時候是謝謝 → 下一位入座謝謝就收（不疊在下一位頭上）。多多的字卡在客人吃的時候不出（表情就是回饋），缺料時多多仍看泡泡、出字卡。
  - **版面**：矮直向手機（高 ≤780）砧板收成兩列：「備料盤｜三個料位」並排、下面是送出鈕（56px），省下的高度給店面。桌面（≥900×720）店面佔整個上排，砧板（左下）＋托盤 4×2（右下）；寬舞台（≥640px）的排隊站到右邊門口、跟客人同一條地面線（遠一點、約多多的一半），泡泡與謝謝在客人正上方、尾巴朝下（不能浮在排隊第一位頭上）。筆電短視窗與橫向手機仍三欄。
  - **甜點**：草莓、布丁不再上托盤，刷牙不再出現。這四張貼紙（草莓、布丁、甜甜、刷牙）退役：已收集的照留在貼紙書、說明改「這家店現在不賣甜點」，沒拿過的不出現；總數 29 張、全收集只算現役的。
  - **真實配方（2026-11-10，PR-C）**：每一單都從 `lib/games/dino-sushi/recipes.ts` 挑真的壽司店會有的搭配：握壽司一片料（最多兩樣，像蝦＋酪梨），散的料（玉米、鮭魚卵、肉鬆、鮪魚沙拉）只上軍艦或手捲，手捲常見「主料＋小黃瓜」與加州捲。托盤反過來由這輪的訂單決定，空格補放得上當天飯型的料，所以每輪的托盤都不太一樣。家常料 12 種（新增鮭魚卵、鰻魚、干貝）。第 1 天握壽司每單一樣料；第 2 天握壽司＋軍艦，最後一單是兩樣料的軍艦；第 3 天手捲登場（第 2、4 單），最多兩樣料；第 4 天三種飯、料數 1、1、2、2、3。主題日只是偏好。托盤上鮪魚沙拉排最前、肉鬆排最後（顏色接近，不相鄰）。
  - **結算**：點餐的標題是「朋友都吃飽飽！」（自由做仍是「多多吃飽了！」）。
  - **標題頁預載（2026-12-08，看板 3-2）**：廚房素材等標題封面載完才開抓（封面一直沒好，掛上 4 秒後照樣開始），不跟封面搶頻寬。進廚房第一屏要畫的（店面、飯底、食材、多多一開始的表情）解碼完才進可操作的廚房；多多其他表情一起開抓但不等。孩子先按「開始」就立刻開抓，最多等 2.5 秒，過了照樣進廚房。等的時候開始鈕本身不動、名字不變，鈕裡的 ▶ 換成三顆跳動的點、下面的字換成「準備中…」，讀屏另外念「準備中，馬上開始」；160ms 內就好的不換（不閃一下）；減少動態時點不跳、只留字。等的時候再按不重來也不延長；改點別天或自由做，以最後一次為準；開貼紙書就取消，素材好了也不帶進廚房。
- Game Kit 只保留單一 `lib/gamekit/` 樹，分為 `react/`、`runtime/`、`progress/`、`games/` 與 `types.ts`（方塊轉轉（已下架，存檔 id 保留）、消消樂、壽司屋、小橘特快車；id 唯一來源是 `GAMEKIT_GAME_IDS`）。
- Consumer 必須匯入明確 leaf path，例如 `@/lib/gamekit/react/useGameAudio`；不使用 `@/lib/gamekit` 根目錄或 barrel。
- 詳細邊界、import policy 與新增遊戲流程見 [GAMEKIT-ARCHITECTURE.md](./docs/GAMEKIT-ARCHITECTURE.md)。
- 遊戲進度、最佳分數、獎牌、星星與貼紙屬相容性契約，不因 UI 或文件整理而變更。

## 新增故事檢查清單

1. `public/stories/<slug>/` 放入 `audio.mp3`、`01.jpg`～`NN.jpg`
2. `data/stories.ts` 更新 `pageCount` 與 `captions`
3. `npm test` + `npm run build`

## 首頁 IA

### Landing Hub（`/`）

各段標題一律視覺隱藏（CSS module `titleHidden`，給輔助科技／`aria-labelledby`）。禁止用 `#segment-stories` 把 `.titleHidden` 或全域 `.sr-only` 解除隱藏。可見前景只留分區 CTA。Landing **沒有**重回開場入口；開場覆蓋層與 `/intro` 已從產品路徑下架（`INTRO_PORTAL_ENABLED`），元件與規格仍保留。GEO 導言維持全域 `.sr-only`。不新增行銷卡片或插畫。

Storyline 式**全螢幕分段捲動**：每段一張滿版黏土 hero（桌面 `segment-{id}.jpg` 16:9；行動 ≤768px `segment-{id}-portrait.jpg` 9:16），大圖主導 + 底部漸層遮罩 + 左下分區 CTA。**不**顯示段編號。段標題仍視覺隱藏（CSS module `titleHidden`，給輔助科技／`aria-labelledby`），不疊在美術上；可見 CTA 為長句段名（本輪 Landing 例外，可超過「CTA ≤ 6 字」）；`href` 不變。分區 CTA 走**不透明暖深墨板**（外框 `height`／`min-height` 同 `--landing-skip` 56px、`var(--landing-brand-ink)` 底板、`var(--on-dark)` 白字、`--elev-2`＋`--gloss`），字級桌面 `--fs-h2`、≤768 `--fs-h3`、≤640 `--fs-h4`，**非**橘色實心 pill、**非**玻璃 ghost；刻意不用 backdrop-filter。CTA `white-space: nowrap`（「 →」是獨立文字節點，換行會孤行）；<348px 可能與 Dudu 略疊，正解是另開任務把半形空白改成不斷行空白後再拿掉 nowrap。段內換段控制是底列一枚黏土圓鈕（`moreSkip`：`--landing-skip` 與分區 CTA 同高 56px（≤480 起不再縮成 44）、`min` 44×44、`border-radius: 50%`、不透明 `var(--landing-brand-ink)`＋`--gloss`／`--elev-2`、單折線標），與左下分區 CTA、右下嘟嘟同一底列（左群組 `[CTA][skip]`、右欄 `--landing-dudu-slot` 對齊 companion 畫框，三者 `flex-end` 齊底）；鍵盤／輔助科技同一顆連結（可及名稱「捲動到下一個專區」；最後一段改朝上、可及名稱「捲動回第一個專區」），`:focus-visible` 才加上 `var(--on-dark)` 焦點環。禁止玻璃底板。不放「聽最新一集」播放直達鈕。未啟用的 `.subscribeCta` 改不透明 `--on-dark` 底板＋`--landing-brand-ink` 字、`--elev-1`，無 backdrop-filter；不因此啟用 `playCta`。首段 GEO 導言仍用全域 `.sr-only`。

1. **SiteNavBar**（全站橘色頂欄 + 頻道／社群）
   - **頂欄常駐列（2026-08-30 同構＋漢堡最右）**：`.inner` 用 `justify-content: flex-start`。**兩斷點同構**——**所有寬度**皆為 `[品牌] [首頁] [頻道] [社群] [留言] [☰]`。`.actions`（`role="group"` `aria-label="常用"`，含首頁／頻道／社群／留言）以 `flex: 1; justify-content: space-evenly` 撐滿品牌與漢堡之間，**禁止** `margin-left: auto`（會把三詞推到右側、中間再空一塊）。漢堡 **icon-only、置最右**，是 `.actions` 的下一個兄弟、**不**進常用組；左距 16px（大於舊 gap 10px）。品牌 pill **即首頁入口**（連 `/`），**`.actions` 內另列「首頁」文字連結**（去框：`.homeAction[aria-current]` 底透明，**僅字重 800、不畫任何線**）。點品牌或「首頁」時，已在 `/` 必須把 `LandingScrollView` 捲回第一段（`#segment-stories`）——`href="/"` 只動 window，動不到內部 snap。**紅線：頂欄 active 不得用 `inset box-shadow`**——`.navLink` 是 `--radius-pill`(999px)，inset 底線會被圓角裁切、沿 22px 圓角往兩側爬升成**碗狀假邊框**（2026-08-31 使用者回報的「首頁的邊框」即此）。且 `.homeAction` 必須**顯式** `box-shadow: none`，只刪該行會讓 `.navLink[aria-current]`(0,2,1) 的 inset 接手、弧線原封不動。「頻道」「社群」trigger 同樣去 border／實心底，`color: inherit`。**選單觸發器所有寬度都在**（桌面不得 `display: none`）。**主題切換移出頂欄**，改在抽屜底部。**頂欄字級角色（2026-08-31）**：品牌 `.brandText` 用 `--fs-h4`（**禁 `clamp()`+vw**，見 `globals.css` 97–98），比控制項大一階以保住字標層級；`.navLink` 與頻道／社群 `.trigger` 一律 `--fs-body`。**`--fs-meta`／`--fs-label` 不得用於頂欄主控制項**——它們的角色是「最小註記／標籤」，舊碼訂閱用 `--fs-meta`(+`--fs-label` @≥480px) 且字重 800，是同一列出現三種字級兩種字重的來源。`SubscribeMenu` 的 `@media (min-width: 480px)` **不得再覆寫 `font-size`**（會讓 base 修正在幾乎所有桌面失效）。頂欄連接下拉文案為「**頻道**」「**社群**」（取代「訂閱」）；`visiblePlatforms()` 為空時頻道**不得整顆消失**，退為站內 `/subscribe`；社群下拉只放 Instagram／Threads／Facebook（**不含 Email**），清單為空則不渲染。下拉列的標誌不加章：38px 槽位（標誌靠左，方形標誌與字標左緣對齊）、與文字間距 12px，日間用黑色版（hover 有混色底）、夜間白色版（`BrandMark surface="row"`）。
   - **iOS 26 頂端漸層模糊（2026-10-10）**：iOS 26 起 iPhone／iPad 會在狀態列下方加一道往下淡出的模糊（捲動邊緣效果）。**Safari 分頁**：畫面頂端中點往下 4px 那一點落在 sticky／fixed、夠寬的盒子裡時，WebKit 改用它的底色往上延伸、不加模糊——`.bar` 本來就符合；該盒子**禁止** `backdrop-filter`（會被判成「好幾種顏色」）。**主畫面 App**：頂欄一直符合上述條件，實機仍糊（同一個字上半部比下半部糊），頁面 CSS 關不掉，所以頂欄、遊戲抬頭、故事播放器頂排在 safe-top 之外再空 `--edge-ramp`（`globals.css`；只在 `@supports (-webkit-touch-callout: none)` 的 `display-mode: standalone` 為 32px，其餘 0），字落在模糊帶（實測約狀態列下方 42px）下面；`--nav-h` 已含它。遊戲頁抬頭 `.playHeader` 另以 `--main-pad-top` 往上延伸蓋住 `.main` 上留白、sticky `top` 補同樣距離（內容位置不變），讓 Safari 分頁靜止時頂端那一點也落在抬頭裡；改 `.main` 上留白一律改 `--main-pad-top`（含著色本畫布階段）。CSS 契約測試鎖住以上規則。
   - **≥980px 懸浮膠囊**：外層 `.bar` 透明（首頁例外：landing 規則權重較高，外層是整條桃色），`.inner` 改懸浮膠囊（`max-width: 960px`、高 56px，不用毛玻璃，**底色不透明**：略透時捲過去的卡片標題會透出來和導覽字疊在一起）；**已移除 `.desktopNav`**——兒童三入口不再佔頂欄主列，改由漢堡抽屜承接。家長取向的親子景點收進抽屜；角色圖鑑亦在抽屜。繪本著色收在遊樂園內。無「更多」下拉。Threads 只在頁尾社群（`/for-parents` 的「育兒小筆記」外連卡已隨頁面移除）。**成長主題（`/topic`）不佔導覽**，頁面仍可直達。
   - **「留言」在頂欄**（`.actions` 常用組），走 `feedbackHref()`——**恆為站內 `/feedback`**（頁面即目的地，不再被 `NEXT_PUBLIC_FEEDBACK_FORM_URL` 覆寫）。站內路徑用 `next/link`＋`aria-current`。**active 不得用 `inset box-shadow`**（與首頁同一條碗狀假邊框紅線）；`.actions .navLink[aria-current]` 須顯式 `box-shadow: none`，以底色塊編碼。中文不得只靠 `font-weight`。`SiteHeader`「留言給我」圓鈕仍 env-gated，未設定不渲染。抽屜不加「留言」列。
   - **窄容器收字**（見 §99）：`@container nav-inner (max-width: 420px)` 品牌字 `.sr-only` clip（**禁止 `display: none`**，須保留可及名稱）。漢堡已是 icon-only，無 240px 收「選單」規則。
   - 桌面面板**錨定膠囊本體 `.inner`**——面板的 JSX **必須巢狀在 `.inner` 之內**（`.inner` 有 `container-type: inline-size`，本身即 containing block；只加 `position: relative` 但把面板放在 `.inner` 外面**無效**，會退回錨定 `.bar` 變成全寬下拉）。漢堡在最右：`.inner` `padding-right` 與 `.panel { right }` **同一數字（16px）**、`left: auto`，`width: min(360px, calc(100vw - 40px))`，`max-height: calc(100dvh - var(--nav-h) - 8px - var(--space-6))`（跟視窗走，不寫死像素；抽屜 11 列加主題切換約 716px，寫死 560 會把最後兩項切掉）。視窗不到約 815px 高時面板內捲動，`.themeSlot` 在 ≥980 `position: sticky`（`bottom` 與負下外距都等於面板底內距，才會貼到面板底）、底色接面板、上緣 `--hairline`：日夜切換一直看得到。清單最後一列還沒進可視範圍時（`useMoreBelow`，IntersectionObserver 以面板為 root、扣掉日夜切換高度），面板標 `data-more-below`：日夜切換上方蓋一層往上淡出的面板色，分隔線上方出現向下箭頭（切口落在兩列之間時只靠淡出看不出來）。**＜980** `.panel` 維持 `left: 0; right: 0` 全寬 sheet。Landing 桌面 `.bar` 為 `pointer-events: none`，**`.panel` 必須一併還原 `auto`**（否則整片不可點）。
   - **漢堡抽屜**（所有寬度）：**探索** 5 列（全部故事／角色圖鑑／遊樂園／宇宙地圖／關於我們，**無首頁、無繪本著色**）→ 家長組小標「給爸媽」下先放 5 個與主列同字級（`--fs-h4`、字重 700）的連結（育兒文章／電子報／國外旅遊／國內旅遊／故事創作，圖示 `notebook`／`mail`／`plane`／`mountain`／`pencil`，圖示格與主列相同）→ **家長** 1 列（**親子景點**（`map-pin`），**無留言**。親子進度已移除）；底部放主題切換。**日間面板底走 `--landing-nav-cta-bg`**（與頂欄同桃色；**禁止** `--bg` 白底——白板上再疊褐或不透明 color-mix 都會讀成灰米色島）。**夜間面板底走 `--nav-panel-bg`**（`--card` 50% + `--landing-brand-ink` 50% = rgb(41,30,21)，暖深褐、b−r=−20；`--ink` 13.53:1、「給爸媽」黃字 8.12:1）：不可用 `--bg`（與頁面同色，抽屜沒有邊界），也不可改用 `--warm-surface`（站內已有 8 處消費）；往 `--c-yellow` 加暖是死路——黃是亮色，加多了「給爸媽」小標會掉出 AA。抽屜內 `ThemeToggle` 軌道須就地覆寫為「面板色 + 白 8%」——其元件預設 `--card`(#272422) 對面板只有 1.05:1，會貼平看不出是控制項。**不對稱分組**：探索組**不加**文字標題，**家長組上方加一行 `--fs-label` 小標「給爸媽」**。**連結常駐 DOM、以 CSS `display: none` 隱藏**——`{open && …}` 會讓爬蟲在關閉態讀不到任何站內連結；關閉時另加 `inert`（只靠 `opacity: 0` 不足，只靠 `inert` 也不足）。目前頁與 hover **不得共用同一底色**（色彩不可為唯一編碼）：日間選中底用與頂欄 `.navLink` 同一層 `rgba(107,63,30,0.14)`（疊在桃色板上才對齊，不得再烤成不透明混色），`[aria-current="page"]` 另加 **`::before` 直 accent 條**（禁止 `inset` box-shadow 沿 `--radius-sm` 圓角爬成碗狀）＋加粗，**不加 `--gloss`**（頂緣高光會讓選中列上下不均，且頂欄 `.navLink` 沒有 gloss）。夜間選中底仍走面板抬升＋微黃，左 accent 同一條 `::before`，不加頂緣 inset 高光。。抽屜為**兩個 `role="list"`**（`list-style: none` 在 Safari/VoiceOver 會移除清單語意），家長組以 `aria-labelledby` 綁「給爸媽」小標，讓 AT 拿到與視覺分組對等的語意。同時只允許一個浮層開著（`openMenu: "none" | "channels" | "socials" | "nav"`）——兩個 focus trap 同時 active 會互搶 Tab；跨越 980 斷點時關閉抽屜（舊碼會留下 `open=true` 卻不可見的面板，焦點掉到 body）。開啟時焦點移入第一個連結、關閉時還給觸發器；Esc 與點浮層外部皆可關閉。**頂欄內的品牌／常用組連結也必須 `closeAll`**——它們在 `.bar` 內，outside-click 判定不會關閉，client navigation 又保留元件 instance，漏掉會讓抽屜跨頁殘留、focus trap 持續作用。**2026-10-26 起是完整模態（兩個斷點都是）**：開著時背景 `inert`（`hooks/useModalLayer.ts` 從抽屜往上把每一層的兄弟設 inert，抽屜留在膠囊裡不 portal）、`html` 與首頁 `[data-landing-scroll]` 都設 `overflow: hidden`（不用 `position: fixed`、不碰 body，sticky 才不脫黏），蓋一層遮罩（放在 `.bar` 裡、`.inner` 外——`.inner` 的 container 會把 fixed 關在膠囊裡），Tab 在抽屜與觸發器（開著時就是關閉鈕）之間繞；Esc、點遮罩、換頁、跨 980 斷點都會關，關了焦點一律回觸發器。頻道／社群下拉仍是非模態浮層，點外部關閉走 `closeFromOutside()`（先 blur 再關）。
   - **英文版例外（`/en`，2026-12-22）**：常駐列是 `[品牌] [Home] [Stories] [中文] [☰]`（≥768 的「中文」換成中英切換膠囊），不放頻道、社群、留言；抽屜是 中英切換膠囊（<768）／All Stories／Characters／About 加主題切換，沒有「給爸媽」組。`Home` 只在 `/en` 標成目前頁。「中文」是整頁載入的 `<a>`，標 `hreflang`／`lang="zh-Hant"`。英文字比較長，品牌字標在膠囊 ≤480px 就收成車子圖示（中文是 420px），≤360px 項目改 `space-between`、間距至少 8px。**首頁第一段有一行看得到的短說明**「Stories in Mandarin, guides in English.」（中文版各段沒有）：家長要先知道音檔是中文。它是小字，壓在圖上的對比要達 4.5:1，320 寬最多兩行。
   - **中英切換膠囊（2027-01-01，負責人選定）**：`components/landing/LanguageSwitch.tsx`，中英兩版同一顆，順序固定是中文在左、英文在右；淡褐軌道，目前語言是白底那格（夜間是提亮的深褐底；`aria-current="true"`、不能點），另一格是整頁載入的 `<a>`，標 `hreflang` 與 `lang`。**≥768 放頂欄**，在 `.actions` 與選單鈕之間，不進「常用」組，寫 `中文`／`EN`；**<768 放抽屜最上面**，滿版寬、高 44px（往上吃 12px 面板留白，844 高的手機仍點得到下方遮罩），寫 `中文`／`English`，中文版手機頂欄不變。兩處都在 DOM，由 CSS 只顯示一處。頂欄那顆看起來高 36px，點擊範圍仍是 44px。英文版沒有輸出時（正式站開關關閉），中文版兩處都沒有。
   - **著色本頁 active 態**：抽屜用完整 `internalHrefs` 做**最長匹配獨佔**。`/games/coloring-book` 歸「遊樂園」（不再獨立列）。不含搜尋列（故事搜尋仍在 `/stories`）。「親子景點」連 `/for-parents/play-map`，是家長組主列剩下的一項。小字分別連 `/for-parents/articles`、`/for-parents/overseas-travel`、`/for-parents/travel-taiwan`、`/for-parents/story-making`；這些路徑以最長匹配獨佔 active，不得同時點亮其他家長項。不列「主題分類」。`/for-parents/play-map` 僅「親子景點」高亮。
   - **KidsPlayDock 已刪（2026-09-05）**：內頁左下不再掛「去玩」三連；兒童三入口（全部故事／遊樂園／宇宙地圖）只由漢堡抽屜承接。不再有 `--kids-dock-h` 底距、`data-kids-dock`／`data-kids-dock-flush`／`data-lift="picker"`。
   - 關於我們在漢堡抽屜；聯絡走內頁 `SiteFooter`「聯絡我們」。頂欄「社群」不含 Email。**未改** Apple sync workflow、ThemeProvider API。
2. 三段 **LandingSegment** 全螢幕面板（`LANDING_PAGE_SEGMENT_IDS`：故事、好習慣、繪本）；可見 CTA：`車車遊樂園的故事`／`好習慣故事`／`看繪本故事`。睡前主題頁、捏黏土 YouTube 清單，以及宇宙地圖車庫的睡前、捏黏土連結已移除。首段不放重回開場鈕。
3. **段落切換**：首頁沒有獨立的分段導覽列。桌面右側垂直進度點與 ≤768px 貼底短標列（SegmentNav）已於 ADR-0004 移除——3D 開場接手了首頁的第一印象，底列在四段內容上方再疊一層水平導覽只是重複。換段靠各段底列黏土圓鈕 `moreSkip`（可點、≥44×44、與 CTA／嘟嘟同一底列；最後一段朝上捲回第一屏）以及捲動容器的 snap、觸控滑、方向鍵。點圓鈕、滑鼠滾輪或頂欄回家時先短淡出、`auto` 對齊、再 280ms 淡入＋微縮放（只動 `opacity`／`transform`）；手指滑與方向鍵仍只靠 snap，避免和 mandatory snap 打架。`prefers-reduced-motion` 立刻到位、指引改靜止。≤768 左下 CTA 不抬高，右欄 `--landing-dudu-slot` 仍留給 Dudu。`moreSkip` 聚焦時適用上方 Depth 條款：焦點環用 `var(--on-dark)`。document scroll-snap
4. Segment 1 CTA「車車遊樂園的故事」→ **`/stories`**（完整 Podcast 主頁）
5. **Landing 沒有頁尾 snap pane**：`#landing-foot` 已刪。頻道／社群改由頂欄下拉承擔；版權與條款留在內頁 `SiteFooter`。最後一段（繪本故事）是最後一屏。

Hero 圖走 `images.edit` + `public/characters/` 定裝照參考圖，與單集插畫同流程以維持 on-model。

### 全部故事（`/stories`）

順序（2026-12-28 起）：**主圖 → 標題「全部故事」→ 最新一集 → 找故事選單 → 常聽的故事（有收藏、沒在篩選時）→ 目錄 → 頁尾**。主圖曾在 2026-12-11 移到目錄之後，使用者要求放回最上面，不要再往下移。常聽的故事原本排在選單上面；它在 hydration 後才讀 localStorage 插進來，最新一集縮小、選單進第一屏之後，排在上面會把已經看到的選單整排推走（慢網實測 CLS 0.19–0.44）。改成 `StoryFilter` 的 `beforeList`，只推動目錄；有收藏時後面接「全部 N 則故事」標題，目錄第一張卡才不會看起來像收藏的下一張；一篩選就收起，結果直接接在選單下。同一頁只有一張優先下載的大圖：主圖 `SiteHeader`（`fetchPriority="high"`），最新一集封面不設 `priority`。`/picture-books` 的 `SiteHeader deferred` 仍排在列表之後、捲到才載入。

1. **LatestHero** 最新一集（elevated surface，`--elev-2` resting；無盒子描邊／1px 色環）。≥768 封面在左、文字在右：標籤（NEW · EP）與標題是同一組，相距 `--space-3`，整組對齊封面中線。768–979 封面與文字對半（右欄 1.2:0.8 時只有約 275px，標題被 balance 切在詞中間），980 起回到 1.2:0.8。**<768 也是封面在左、文字在右**（2026-12-11，看板 3-3）：封面欄 `clamp(104px, calc(58% - 44px), 200px)`，和文字欄差不多高（390px 約 145px，比列表縮圖 120px 大），標籤列橫跨兩欄，封面角落的星星縮成 16px。≤480 文字欄只剩約 170px，標題改 `--fs-h3`（仍比 ≤480 列表卡的 `--fs-h3-compact` 大一階；不加 `keep-all`，否則沒有標點的標題只會斷在最後一個字前）、說明 2 行、「立即看故事」左右內距收成 `--space-4`（320px 也放得下）；481–767 維持 `--fs-h2` 與 3 行。原本 1:1 滿寬封面讓卡高約 570px、一張卡佔滿 Safari 第一屏；並置後 390px 約 230px，390×664 時最新一集和「找故事」兩個選單同一個畫面放得下（`e2e/stories-filter.spec.ts` 守）。封面 `sizes` 用 `LATEST_HERO_COVER_SIZES`（手機 40vw），手機不抓整個螢幕寬的圖。
   LatestHero 說明最多 3 行（≤480 兩行；`StoryCard` 一律 2 行）；來源摘要於 Apple／SoundOn ingest 階段即截斷至約 68 字（CJK），clamp 為保險層。
2. **StoryFilter** 找故事（車種／主題下拉，不另放「車車」「主題」欄位副標；觸發鈕 `aria-label` 已足夠）；`filterBar` 用 `--surface-elevated` + `--hairline` + `--elev-1`。目錄每個 `li` 有 `content-visibility: auto`，會裁掉超出 `li` 的繪製，所以 `li` 用 `--space-4`／`--space-8` 內距把卡片陰影包進來、再用等量負外距抵銷（卡片位置不變）；拿掉其中一邊，陰影就會被切成直角色帶
3. **桌機列表顯示（僅 ≥768）**：預設「大圖」——≥768 兩欄、≥1280 三欄直式卡（封面在上、標題最多 2 行、tag 靠底）。「列表」是橫式一列、封面 96px，列表 `max-width: 56rem` 置中。切換鈕文案「大圖／列表」（原本叫「縮圖／完整」，但「縮圖」的封面反而比較大，名稱和畫面相反），群組 `aria-label="故事列表顯示方式"`，`<768` `display: none`。旗標掛 `<html data-stories-view="list">`（有＝列表，沒有＝大圖）；偏好 `localStorage` key `cheche:stories-view`。卡片 markup 共用，**不**用 React `variant` 切換。1280 只決定目錄欄數，不是新的全站 viewport 層。
4. **SiteHeader** 主圖（置中、`max-width: 420px`），在標題上面、整頁第一個。中文版固定用「陪孩子，成長的路上」`hero-home.jpg`（1135×1386，2026-12-31 使用者要求放回），英文版用沒有中文字的 `hero-home-v2.jpg`。**Hero 首圖要變動，必須先得到 Michael 同意**（紅線，見 `docs/AGENT-DOMAIN.md`）

Landing segment hero 生圖：`npm run generate:landing-art -- --dry-run --only <id>`（橫版）；直版加 `--portrait`。核准必須帶該次印出的 `--run <run-id>` 與 `--only`，只覆蓋那一批對得上 sha256 的段落。

首段橫版 `segment-stories.jpg`（1536×864）與直版 `segment-stories-portrait.jpg`（1024×1536）於 2026-11-14 用 `npm run generate:landing-art -- --only stories`（直版加 `--portrait`）重生：多多、安安、東東、新定裝小紅，同一座黏土遊樂園。橫圖是橫排，左上摩天輪與右側旋轉木馬寫在 prompt 裡；直圖是叠高，下面留路面給按鈕。風格參考是 `assets/landing/segment-stories/style-ref.jpg`（只借公園、光線與黏土質感）。2026-09-17 的後貼合成（`compose-distant-park.py` 與原稿 `original-2026-06-25.jpg`）只留紀錄，不要再套到新圖上。換圖後重出 WebP／AVIF，含手機首屏用的 `segment-stories-portrait-mobile.avif`。桌機 `object-position` 維持 `center 40%`——1280×835 會左右各裁 ~100px，偏右裁法會把左側摩天輪切掉。手機 ≤768 用直圖，`object-position: center 35%`。
