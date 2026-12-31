"""LP「連絡の窓口」の前後の図（2点）と、引き受けること・オプションの絵（9点）を書き出す。
使い方: python make_service_svgs.py <site/assets/img>
絵の決まりは make_svgs.py と同じ（線は濃紺2px、任せた部分だけ青→水色、困りごとは橙）。文字は絵の中に最小限。
"""
import sys
from pathlib import Path

OUT = Path(sys.argv[1])
FT = 'font-family="Noto Sans JP,Hiragino Kaku Gothic ProN,Yu Gothic,sans-serif"'
INK, SUB, LINE, WARN, CYAN = "#0f1424", "#5b6378", "#c5ccdd", "#b54708", "#22d3ee"


def grad(x2, y2=0, i="g"):
    return (f'<defs><linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{x2}" y2="{y2}">'
            '<stop offset="0" stop-color="#3366ff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>')


def svg(title, body, vb, g):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img"><title>{title}</title>{g}{body}</svg>\n'


def t(x, y, s, size=14, fill=INK, anchor="start", w=700):
    return f'<text x="{x}" y="{y}" {FT} font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}">{s}</text>'


def bubble(x, y, w, who, msg, rot=0, badge=None):
    """いまの図の吹き出し。who=差出人、msg=用件、badge=未読の数"""
    b = f'<g transform="rotate({rot} {x + w / 2} {y + 26})">'
    b += f'<rect x="{x}" y="{y}" width="{w}" height="52" rx="12" fill="#fff" stroke="{LINE}" stroke-width="1.5"/>'
    b += t(x + 14, y + 20, who, 13, SUB) + t(x + 14, y + 40, msg, 16, INK)
    if badge:
        b += f'<circle cx="{x + w - 4}" cy="{y + 4}" r="13" fill="{WARN}"/>' + t(x + w - 4, y + 9, badge, 13, "#fff", "middle", 900)
    return b + '</g>'


# ---------- いま: 夜の机。用件が四方から重なり、担当者は頭を抱えている ----------
now = f'''
<rect x="0" y="0" width="480" height="380" rx="14" fill="#e9edf6"/>
<g fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M96 352H384"/><path d="M120 352v20M360 352v20"/></g>
<path d="M186 352c-6-52 14-84 54-84s60 32 54 84z" fill="#fff" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
<circle cx="240" cy="240" r="29" fill="#fff" stroke="{INK}" stroke-width="2.5"/>
<path d="M212 236c0-20 12-31 28-31s28 11 28 31c-8-10-18-13-28-13s-20 3-28 13z" fill="{INK}"/>
<g fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M227 244l8 3-8 3M253 244l-8 3 8 3"/><path d="M234 258c3-4 9-4 12 0"/></g>
<g fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M192 322l-22-34 38-40M288 322l22-34-38-40"/></g>
<g fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M187 325l-25-38 42-45M197 317l-18-28 34-35M293 325l25-38-42-45M283 317l18-28-34-35"/></g>
<rect x="200" y="314" width="80" height="38" rx="4" fill="{INK}"/><rect x="190" y="349" width="100" height="6" rx="3" fill="{INK}"/>
<path d="M282 212c6 8 6 14 0 15-6-1-6-7 0-15z" fill="#8fb4ff"/>
<g fill="#fff" stroke="{LINE}" stroke-width="1.5"><rect x="102" y="337" width="66" height="14" rx="2"/><rect x="108" y="323" width="62" height="14" rx="2"/><rect x="100" y="309" width="64" height="14" rx="2"/></g>
<circle cx="348" cy="328" r="22" fill="#fff" stroke="{INK}" stroke-width="2.5"/><path d="M348 328V313M348 328l-10-6" stroke="{WARN}" stroke-width="3" stroke-linecap="round"/>
''' + bubble(10, 148, 152, "メディア B", "単価の相談です", -5, "4") + bubble(308, 146, 152, "メディア E", "掲載の確認です", 5, "3") \
    + bubble(14, 78, 176, "ASP の担当 A", "素材が古いままです", -3) + bubble(268, 74, 194, "ASP の担当 C", "特単の期限は今日です", 4, "7") \
    + bubble(30, 12, 194, "メディア D", "提携の審査まだですか", -2, "5") + bubble(236, 10, 176, "ASP の担当 B", "定例の日程は？", 2)

