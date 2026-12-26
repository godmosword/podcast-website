#!/usr/bin/env python3
"""把站內中文字型子集化，再切成每段約 100 字的 woff2，瀏覽器只抓頁面用到的段。

兩個自託管字型：

- huninn（jf-open 粉圓）：內文。來源 env ``HUNINN_TTF``（預設 ``/tmp/huninn.ttf``）。
- gensen（源泉圓體 TW Bold）：中文標題真字重。來源 env ``GENSEN_BOLD_OTF``
  （預設 ``/tmp/GenSenRounded2TW-B.otf``）。

拉丁字母與數字交給 Fredoka（``next/font`` 字型堆疊在前），所以這裡只留非 ASCII。

分段寫在 ``app/fonts/brand/slices.json``，越前面的段越常用（2026-12-26 走過全站 324 頁統計，
單集頁權重最高，其次首頁、播放頁、列表；兩個字型各自排序）。**既有的段不重排**：新字只接在
最後一段，滿了就開新段，其他段的檔案不變，瀏覽器快取不失效。

來源字元：掃描 data / app / components / lib 下的 .ts/.tsx，以及 data/ 下的 .json
（排除不上畫面的 sync／queue／blur JSON）。新增故事或文案後重跑： npm run font:subset
沒有新字就直接結束，不需要字型來源。
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from typing import TypedDict

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC_DIRS = ["data", "app", "components", "lib"]
OUT_DIR = os.path.join(ROOT, "app", "fonts", "brand")
MANIFEST = os.path.join(OUT_DIR, "slices.json")
CSS = os.path.join(OUT_DIR, "brand-fonts.css")
COMMON = os.path.join(OUT_DIR, "common-chars.ts")
SLICE_SIZE = 100
JSON_EXCLUDE = {
    "apple-sync-state.json",
    "apple-sync.defaults.json",
    "illustration-queue.json",
    "story-image-blurs.json",
}


class FontSpec(TypedDict):
    id: str
    family: str
    weight: str
    css_var: str
    fallback: str
    src_env: str
    src_default: str
    download: str


class FontSlices(TypedDict):
    slices: list[str]
    # 站內有用到、但這個字型沒有字形的字（多半是 emoji），不再每次檢查。
    missing: str
    # 統計時沒有頁面用到的段：背景不預抓，真的出現時瀏覽器才抓。
    rare: list[int]


FONTS: list[FontSpec] = [
    {
        "id": "huninn",
        "family": "huninn",
        "weight": "400 700",
        "css_var": "--font-huninn",
        "fallback": "ascent-override: 85.06%; descent-override: 14.94%;",
        "src_env": "HUNINN_TTF",
        "src_default": "/tmp/huninn.ttf",
        "download": (
            "curl -sL https://github.com/justfont/open-huninn-font/releases/"
            "download/v2.1/jf-openhuninn-2.1.ttf -o /tmp/huninn.ttf"
        ),
    },
    {
        "id": "gensen",
        "family": "gensenRounded",
        "weight": "700",
        "css_var": "--font-gensen",
        "fallback": "ascent-override: 88%; descent-override: 12%;",
        "src_env": "GENSEN_BOLD_OTF",
        "src_default": "/tmp/GenSenRounded2TW-B.otf",
        "download": (
            "curl -sL https://raw.githubusercontent.com/ButTaiwan/gensen-font/"
            "master/otf/TW/GenSenRounded2TW-B.otf -o /tmp/GenSenRounded2TW-B.otf"
        ),
    },
]


def collect_chars() -> set[str]:
    chars: set[str] = set()
    for d in SRC_DIRS:
        base = os.path.join(ROOT, d)
        for dirpath, _, files in os.walk(base):
            for fn in files:
                path = os.path.join(dirpath, fn)
                if fn.endswith((".ts", ".tsx")):
                    pass
                elif d == "data" and fn.endswith(".json") and fn not in JSON_EXCLUDE:
                    pass
                else:
                    continue
                with open(path, encoding="utf-8") as f:
                    for ch in f.read():
                        if ord(ch) >= 0x80:
                            chars.add(ch)
    return chars


def append_chars(slices: list[str], new: str, size: int = SLICE_SIZE) -> list[str]:
    """新字接在最後一段，滿了開新段；前面的段原封不動。"""
    out = list(slices)
    for ch in new:
        if not out or len(out[-1]) >= size:
            out.append("")
        out[-1] += ch
    return out


def unicode_range(chars: str) -> str:
    """連續的碼位合併成區間，CSS 短一點。"""
    runs: list[list[int]] = []
    for code in sorted(map(ord, chars)):
        if runs and code == runs[-1][1] + 1:
            runs[-1][1] = code
        else:
            runs.append([code, code])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs)


def tool(name: str, module: str) -> list[str]:
    # Homebrew `fonttools` 提供指令；系統 python3 沒有 fontTools 模組。
    found = shutil.which(name)
    return [found] if found else [sys.executable, "-m", module]


def font_codepoints(src: str) -> set[int]:
    result = subprocess.run(
        [*tool("ttx", "fontTools.ttx"), "-q", "-t", "cmap", "-o", "-", src],
        check=True,
        capture_output=True,
        text=True,
    )
    return {int(code, 16) for code in re.findall(r'<map code="0x([0-9a-f]+)"', result.stdout)}


def slice_file(font_id: str, index: int) -> str:
    return f"{font_id}-{index:02d}.woff2"


def write_slice(src: str, chars: str, out: str) -> None:
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".txt") as text:
        text.write(chars)
        text.flush()
        subprocess.run(
            [
                *tool("pyftsubset", "fontTools.subset"),
                src,
                f"--text-file={text.name}",
                "--flavor=woff2",
                f"--output-file={out}",
                "--layout-features=kern,liga,calt,palt",
                "--no-hinting",
                "--desubroutinize",
                "--name-IDs=",
                "--notdef-outline",
            ],
            check=True,
        )


def render_css(manifest: dict[str, FontSlices]) -> str:
    out = ["/* 由 scripts/subset_font.py 產生，不要手改。分段原則見該檔開頭與 DESIGN.md「字型」。 */"]
    variables = [f'  {s["css_var"]}: {s["family"]}, "{s["family"]} Fallback";' for s in FONTS]
    out.append(":root {\n" + "\n".join(variables) + "\n}")
    for spec in FONTS:
        out.append(
            f'@font-face {{ font-family: "{spec["family"]} Fallback"; src: local("Arial"); '
            f'{spec["fallback"]} line-gap-override: 0%; size-adjust: 100%; }}'
        )
        for index, chars in enumerate(manifest[spec["id"]]["slices"]):
            out.append(
                f'@font-face {{ font-family: {spec["family"]}; font-weight: {spec["weight"]}; font-display: swap; '
                f'src: url("./{slice_file(spec["id"], index)}") format("woff2"); '
                f"unicode-range: {unicode_range(chars)}; }}"
            )
    return "\n".join(out) + "\n"


def render_common(manifest: dict[str, FontSlices]) -> str:
    """每個常用段取一個字：帶著這個字去問，瀏覽器就會抓那一段。"""
    lines = [
        f'  {font_id}: "{"".join(chars[0] for i, chars in enumerate(entry["slices"]) if i not in entry["rare"])}",'
        for font_id, entry in manifest.items()
    ]
    return (
        "/* 由 scripts/subset_font.py 產生，不要手改。 */\n"
        "/** 全站頁面會用到的段，每段一個字；lib/deferred-brand-font.ts 用來在背景抓齊。 */\n"
        "export const COMMON_CHARS = {\n" + "\n".join(lines) + "\n} as const;\n"
    )


def main() -> int:
    with open(MANIFEST, encoding="utf-8") as f:
        before: dict[str, FontSlices] = json.load(f)
    site = collect_chars()
    after: dict[str, FontSlices] = {}
    jobs: list[tuple[FontSpec, str, str]] = []

    for spec in FONTS:
        entry = before[spec["id"]]
        unseen = site - set("".join(entry["slices"])) - set(entry["missing"])
        files = [os.path.join(OUT_DIR, slice_file(spec["id"], i)) for i in range(len(entry["slices"]))]
        if not unseen and all(map(os.path.exists, files)):
            after[spec["id"]] = entry
            continue
        src = os.environ.get(spec["src_env"], spec["src_default"])
        if not os.path.exists(src):
            print(f"找不到字型來源 {src}（設 {spec['src_env']}，或執行下列指令）。沒有改任何檔。")
            print(f"  {spec['download']}")
            return 1
        covered = font_codepoints(src)
        new = "".join(sorted(ch for ch in unseen if ord(ch) in covered))
        slices = append_chars(entry["slices"], new)
        missing = "".join(sorted(set(entry["missing"]) | {ch for ch in unseen if ord(ch) not in covered}))
        after[spec["id"]] = {"slices": slices, "missing": missing, "rare": entry["rare"]}
        print(f"{spec['id']}：新增 {len(new)} 字{('（' + new[:40] + '）') if new else ''}")
        for index, chars in enumerate(slices):
            out = os.path.join(OUT_DIR, slice_file(spec["id"], index))
            if entry["slices"][index : index + 1] != [chars] or not os.path.exists(out):
                jobs.append((spec, chars, out))

    if after == before and not jobs:
        print("沒有新字，字型不用更新。")
    for spec, chars, out in jobs:
        write_slice(os.environ.get(spec["src_env"], spec["src_default"]), chars, out)
        print(f"輸出：{os.path.relpath(out, ROOT)}（{len(chars)} 字，{os.path.getsize(out) / 1024:.1f} KB）")
    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(after, f, ensure_ascii=False, indent=1)
        f.write("\n")
    with open(CSS, "w", encoding="utf-8") as f:
        f.write(render_css(after))
    with open(COMMON, "w", encoding="utf-8") as f:
        f.write(render_common(after))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
