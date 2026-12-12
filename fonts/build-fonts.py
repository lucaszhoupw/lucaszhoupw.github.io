#!/usr/bin/env python3
"""Rebuild both font weights from the bundled variable font, offline.

Run python3 fonts/build-fonts.py after adding text. Requires fonttools and brotli.
"""
from html import unescape
from pathlib import Path

from fontTools import ttLib
from fontTools.subset import Options, Subsetter
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SRC = HERE / "NotoSerifSC.woff2"


def site_charset():
    chars = set("，。、；：？！（）【】「」『』《》—…·“”‘’～％　")
    for pattern in ("*.html", "*.js", "*.css", "schedule.json"):
        for source in ROOT.glob(pattern):
            text = unescape(source.read_text(encoding="utf-8"))
            chars.update(ch for ch in text if ord(ch) > 127)
    return "".join(sorted(chars))


def save_subset(text, weight):
    font = ttLib.TTFont(SRC, recalcTimestamp=False)
    options = Options()
    options.layout_features = ["*"]
    subset = Subsetter(options=options)
    subset.populate(text=text)
    subset.subset(font)
    instantiateVariableFont(font, {"wght": weight}, inplace=True)
    font.flavor = "woff2"
    out = HERE / f"NotoSerifSC-common-{weight}.woff2"
    font.save(out)
    print(f"{out.name}: {out.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    charset = site_charset()
    for weight in (400, 700):
        save_subset(charset, weight)
