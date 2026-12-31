"""月次レポートの PowerPoint 版を作る。

HTML 版（monthly-report.html）と同じ「共通の型」（report-model.js が書き出す JSON）だけを読む。
使い方（client-portal フォルダで）:
    node report/report-model.js > report/sample-report.json
    python report/build_report_pptx.py report/sample-report.json report/monthly-report-sample.pptx
"""
import json
import math
import sys

from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

FONT = "Meiryo"
NAVY = RGBColor(0x07, 0x0B, 0x18)
INK = RGBColor(0x0F, 0x14, 0x24)
INK2 = RGBColor(0x4F, 0x58, 0x6D)
INK3 = RGBColor(0x79, 0x82, 0x9A)
BLUE = RGBColor(0x33, 0x66, 0xFF)
CYAN = RGBColor(0x22, 0xD3, 0xEE)
WASH = RGBColor(0xF1, 0xF4, 0xFB)
RULE = RGBColor(0xE4, 0xE7, 0xEF)
WARN_BG = RGBColor(0xFF, 0xF4, 0xE8)
WARN = RGBColor(0xB5, 0x47, 0x08)
OK = RGBColor(0x12, 0x80, 0x5C)
BAD = RGBColor(0xB4, 0x23, 0x18)
NEG = RGBColor(0xC2, 0x74, 0x0C)
POS = RGBColor(0x0E, 0x93, 0x84)
VISION = RGBColor(0x6B, 0x4F, 0xD8)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)

BADGES = {
    "std": "標準",
    "shonin": "オプション：成果承認",
    "hyoki": "オプション：表記チェック",
    "report": "オプション：月次レポート",
    "kaitaku": "オプション：新規メディアの調査・開拓",
    "vision": "データをいただける場合（構想）",
}

W, H = Inches(13.333), Inches(7.5)
LEFT = Inches(0.6)
CW = W - Inches(1.2)  # 本文の幅
LINE = 1.25  # 行の高さ（文字の大きさに対する倍率）


def lines_needed(text, width_emu, size_pt):
    per_line = max(1, int(width_emu / 12700 / size_pt))
    return sum(max(1, math.ceil(len(x) / per_line)) for x in text.split("\n"))


def box_height(text, width_emu, size_pt, pad_lines=0.4):
    return Emu(int((lines_needed(text, width_emu, size_pt) + pad_lines) * size_pt * LINE * 12700))


