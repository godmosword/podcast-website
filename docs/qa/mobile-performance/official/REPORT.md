# Mobile Performance Gate

Status: **FAIL**

測試對部署中的 https://carcarplayground.com 跑 headless Chromium lab/simulated（含真實 CDN 與網路波動）；不是實體 iPhone Safari、Android Chrome 或 CrUX field metrics。

Build: 458701318ba126359b4e326791d027f56f4b5270 (official)  · 測量時間: 2026-12-07T22:46:02.187Z

## Page summary

以下是每頁所有模擬條件中「median 的最差值」；完整每次 cold run、條件與資源在 latest.json。

| Page | 條件 | LCP ms | CLS | interaction ms | longest task ms | transfer | JS | images |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Intro | iPhone-like / 1.6 Mbps down / 750 Kbps up / 150 ms | 1456 | 0 | 64 | 94 | 1773.34 KB | 274.2 KB | 312.3 KB |
| Landing | iPhone-like / 1.6 Mbps down / 750 Kbps up / 150 ms | 1304 | 0 | 64 | 107 | 1773.34 KB | 274.2 KB | 312.3 KB |
| Stories | iPhone-like / 1.6 Mbps down / 750 Kbps up / 150 ms | 1168 | 0 | 48 | 111 | 1629.72 KB | 284.5 KB | 170.8 KB |
| Story detail | iPhone-like / 1.6 Mbps down / 750 Kbps up / 150 ms | 1080 | 0 | 56 | 118 | 1581.37 KB | 287.7 KB | 114.7 KB |
| Story player | iPhone-like / 1.6 Mbps down / 750 Kbps up / 150 ms | 5404 | 0 | 56 | 105 | 1619.30 KB | 234.2 KB | 282.5 KB |
| Interactive main page | iPhone-like / 1.6 Mbps down / 750 Kbps up / 150 ms | 3580 | 0 | 56 | 108 | 629.5 KB | 314.6 KB | 173.6 KB |
| Universe map | iPhone-like / 1.6 Mbps down / 750 Kbps up / 150 ms | 5272 | 0 | 80 | 115 | 2366.46 KB | 301.2 KB | 897.5 KB |

Targets: LCP ≤ 2500ms · CLS ≤ 0.1 · representative Event Timing interaction ≤ 200ms · no main-thread task > 200ms.

## Intro animation

Frame interval numbers are simulated headless cadence approximations, not real-device FPS.
若 `/intro` 因 feature flag redirect 到 `/`，Intro runtime 不會拿 Landing DOM 充當證據；hidden/reduced/compositor 檢查改以同一份 parallax CSS 的 contract fixture 驗證。

| Profile | p50 interval | p95 interval | dropped approx | layout delta | style recalc delta | hidden paused | reduced motion | route leave |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| iphone-like | n/a | n/a | 0 | 0 | 3 | yes | yes | n/a |
| android-mid | n/a | n/a | 0 | 0 | 3 | yes | yes | n/a |
| android-low | n/a | n/a | 0 | 0 | 3 | yes | yes | n/a |
| iphone-cpu4 | n/a | n/a | 0 | 0 | 2 | yes | yes | n/a |

## Gate notes

FAIL:
- Story player LCP median exceeded 2.5s.
- Interactive main page LCP median exceeded 2.5s.
- Universe map LCP median exceeded 2.5s.

WARN:
- Long tasks over 100ms require source review.

## Main-thread task source list

以下列出所有 >100ms long task；Chromium Long Tasks attribution 對主文件通常只回報 `window`/`unknown`，因此 unknown 是 API 能提供的來源，而不是省略量測。

| Page | Profile | Network | Run | duration ms | source |
| --- | --- | --- | ---: | ---: | --- |
| intro | android-low | local | 3 | 109 | unknown |
| landing | android-low | local | 1 | 107 | unknown |
| landing | android-low | local | 2 | 107 | unknown |
| landing | android-low | local | 3 | 104 | unknown |
| stories | android-low | local | 2 | 118 | unknown |
| stories | android-low | local | 2 | 107 | unknown |
| stories | android-low | local | 3 | 109 | unknown |
| stories | android-low | local | 3 | 111 | unknown |
| story-detail | android-low | local | 1 | 111 | unknown |
| story-detail | android-low | local | 2 | 118 | unknown |
| story-detail | android-low | local | 3 | 122 | unknown |
| story-detail | android-low | local | 3 | 116 | unknown |
| story-play | android-low | local | 1 | 105 | unknown |
| story-play | android-low | local | 2 | 119 | unknown |
| interactive | android-low | local | 2 | 108 | unknown |
| interactive | android-low | local | 3 | 120 | unknown |
| universe-map | android-low | local | 1 | 119 | unknown |
| universe-map | android-low | local | 2 | 115 | unknown |
| universe-map | android-low | local | 3 | 103 | unknown |

## 看板 3-4 條件（390×844、CPU 4×、4 Mbps／100 ms）

效能批次（P2–P4）修前修後都比這張表的 median。

| Page | LCP ms | FCP ms | CLS | longest task ms | transfer | JS | images |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Intro | 752 | 736 | 0 | 72 | 1754.27 KB | 274.2 KB | 293.2 KB |
| Landing | 684 | 668 | 0 | 69 | 1754.23 KB | 274.2 KB | 293.2 KB |
| Stories | 616 | 616 | 0 | 88 | 1629.72 KB | 284.5 KB | 170.8 KB |
| Story detail | 628 | 628 | 0 | 83 | 1570.98 KB | 287.7 KB | 104.3 KB |
| Story player | 2412 | 1596 | 0 | 70 | 1478.07 KB | 234.2 KB | 141.2 KB |
| Interactive main page | 1716 | 584 | 0 | 76 | 629.5 KB | 314.6 KB | 173.6 KB |
| Universe map | 2236 | 648 | 0 | 82 | 2022.33 KB | 301.2 KB | 553.4 KB |

## Image audit

首屏圖片、intrinsic/rendered 尺寸、transfer bytes、format、eager/lazy 與 width/height 契約在 latest.json 的 imageAudit。

## Interpretation

- before.json 是此 gate 第一次執行的 baseline；若後續只因 FAIL 做優化，請以它和本檔比較 before/after。
- JS heap 是 browser performance.memory 的 GC-dependent trend，不能代表 GPU memory。
- 實體裝置仍需確認 Safari/Chrome 的合成器、圖片 decode、電池／熱 throttling、觸控輸入與真實網路。