# ---------- 任せたあと: 同じ用件が並んで返信済みになり、担当者の机には1枚だけ ----------
msgs = ["提携の審査", "素材の差し替え", "特単の期限", "定例の日程", "単価の相談"]
row = ""
for i, m in enumerate(msgs):
    y = 48 + i * 42
    row += f'<rect x="14" y="{y}" width="166" height="34" rx="10" fill="#141d38" stroke="rgba(255,255,255,.2)"/>'
    row += t(28, y + 22.5, m, 14, "#e8ecf7")
    if m == "単価の相談":  # 決めた範囲を超える用件だけ、御社の判断へ回る
        row += f'<circle cx="161" cy="{y + 17}" r="10" fill="#f2b84b"/>' + t(161, y + 22, "？", 13, INK, "middle", 900)
    else:
        row += f'<circle cx="161" cy="{y + 17}" r="10" fill="url(#g)"/><path d="M156 {y + 17}l4 4 6-8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    row += f'<path d="M180 {y + 17}C204 {y + 17} 198 150 214 150" fill="none" stroke="#3a4566" stroke-width="1.8"/>'
W = "#e8ecf7"
after = f'''
<rect x="0" y="0" width="480" height="380" rx="14" fill="#0d1428"/>
{t(14, 32, "返信・調整", 13, "#9aa4bf")}{row}
<circle cx="252" cy="150" r="42" fill="#141d38" stroke="url(#g)" stroke-width="3"/>
<g fill="none" stroke="url(#g)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="252" cy="139" r="11"/><path d="M233 171c1-13 8-19 19-19s18 6 19 19"/><path d="M238 140v-3c0-20 28-20 28 0v3M266 142c0 6-4 9-9 9"/></g>
{t(252, 212, "アフィまかせ", 15, "#fff", "middle", 900)}{t(252, 230, "の担当者が返信", 12.5, "#9aa4bf", "middle")}
<path d="M296 150C330 150 352 150 368 122" fill="none" stroke="url(#g)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"/>
<g transform="rotate(3 398 78)"><rect x="330" y="34" width="136" height="78" rx="12" fill="#fff"/>
{t(344, 57, "単価の相談", 15, INK)}<path d="M344 68h84" stroke="{LINE}" stroke-width="3" stroke-linecap="round"/>
<rect x="344" y="79" width="108" height="23" rx="11.5" fill="#fff6ea"/>{t(398, 95, "判断のお願い", 13, WARN, "middle", 900)}</g>
<path d="M334 354c-5-50 12-80 48-80s53 30 48 80z" fill="#0d1428" stroke="{W}" stroke-width="2.5" stroke-linejoin="round"/>
<circle cx="382" cy="244" r="28" fill="#0d1428" stroke="{W}" stroke-width="2.5"/>
<path d="M355 240c0-19 12-29 27-29s27 10 27 29c-8-9-17-12-27-12s-19 3-27 12z" fill="{W}"/>
<g fill="none" stroke="{W}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M368 247c2-3 6-3 8 0M388 247c2-3 6-3 8 0"/><path d="M375 257c4 5 10 5 14 0"/>
<path d="M268 354H470M290 354v18M452 354v18"/></g>
<rect x="286" y="328" width="24" height="25" rx="4" fill="#0d1428" stroke="{W}" stroke-width="2.5"/><path d="M286 334h-5a5 5 0 0 0 0 12h5" fill="none" stroke="{W}" stroke-width="2.5"/>
<path d="M293 320c-4-6 4-8 0-14M303 320c-4-6 4-8 0-14" fill="none" stroke="{CYAN}" stroke-width="2.2" stroke-linecap="round"/>
<rect x="346" y="318" width="74" height="34" rx="4" fill="#141d38" stroke="{W}" stroke-width="2.5"/>
<path d="M374 335l6 6 11-12" fill="none" stroke="{CYAN}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
{t(140, 330, "御社が返すのは、", 15, "#9aa4bf", "middle")}{t(140, 354, "判断が要るものだけ", 19, "#fff", "middle", 900)}
'''