def add_text(slide, x, y, w, text, size, color=INK, bold=False, fill=None, align=PP_ALIGN.LEFT, h=None):
    h = h or box_height(text, w, size)
    shp = slide.shapes.add_textbox(x, y, w, h) if fill is None else slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, w, h)
    if fill is not None:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
        shp.line.fill.background()
    tf = shp.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.08)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = MSO_ANCHOR.TOP
    for i, line in enumerate(text.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        r = p.add_run()
        r.text = line
        r.font.name = FONT
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color
    return shp, y + h


def style_cell(cell, text, size, color=INK, bold=False, fill=None, align=PP_ALIGN.LEFT):
    cell.text = ""
    tf = cell.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    r = p.add_run()
    r.text = str(text)
    r.font.name = FONT
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = color
    cell.margin_left = cell.margin_right = Inches(0.05)
    cell.margin_top = cell.margin_bottom = Inches(0.02)
    if fill is not None:
        cell.fill.solid()
        cell.fill.fore_color.rgb = fill


def is_num(col):
    return any(k in col for k in ("件", "円", "%", "率", "あたり", "（")) and "理由" not in col


def block_table(slide, b, y):
    cols, rows = b["cols"], b["rows"]
    size = 10 if len(rows) <= 7 else 9
    # 列の幅: 文字数に比例。最後の列が長文なら広く取る
    lens = [max(len(str(c)), *(len(str(r[i])) for r in rows)) for i, c in enumerate(cols)]
    lens = [min(l, 40) + 2 for l in lens]
    total = sum(lens)
    widths = [int(CW * l / total) for l in lens]
    row_h = []
    for r in [cols] + rows:
        n = max(lines_needed(str(v), widths[i] - Inches(0.1), size) for i, v in enumerate(r))
        row_h.append(Emu(int((n * size * LINE + 6) * 12700)))
    shp = slide.shapes.add_table(len(rows) + 1, len(cols), LEFT, y, CW, sum(row_h, Emu(0)))
    tb = shp.table
    for i, w in enumerate(widths):
        tb.columns[i].width = Emu(w)
    for j, h in enumerate(row_h):
        tb.rows[j].height = h
    for i, c in enumerate(cols):
        style_cell(tb.cell(0, i), c, size, INK2, True, WASH, PP_ALIGN.RIGHT if is_num(c) else PP_ALIGN.LEFT)
    for j, r in enumerate(rows, start=1):
        for i, v in enumerate(r):
            style_cell(tb.cell(j, i), v, size, INK, False, WHITE, PP_ALIGN.RIGHT if is_num(cols[i]) else PP_ALIGN.LEFT)
    return y + sum(row_h, Emu(0)) + Inches(0.15)


def block_kpis(slide, b, y):
    items = b["items"]
    gap = Inches(0.15)
    w = int((CW - gap * (len(items) - 1)) / len(items))
    h = Inches(1.05)
    for i, it in enumerate(items):
        x = LEFT + (w + gap) * i
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h)
        card.adjustments[0] = 0.08
        card.fill.solid()
        card.fill.fore_color.rgb = WHITE
        card.line.color.rgb = RULE
        mk_color = OK if it["mark"] == "◎" else BAD if it["mark"] == "▲" else INK3
        add_text(slide, x + Inches(0.05), y + Inches(0.05), w - Inches(0.5), it["label"], 10, INK2)
        add_text(slide, x + w - Inches(0.45), y + Inches(0.03), Inches(0.4), it["mark"], 14, mk_color, True, align=PP_ALIGN.RIGHT)
        add_text(slide, x + Inches(0.05), y + Inches(0.36), w - Inches(0.1), it["value"], 16, INK, True)
        add_text(slide, x + Inches(0.05), y + Inches(0.72), w - Inches(0.1), it["delta"], 9, INK2)
    return y + h + Inches(0.2)


def block_bars(slide, b, y):
    cd = CategoryChartData()
    cd.categories = [s["label"] for s in b["series"]]
    cd.add_series(b.get("title", "件数"), [s["value"] for s in b["series"]])
    h = Inches(2.0)
    gf = slide.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, LEFT, y, Inches(6.2), h, cd)
    ch = gf.chart
    ch.has_legend = False
    ch.has_title = True
    ch.chart_title.text_frame.text = b.get("title", "")
    ch.chart_title.text_frame.paragraphs[0].runs[0].font.size = Pt(11)
    ch.chart_title.text_frame.paragraphs[0].runs[0].font.name = FONT
    pl = ch.plots[0]
    pl.gap_width = 80
    pl.has_data_labels = True
    pl.data_labels.font.size = Pt(9)
    pl.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END
    pl.series[0].format.fill.solid()
    pl.series[0].format.fill.fore_color.rgb = BLUE
    ch.value_axis.visible = False
    ch.value_axis.has_major_gridlines = False
    ch.category_axis.tick_labels.font.size = Pt(9)
    return y + h + Inches(0.1)


def block_factors(slide, b, y):
    labels = [i["label"] for i in b["items"]] + ["目標との差"]
    values = [i["value"] for i in b["items"]] + [b["actual"] - b["target"]]
    cd = CategoryChartData()
    cd.categories = list(reversed(labels))
    cd.add_series("件数", list(reversed(values)))
    h = Inches(0.42 * len(labels) + 0.3)
    add_text(slide, LEFT, y, CW, f"目標 {b['target']}件 → 実績 {b['actual']}件", 12, INK, True)
    y += Inches(0.4)
    gf = slide.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED, LEFT, y, CW, h, cd)
    ch = gf.chart
    ch.has_legend = False
    pl = ch.plots[0]
    pl.gap_width = 60
    pl.has_data_labels = True
    pl.data_labels.font.size = Pt(9)
    pl.data_labels.number_format = '+0"件";-0"件"'
    pl.data_labels.number_format_is_linked = False
    for idx, v in enumerate(reversed(values)):
        pt = pl.series[0].points[idx]
        pt.format.fill.solid()
        pt.format.fill.fore_color.rgb = POS if v > 0 else NEG
    ch.value_axis.visible = False
    ch.value_axis.has_major_gridlines = False
    ch.category_axis.tick_labels.font.size = Pt(10)
    return y + h + Inches(0.1)


