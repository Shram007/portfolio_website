"""Builds the display face used by the Projects index.

Takes the Anybody variable font (OFL), pins its weight, keeps the width axis and
basic Latin only, and writes:
  src/fonts/anybody-wdth.woff2   the font the page loads
  src/lib/typeMetrics.json       advance widths, so src/lib/fitWidth.ts can set
                                 every name to the same measure without the browser

Usage: python scripts/display-font.py path/to/anybody-latin-standard-normal.woff2
Needs: fonttools, brotli, skia-pathops. Source: npm package @fontsource-variable/anybody.
"""

import json
import sys

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.ttLib.tables.TupleVariation import TupleVariation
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


def merge_overlaps(font, char, narrow, wide):
    """Draws `char` as one outline. Its parts overlap in the source, which shows as seams when only outlined.

    Variable fonts can't have overlaps removed directly, so this does it at two widths where the result has
    the same points, and puts those back as the glyph. The shapes change evenly with width, so two are enough.
    """
    name = font.getBestCmap()[ord(char)]
    drawn = {}
    for width in (narrow, 100, wide):
        static = instantiateVariableFont(TTFont("src/fonts/anybody-wdth.woff2"), {"wdth": width})
        removeOverlaps(static, [name])
        glyph = static["glyf"][name]
        points = [*glyph.coordinates, (0, 0), (static["hmtx"][name][0], 0), (0, 0), (0, 0)]
        drawn[width] = (glyph, points)
    base, at_100 = drawn[100]
    for glyph, _ in drawn.values():
        assert bytes(glyph.flags) == bytes(base.flags) and glyph.endPtsOfContours == base.endPtsOfContours, char

    def delta(width, target):
        scale = (target - 100) / (width - 100)
        return GlyphCoordinates(
            [(round((x - x0) * scale), round((y - y0) * scale)) for (x, y), (x0, y0) in zip(drawn[width][1], at_100)]
        )

    font["glyf"][name] = base
    font["gvar"].variations[name] = [
        TupleVariation({"wdth": (-1.0, -1.0, 0.0)}, delta(narrow, 50)),
        TupleVariation({"wdth": (0.0, 1.0, 1.0)}, delta(wide, 150)),
    ]


font = TTFont("src/fonts/anybody-wdth.woff2")
merge_overlaps(font, "R", 75, 150)
merge_overlaps(font, "Q", 75, 125)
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