# ---------- 引き受けること・オプション（120×90） ----------
S = f'fill="none" stroke="{INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'
G = 'fill="none" stroke="url(#g)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
L = f'stroke="{LINE}" stroke-width="2.4" stroke-linecap="round"'


def ok(x, y, r=11):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#g)"/><path d="M{x - r * .45:.1f} {y}l{r * .35:.1f} {r * .38:.1f} {r * .58:.1f} -{r * .74:.1f}" '
            'fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')


ICONS = {
    "svc-renraku": ("ASP の担当者からの連絡に返信する", f'''
<path d="M14 12h54a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7H34l-10 9v-9H14a7 7 0 0 1-7-7V19a7 7 0 0 1 7-7z" fill="#fff" {S[12:]}/><path d="M18 24h44M18 32h26" {L}/>
<path d="M106 42H56a7 7 0 0 0-7 7v16a7 7 0 0 0 7 7h30l10 9v-9h10a7 7 0 0 0 7-7V49a7 7 0 0 0-7-7z" fill="#fff" stroke="url(#g)" stroke-width="3" stroke-linejoin="round"/>{ok(81, 57)}'''),
    "svc-shinsa": ("メディアからの問い合わせと提携の審査", f'''
<rect x="16" y="10" width="62" height="70" rx="6" {S}/><circle cx="34" cy="30" r="7" {S}/><path d="M23 47c1-7 5-10 11-10s10 3 11 10" {S}/><path d="M52 26h18M52 35h12M26 58h42M26 67h30" {L}/>
<rect x="62" y="50" width="48" height="26" rx="6" fill="#fff" stroke="url(#g)" stroke-width="3" transform="rotate(-8 86 63)"/><g transform="rotate(-8 86 63)">{t(86, 68, "提携OK", 11.5, "#3366ff", "middle", 900)}</g>'''),
    "svc-tokutan": ("特単とキャンペーンの期限を管理する", f'''
<rect x="12" y="16" width="70" height="62" rx="7" {S}/><path d="M12 33h70M30 10v11M64 10v11" {S}/>
<g fill="#eef1f8"><rect x="21" y="41" width="12" height="11" rx="2"/><rect x="41" y="41" width="12" height="11" rx="2"/><rect x="61" y="41" width="12" height="11" rx="2"/><rect x="21" y="59" width="12" height="11" rx="2"/></g><rect x="41" y="59" width="12" height="11" rx="2" fill="url(#g)"/>
<circle cx="88" cy="58" r="20" fill="#fff" stroke="url(#g)" stroke-width="3"/><path d="M88 46v13l8 5" {S}/>'''),
    "svc-sozai": ("受け取った素材を登録して差し替える", f'''
<rect x="8" y="18" width="50" height="34" rx="5" fill="#fff" stroke="{LINE}" stroke-width="2.2"/><path d="M16 44l10-12 8 8 6-6 10 10" fill="none" stroke="{LINE}" stroke-width="2.4" stroke-linejoin="round"/>
<rect x="60" y="38" width="52" height="38" rx="5" fill="#fff" stroke="url(#g)" stroke-width="3"/><path d="M68 68l11-14 9 9 6-6 11 11" {G}/><circle cx="98" cy="48" r="4" fill="url(#g)"/>
<path d="M66 20c12-6 24-2 28 8" {S}/><path d="M97 20l-2 10-9-5" {S}/><path d="M50 72c-12 4-22 0-26-9" {S}/><path d="M20 71l3-9 9 4" {S}/>'''),
    "svc-matome": ("週に1回、まとめの報告が届く", f'''
<rect x="26" y="8" width="60" height="76" rx="6" {S}/><path d="M38 24h36" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><path d="M50 38h26M50 50h26M50 62h18" {L}/>
<path d="M37 38l3 3 5-6M37 50l3 3 5-6M37 62l3 3 5-6" fill="none" stroke="url(#g)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="92" cy="22" r="18" fill="url(#g)"/>{t(92, 27, "週1", 13.5, "#fff", "middle", 900)}'''),
    "opt-shonin": ("成果のデータを突き合わせて承認する", f'''
<rect x="8" y="14" width="40" height="60" rx="5" {S}/><rect x="72" y="14" width="40" height="60" rx="5" {S}/><path d="M15 28h26M15 44h26M15 60h26M79 28h26M79 44h26M79 60h26" {L}/>
<path d="M50 28h20M50 60h20" {G}/>{ok(60, 44, 13)}'''),
    "opt-check": ("記事の表記を確かめて修正を頼む", f'''
<rect x="16" y="8" width="62" height="74" rx="6" {S}/><rect x="25" y="17" width="24" height="14" rx="3" fill="url(#g)"/>{t(37, 28, "PR", 10, "#fff", "middle", 900)}<path d="M25 42h42M25 52h42M25 62h22" {L}/>
<circle cx="82" cy="52" r="19" fill="#fff" fill-opacity=".85" stroke="{INK}" stroke-width="2.4"/><path d="M96 66l13 13" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><path d="M73 52l6 6 11-12" {G}/>'''),
    "opt-report": ("ばらばらの数字を1つの月次レポートにする", f'''
<g fill="#fff" stroke="{LINE}" stroke-width="2.2"><rect x="6" y="10" width="28" height="18" rx="4"/><rect x="6" y="36" width="28" height="18" rx="4"/><rect x="6" y="62" width="28" height="18" rx="4"/></g>
<path d="M36 19c10 0 8 26 16 26M36 45h16M36 71c10 0 8-26 16-26" fill="none" stroke="#9aa4bf" stroke-width="2"/>
<rect x="54" y="8" width="58" height="74" rx="6" {S}/><path d="M64 22h30" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><g fill="url(#g)"><rect x="64" y="54" width="9" height="18" rx="2"/><rect x="79" y="44" width="9" height="28" rx="2"/><rect x="94" y="33" width="9" height="39" rx="2"/></g>'''),
    "opt-kaitaku": ("まだ載っていないメディアを探して掲載を頼む", f'''
<g fill="#fff" stroke="{LINE}" stroke-width="2.2"><rect x="8" y="10" width="42" height="30" rx="5"/><rect x="8" y="50" width="42" height="30" rx="5"/><rect x="66" y="10" width="42" height="30" rx="5"/></g><path d="M16 21h26M16 30h16M16 61h26M16 70h16M74 21h26M74 30h16" {L}/>
<rect x="66" y="50" width="42" height="30" rx="5" fill="#eef3ff" stroke="url(#g)" stroke-width="3"/><path d="M87 57v16M79 65h16" {G}/>'''),
}

OUT.mkdir(parents=True, exist_ok=True)
clean = lambda x: "".join(line.strip() for line in x.strip().splitlines()) + "\n"
(OUT / "mado-now.svg").write_text(clean(svg("ASP とメディアからの用件が重なり、御社の担当者が1人で頭を抱えている図", now, "0 0 480 380", "")), encoding="utf-8")
(OUT / "mado-after.svg").write_text(clean(svg("同じ用件にアフィまかせの担当者が返信し、御社の担当者には判断が要るものだけが届く図", after, "0 0 480 380", grad(480))), encoding="utf-8")
for name, (title, body) in ICONS.items():
    (OUT / f"{name}.svg").write_text(clean(svg(title, body, "0 0 120 90", grad(120, 90))), encoding="utf-8")
print(2 + len(ICONS), "svg written")
