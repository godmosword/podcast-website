# 外來動畫審查 skill

來源：[emilkowalski/skills](https://github.com/emilkowalski/skills) commit `8191efe18fc813cc77854c0b7dc10960d18130fa`（2026-12-10）。授權：MIT，Copyright (c) 2026 Emil Kowalski。授權全文在 [`emilkowalski-MIT-LICENSE`](./emilkowalski-MIT-LICENSE)。

只收審查／稽核型，不收會「再加動畫」的 skill：

| 收錄 | 做什麼 |
|------|--------|
| `review-animations` | 用固定標準審查既有動態，不改程式 |
| `remove-animations` | 找出不該有的動態（這個 skill 本身會刪動畫；在本專案仍要先過風格聖經） |
| `improve-animations` | 只讀程式、產出改善計畫，不直接改 |

沒有收錄：`animate`、`animate-expo`、`emil-design-eng`、`choreograph`、`find-animation-opportunities`、`gestures`、`animation-vocabulary`、`animation-performance`、`interrupt-ui`、`apple-design`、`prototype` 以及其他會新建動態或直接修動態的 skill。`animation-performance` 與 `interrupt-ui` 是修好某一段動態的手順，不是這次要試的審查技能。

**優先順序：** [`docs/STYLE-BIBLE.md`](../../docs/STYLE-BIBLE.md) 高於這些 skill。對象約 5 歲。`prefers-reduced-motion: reduce` 時停掉位移動畫（風格聖經與 [`docs/VISUAL-ACCEPTANCE.md`](../../docs/VISUAL-ACCEPTANCE.md)），不要改成這些 skill 建議的「留下較溫和的透明度動畫、只拿掉位移」。

同一份內容在 `.claude/skills/` 與 `.cursor/skills/`。`.cursor/` 其餘未追蹤檔仍被 gitignore，只有 `skills/` 例外進版控。
