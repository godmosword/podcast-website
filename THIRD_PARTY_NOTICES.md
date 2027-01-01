# 第三方授權聲明

本檔案列出網站發佈物中嵌入或引用的第三方字型與常見開源元件授權摘要。
網站程式碼之 MIT 授權見 [LICENSE](./LICENSE)；節目內容不在此列。

## 字型

| 字型 | 用途 | 授權 | 條款全文 |
|------|------|------|----------|
| jf-open 粉圓（huninn）子集 | 中文內文（`app/fonts/brand/huninn-*.woff2`） | SIL Open Font License 1.1 | [app/fonts/OFL-huninn.txt](./app/fonts/OFL-huninn.txt) |
| 源泉圓體 TW Bold 子集 | 中文標題（`app/fonts/brand/gensen-*.woff2`） | SIL OFL 1.1 | [app/fonts/OFL-gensen-rounded.txt](./app/fonts/OFL-gensen-rounded.txt) |
| Fredoka | 拉丁字母與數字（`next/font` 自 Google Fonts 載入） | SIL OFL 1.1 | [app/fonts/OFL-fredoka.txt](./app/fonts/OFL-fredoka.txt) |
| Gochi Hand | 手繪風拉丁標題（`next/font` 自 Google Fonts 載入） | SIL OFL 1.1 | [app/fonts/OFL-gochi-hand.txt](./app/fonts/OFL-gochi-hand.txt) |
| Noto Sans TC | OG 圖用的單一粗細（`app/fonts/noto-sans-tc-og.ttf`） | SIL OFL 1.1 | [app/fonts/OFL-noto-sans-tc.txt](./app/fonts/OFL-noto-sans-tc.txt) |

## 內嵌圖形資產

| 資產 | 用途 | 來源 | 授權 |
|------|------|------|------|
| 多多壽司屋圖檔（`public/games/v2/dino-sushi/` 的 cover、`duoduo/`、`food/`、`shop/` 與 `sm/` 副本） | 恐龍車多多的壽司小遊戲：封面、角色貼紙、食材與店面 | 逐檔見 [public/games/v2/dino-sushi/SOURCES.md](./public/games/v2/dino-sushi/SOURCES.md) | 本站以工具輔助產生，經人工挑選與核准後使用。保護範圍的整理見 [docs/legal/IP-NOTES.md](./docs/legal/IP-NOTES.md)（非法律意見） |

本表這次只登記多多壽司屋。節目插圖與其他遊戲圖不在這張表。

## 商標（指示性使用）

Apple Podcasts、Spotify、YouTube、Instagram、Threads、Facebook 的畫面上標誌，使用各權利人公開品牌資源的官方檔（見 `public/brand/SOURCES.md`，規則見 `lib/BRAND-ASSETS-HARD-RULES.md`），僅作指示性連結，商標權屬各權利人。Spotify 日間純白底用官方綠色標誌，夜間非純黑底用官方白色標誌。KKBOX 字標沿用公開典藏路徑並換成規範色，不是向 KKBOX 索取的正式套件。LINE 只出現在「以 LINE 分享」的名稱，沒有使用 LINE 官方標誌。電子郵件圖示是本站通用符號。

## 地圖圖磚

親子遊樂地圖使用 [OpenFreeMap](https://openfreemap.org/) Liberty 樣式（免註冊、可商業使用）。畫面署名為 OpenFreeMap、OpenMapTiles 與 OpenStreetMap。不再向 `tile.openstreetmap.org` 要圖。

## npm 依賴

以下為目前直接執行時依賴及其套件宣告的授權；完整版本與相依套件樹見 `package-lock.json`。

| 套件 | 版本 | 套件宣告授權 |
|------|------|--------------|
| `@neondatabase/serverless` | 1.1.0 | MIT |
| `@sentry/browser` | 11.14.0 | MIT |
| `@sentry/nextjs` | 11.14.0 | MIT |
| `@vercel/analytics` | 2.0.1 | MIT |
| `@vercel/functions` | 3.9.5 | Apache-2.0 |
| `@maplibre/maplibre-gl-leaflet` | 0.1.4 | ISC |
| `leaflet` | 1.9.4 | BSD-2-Clause |
| `maplibre-gl` | 6.14.0 | BSD-3-Clause |
| `next` | 16.3.2 | MIT |
| `openai` | 6.42.0 | Apache-2.0 |
| `react`、`react-dom` | 19.2.7 | MIT |
| `react-leaflet` | 5.0.0 | Hippocratic-2.1 |
| `sharp` | 0.35.3 | Apache-2.0 |
| `zod` | 4.4.3 | MIT |

`react-leaflet` 的 Hippocratic License 2.1 及其他相依套件的授權相容性，仍須依實際發佈方式由適任人員進行人工法律審查；本表僅作為來源與授權識別，不代表相容性結論。

建置工具（Playwright、Vitest、tsx 等）僅用於開發與 CI，不打包進靜態網站。

## 設計文件參考

`DESIGN.md`、`docs/VISUAL-ACCEPTANCE.md` 和 `docs/DESIGN-REVIEW.md` 的部分設計流程參考 [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca)（2.6 版，commit `033b4aa`），已依本站需求重新撰寫為繁體中文。以下為原專案的授權聲明。

### Taste Skill 授權原文

MIT License

Copyright (c) 2026 Leonxlnx

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