def block_list(slide, b, y, ask=False):
    size = 12
    for s in b["items"]:
        text = ("ご相談　" if ask else "・") + s
        _, y2 = add_text(slide, LEFT, y, CW, text, size, INK, False, WARN_BG if ask else None)
        y = y2 + Inches(0.06 if ask else 0.0)
    return y + Inches(0.1)


def block_badge(slide, kind, x, y):
    text = BADGES.get(kind, kind)
    w = Inches(0.17 * len(text) + 0.3)
    shp = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, Inches(0.3))
    shp.adjustments[0] = 0.5
    shp.fill.solid()
    shp.fill.fore_color.rgb = WHITE
    shp.line.color.rgb = VISION if kind == "vision" else BLUE
    if kind == "vision":
        shp.line.dash_style = 4  # 破線
    tf = shp.text_frame
    tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT
    r.font.size = Pt(9)
    r.font.color.rgb = VISION if kind == "vision" else BLUE
    return w


def build(report, out_path):
    prs = Presentation()
    prs.slide_width, prs.slide_height = W, H
    blank = prs.slide_layouts[6]
    n = len(report["pages"])
    for i, page in enumerate(report["pages"]):
        s = prs.slides.add_slide(blank)
        cover = page["id"] == "cover"
        if cover:
            bg = s.background.fill
            bg.solid()
            bg.fore_color.rgb = NAVY
        fg, fg2 = (WHITE, RGBColor(0x9A, 0xA4, 0xBF)) if cover else (INK, INK3)
        add_text(s, LEFT, Inches(0.25), CW - Inches(1), f"アフィまかせ 月次レポート ／ {report['client']} 御中 ／ 2026年11月分", 9, fg2)
        add_text(s, W - Inches(1.6), Inches(0.25), Inches(1.0), f"{i + 1} / {n}", 9, fg2, align=PP_ALIGN.RIGHT)
        y = Inches(1.4) if cover else Inches(0.6)
        size_h = 30 if cover else 22
        _, y = add_text(s, LEFT, y, CW - Inches(3.2), page["heading"], size_h, fg, True)
        block_badge(s, page["badge"], W - Inches(0.6) - Inches(0.17 * len(BADGES.get(page["badge"], "")) + 0.3), Inches(0.68) if not cover else Inches(1.5))
        bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, LEFT, y + Inches(0.05), Inches(0.07), box_height(page["conclusion"], CW - Inches(0.2), 15))
        bar.fill.solid()
        bar.fill.fore_color.rgb = CYAN if cover else BLUE
        bar.line.fill.background()
        _, y = add_text(s, LEFT + Inches(0.1), y + Inches(0.05), CW - Inches(0.1), page["conclusion"], 15, fg, True, RGBColor(0x14, 0x1D, 0x38) if cover else WASH)
        y += Inches(0.2)
        for b in page["blocks"]:
            if b.get("badge"):
                block_badge(s, b["badge"], LEFT, y)
                y += Inches(0.38)
            t = b["type"]
            if t == "table":
                y = block_table(s, b, y)
            elif t == "kpis":
                y = block_kpis(s, b, y)
            elif t == "bars":
                y = block_bars(s, b, y)
            elif t == "factors":
                y = block_factors(s, b, y)
            elif t in ("bullets", "ask"):
                if cover:
                    for it in b["items"]:
                        _, y = add_text(s, LEFT, y, CW, "・" + it, 14, WHITE)
                else:
                    y = block_list(s, b, y, ask=(t == "ask"))
        add_text(s, LEFT, H - Inches(0.45), CW, report["notes"][0] + "　運営: 合同会社IXS（アフィまかせ）", 9, fg2)
    prs.save(out_path)


if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else "report/sample-report.json"
    out = sys.argv[2] if len(sys.argv) > 2 else "report/monthly-report-sample.pptx"
    with open(src, encoding="utf-8") as f:
        build(json.load(f), out)
    print("wrote", out)
