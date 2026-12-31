# 月次レポートの PowerPoint 版のテスト。
# 実行（client-portal フォルダで）: python -m unittest discover -s tests -p "test_*.py"
import json
import os
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "report"))

from pptx import Presentation  # noqa: E402
from pptx.util import Emu  # noqa: E402
import build_report_pptx as B  # noqa: E402


def texts(slide):
    out = []
    for sh in slide.shapes:
        if sh.has_text_frame and sh.text_frame.text.strip():
            out.append(sh.text_frame.text)
    return out


class BuildReportPptx(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(os.path.join(ROOT, "report", "sample-report.json"), encoding="utf-8") as f:
            cls.rep = json.load(f)
        cls.tmp = tempfile.mkdtemp()
        cls.path = os.path.join(cls.tmp, "out.pptx")
        B.build(cls.rep, cls.path)
        cls.prs = Presentation(cls.path)

    def test_slide_count_is_pages(self):
        # 表紙もページの1つ（cover）なので、スライド数＝ページ数
        self.assertEqual(len(self.prs.slides), len(self.rep["pages"]))

    def test_heading_then_conclusion(self):
        for slide, page in zip(self.prs.slides, self.rep["pages"]):
            t = texts(slide)
            self.assertIn(page["heading"], t, page["id"])
            self.assertIn(page["conclusion"], t, page["id"])
            self.assertLess(t.index(page["heading"]), t.index(page["conclusion"]))

    def test_tables_have_all_cells(self):
        for slide, page in zip(self.prs.slides, self.rep["pages"]):
            want = [b for b in page["blocks"] if b["type"] == "table"]
            got = [sh.table for sh in slide.shapes if sh.has_table]
            self.assertEqual(len(got), len(want), page["id"])
            for tb, b in zip(got, want):
                self.assertEqual(len(tb.rows), len(b["rows"]) + 1)
                self.assertEqual(len(tb.columns), len(b["cols"]))

    def test_sample_note_on_every_slide(self):
        for slide in self.prs.slides:
            self.assertTrue(any("架空" in t for t in texts(slide)))

    def test_font_is_meiryo(self):
        for slide in self.prs.slides:
            for sh in slide.shapes:
                if sh.has_text_frame:
                    for p in sh.text_frame.paragraphs:
                        for r in p.runs:
                            self.assertEqual(r.font.name, "Meiryo")

    def test_bars_become_chart(self):
        res = self.prs.slides[[p["id"] for p in self.rep["pages"]].index("results")]
        self.assertTrue(any(sh.has_chart for sh in res.shapes))

    def test_content_above_footer(self):
        # 本文（表・グラフ・文）が下の注記（7.05インチ）に重ならず、スライドの右端も越えない
        for i, slide in enumerate(self.prs.slides, 1):
            body = [sh for sh in slide.shapes if sh.top < Emu(int(6.9 * 914400))]
            self.assertLess(max(sh.top + sh.height for sh in body), Emu(int(7.05 * 914400)), f"slide {i}")
            self.assertLessEqual(max(sh.left + sh.width for sh in slide.shapes), self.prs.slide_width, f"slide {i}")

    def test_text_fits_boxes(self):
        # 1行あたりの文字数 × 行数で、枠の高さに収まるかを概算する
        for slide in self.prs.slides:
            for sh in slide.shapes:
                if not sh.has_text_frame:
                    continue
                for p in sh.text_frame.paragraphs:
                    for r in p.runs:
                        size = r.font.size.pt if r.font.size else 14
                        per_line = max(1, int(sh.width / 12700 / size))
                        lines = sum(-(-len(x) // per_line) for x in sh.text_frame.text.split("\n"))
                        self.assertLessEqual(lines * size * 1.25 * 12700, sh.height * 1.05, sh.text_frame.text[:30])


if __name__ == "__main__":
    unittest.main()
