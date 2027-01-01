# 第三方品牌資產來源

站內平台與社群標誌由 `components/site/BrandMark.tsx` 讀這裡的檔案（登記在 `lib/brand-marks.tsx`），規則見 `lib/BRAND-ASSETS-HARD-RULES.md`。檔案只可等比縮放，不可改形、改色或裁切。電子郵件圖示不在這個目錄，是本站自有信封（`lib/brand-marks.tsx`）。

| 檔案 | 平台 | 怎麼用 | 來源 |
|------|------|--------|------|
| `apple-podcasts-icon.png` | Apple Podcasts | 圖示 30×30px，與其他平台並列時排第一。徽章檔不與圖示同頁使用 | [Apple Podcasts Identity Guidelines](https://marketing.services.apple/apple-podcasts-identity-guidelines) 的 Icon（`Apple_Podcasts_Icon_RGB_CI_082526.png`），等比縮成 128×128。擷取 2026-10-12 |
| `spotify-icon-green.png` | Spotify | 日間白章與文字列（底為純白 `#ffffff`），圖示 30×30px（規範最小 21px）。綠標只用於純白或純黑底 | [Spotify Newsroom](https://newsroom.spotify.com/media-kit/logo-and-brand-assets/) 的 [`Spotify_Primary_Logo_RGB_Green.png`](https://storage.googleapis.com/pr-newsroom-wp/1/2023/05/Spotify_Primary_Logo_RGB_Green.png)（939×940），等比縮成 128×128，不改色、不裁切。擷取 2026-10-16 |
| `spotify-icon-white.png` | Spotify | 夜間深色底（不是純黑），尺寸同上 | 同上，`Spotify_Primary_Logo_RGB_White.png`，等比縮成 128×128。擷取 2026-10-12 |
| `spotify-icon-black.png` | Spotify | **備存，目前畫面未引用**（非純白、也非純黑的淺色底才用） | 同上，`Spotify_Primary_Logo_RGB_Black.png`，等比縮成 128×128。擷取 2026-10-12 |
| `youtube-icon-red.png` | YouTube | 全彩圖示（紅 `#FF0033`、白三角），寬 34px、高約 24px，日夜同一張 | [YouTube Brand Resources — YouTube Icon](https://brand.youtube/youtube-icon) 的 Core YouTube icon（[`youtube-icon.zip`](https://www.gstatic.com/marketing-cms/78/29/3e68a1414bb28d0b7e47b44c3c91/youtube-icon.zip) 內 `Digital/01 Red/yt_icon_red_digital.png`，1255×1075）。只去掉檔案四周的透明淨空邊，留下 827×579 的圖示本體；逐像素與原檔相同，沒有縮放、改色或改形。淨空改由版面保證。擷取 2026-11-28 |
| `instagram-glyph-gradient.png` | Instagram | 漸層圖示 30×30px（規範最小 29px）。官方 5000×5000 PNG 等比縮成 256×256，沒有裁切或改色 | [Instagram 品牌資源](https://www.meta.com/brand/resources/instagram/instagram-brand/) 的 Gradient Glyph |
| `facebook-logo-primary.png` | Facebook | 主標誌 30×30px（規範最小寬 16px） | [Facebook 標誌規範](https://www.meta.com/brand/resources/facebook/logo/) 的 Primary Logo |
| `threads-logo-black.svg` | Threads | 淺色介面，寬 27px，高依原比例 | [Threads 品牌資源](https://www.meta.com/brand/resources/threads/) |
| `threads-logo-white.svg` | Threads | 深色介面，尺寸同上 | 同上 |
| `kkbox-logo.svg` | KKBOX | 白章用的標準色字標（`#09CEF6`）。不是向 KKBOX 索取的正式套件 | [Wikimedia Commons — KKBOX logo.svg](https://commons.wikimedia.org/wiki/File:KKBOX_logo.svg) |
| `kkbox-logo-black.svg` | KKBOX | 其他淺色底 | 同上 path，填色換成黑色 |
| `kkbox-logo-white.svg` | KKBOX | 深色底 | 同上 path，填色換成白色 |
| `apple-podcasts-listen-badge-zh-hant.svg` | Apple Podcasts | **備存，元件不得引用**（徽章與圖示不可同時出現） | [Apple Media Services「在 Apple Podcasts 收聽」繁中徽章](https://tools.applemediaservices.com/api/badges/listen-on-apple-podcasts/badge/zh-tw) |

已下架、不得再引用：`youtube-icon.svg`（自完整字標裁出的圖示）；`youtube-logo.svg`、`youtube-logo-dark.svg`（完整字標。brand.youtube 規定和其他平台圖示並排、推廣頻道時用 YouTube Icon，2026-11-28 改用 `youtube-icon-red.png`）。

Meta 的圖檔可從上述品牌頁取得，不需建立帳號。下載網址若帶會過期的簽章，這裡記品牌頁，不記暫時連結。
