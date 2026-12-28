"""Builds the display face used by the Projects index.

Takes the Anybody variable font (OFL), pins its weight, keeps the width axis and
basic Latin only, and writes:
  src/fonts/anybody-wdth.woff2   the font the page loads
  src/lib/typeMetrics.json       advance widths, so src/lib/fitWidth.ts can set
                                 every name to the same measure without the browser

Usage: python scripts/display-font.py path/to/anybody-latin-standard-normal.woff2
Needs: fonttools, brotli. Source: npm package @fontsource-variable/anybody.
"""

import json
import sys

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WEIGHT = 850
WIDTHS = [50, 75, 100, 125, 150]
MEASURED = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -.,:&+'/"

font = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": WEIGHT})

# Halve the tail of the Q, which otherwise reads as an accent on the name below it.
q = font["glyf"][font.getBestCmap()[ord("Q")]]
for i, (x, y) in enumerate(q.coordinates):
    if y < -20:
        q.coordinates[i] = (x, round(y / 2))
q.recalcBounds(font["glyf"])

options = Options(flavor="woff2", layout_features=[], hinting=False)
subset = Subsetter(options)
subset.populate(unicodes=[*range(0x20, 0x7F), 0x2013, 0x2019])
subset.subset(font)
font.flavor = "woff2"
font.save("src/fonts/anybody-wdth.woff2")

font = TTFont("src/fonts/anybody-wdth.woff2")
upm, cmap = font["head"].unitsPerEm, font.getBestCmap()
advances = {char: [] for char in MEASURED}
for width in WIDTHS:
    static = instantiateVariableFont(TTFont("src/fonts/anybody-wdth.woff2"), {"wdth": width})
    for char in MEASURED:
        advances[char].append(round(static["hmtx"][cmap[ord(char)]][0] / upm, 4))

with open("src/lib/typeMetrics.json", "w", encoding="utf-8", newline="\n") as f:
    rows = ",\n".join(f"    {json.dumps(c)}: {json.dumps(a)}" for c, a in advances.items())
    f.write(f'{{\n  "widths": {json.dumps(WIDTHS)},\n  "advances": {{\n{rows}\n  }}\n}}\n')
