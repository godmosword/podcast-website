# 暫停中的插圖素材

插圖製作暫停期間，已經做好、但還沒生圖的素材先放這裡。這個資料夾不會被網站或發行檢查讀到。

| 檔案 | 原位置 | 內容 | 恢復方式 |
|------|--------|------|----------|
| `ep-28.scenes.json` | `data/scenes/ep-28.json` | EP28 手切 17 幕（2026-09-03，`874d4dd`） | `git mv docs/illustration-paused/ep-28.scenes.json data/scenes/ep-28.json`，再 `npm run illustrate -- ep-28 --from-scenes` |

為什麼搬出來：`data/scenes/` 有檔但 `pageCount = 1` 時，`verify:release-content` 會判定「插圖做到一半」（`illustrate-incomplete`）並擋下發布。EP28 和其他單圖集一樣以封面＋字幕上架，搬走後回到 `illustrate-pending`，和另外 11 集同一條規則。

搬回 `data/scenes/` 就要在同一輪把插圖生完、核准；只搬回不出圖，發行檢查會再擋。
