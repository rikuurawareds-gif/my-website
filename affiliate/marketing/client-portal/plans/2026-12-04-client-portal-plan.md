# お客さま向け管理画面・報告書の見本 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 架空データで、管理画面・媒体調査の報告書・月次レポート（HTML と PowerPoint を同じ中身から）の見本を作る。

**Architecture:** 架空データと業種プリセット（指標の木・判定の基準）を `sample-data.js` に集め、Node のテストで整合（段の件数の大小、合計）を確かめる。各 HTML はこのデータを読んで描く。月次レポートは `report-model.js` が「ページごとの結論と部品」のデータ（JSON）を作り、HTML と PowerPoint（python-pptx）の両方がそれを描く。

**Tech Stack:** 素の HTML/CSS/JS（外部ライブラリ・CDN なし、グラフは SVG を自前で）、Node 26 の `node:test`、Python 3.12 ＋ python-pptx。

**Spec:** `affiliate/marketing/client-portal/specs/2026-12-04-client-portal-design.md`

## Global Constraints
- 置き場所は `affiliate/marketing/client-portal/` の中だけ。記録は `git add <パス>` で自分のファイルだけ（`-A` 禁止）。push の前に `git pull --rebase --autostash origin claude/friendly-hawking-5k5ymh`
- 実在の会社名・メディア名・ASP 名・金額・件数を入れない。名前は「サンプル人材株式会社」「ASP-A〜F」「転職ブログA」形式
- すべてのページに「※見本です。会社名・メディア名・数値はすべて架空です」
- 表記チェックの欄には必ず「一次チェックで、法的な判断ではありません」
- 料金の表示は `docs/pricing.md` どおり: 窓口代行 月100件まで、101件目から1件500円（税別）、80件・100件で通知、やり取りのあるメディア30社まで、ASP 3社まで
- 媒体調査・レポートの回数は数字を出さず「ご契約のプランによります」（PM に相談中）
- 区分の札: 標準／オプション：成果承認／オプション：表記チェック／オプション：月次レポート／オプション：新規メディアの調査・開拓／データをいただける場合（構想）
- 強い対応（停止・一括否認・条件変更）はお客さまの判断として描く
- ネット単価・マージン・粗利は書かない
- 色はサイトのトーン: 濃紺 `#070b18`、青 `#3366ff`、水色 `#22d3ee`、注意 `#b54708`、良 `#12805c`、線 `#e4e7ef`
- Python は `%LOCALAPPDATA%\Programs\Python\Python312\python.exe`

## Review Focus
1. 業種を切り替えたとき、前の業種の段名・指標が画面に残る → すべてのパネルが設定から描き直される（Task 3 のテスト: 切り替え後に人材の段名が DOM にない）
2. 件数0の段で率・1件あたりの費用が NaN/Infinity になる → 「—」を表示（Task 1 の `rate`/`cpa` テスト）
3. 窓口代行の件数が100件を超えた月の加算額の計算違い → 101件目から1件500円（Task 1 のテスト: 118件 → 9,000円）
4. 印刷すると月次レポートの表やグラフがページの途中で切れる → 各ページを `break-after: page`、A4 に収める（Task 5 の確認手順）
5. PowerPoint で日本語が化ける・はみ出す → フォントを「Meiryo」に固定し、長い文は事前に折り返す（Task 6 のテスト: 全スライドのテキストが枠内の文字数上限以下）

---

### Task 1: 架空データと業種プリセット

**Files:**
- Create: `affiliate/marketing/client-portal/sample-data.js`
- Test: `affiliate/marketing/client-portal/tests/sample-data.test.js`

**Interfaces:**
- Produces（UMD: ブラウザでは `window.SampleData`、Node では `module.exports`）:
  - `PRESETS: { jinzai, tsuhan, fudosan }` 各 `{ id, label, clientName, stages:[{key,label,source:'asp'|'crm',badge}], tree:{key,label,children:[...]}, quality:[{key,label}], rule:{qty:stageKey, qual:{num:stageKey, den:stageKey}, costStage:stageKey, period:'直近3か月'} }`
  - `build(presetId, seed=1): Dataset` — `{ preset, month:'2026-11', asps:[{id,name,…stageCounts,cost,approved,rejected:{dup,test,cancel},pending,reflected, approvedAmount, billedAmount, invoiceDiff}], media:[{id,name,asp,type,stageCounts,cost,quality:{…}, verdict, reason, next, needsClient}], monthly:[6か月分 {month, stageCounts, cost}], budget:{monthly, spent, forecast}, inbox:[{id,kind,from,title,facts:[],proposal,due,options:[label]}], hyoki:[{media,article,issue,requested,due,tries,status:'requested'|'recheck'|'fixed'|'client'}], madoguchi:{count, byKind:{}, byPartner:[], mediaCount, cap}, survey:{unlinked:[…], dormant:[…]} }`
  - `rate(n, d): number|null`、`cpa(cost, n): number|null`、`fmtRate(x)`/`fmtYen(x)`/`fmtNum(x)` — null は「—」
  - `overage(count): { extraCount, extraYen }`
  - `classify(media, avg): '強化'|'改善'|'育成'|'停止'`

- [ ] **Step 1: テストを書く**

```js
// 実行: node --test affiliate/marketing/client-portal/tests/
const D = require('../sample-data.js');
test('段の件数は前の段を超えない（全プリセット・全ASP・全メディア）', ...);
test('承認＋否認＋要確認＝発生', ...);
test('同じ seed なら同じデータ', () => assert.deepStrictEqual(D.build('jinzai',1), D.build('jinzai',1)));
test('人材の規模: 月の発生 350〜450件、ASP 6社、メディア 25〜35', ...);
test('rate/cpa は分母0で null、表示は「—」', () => { assert.equal(D.rate(3,0), null); assert.equal(D.fmtRate(null), '—'); });
test('overage: 100件→0円、118件→18件 9,000円', () => assert.deepStrictEqual(D.overage(118), {extraCount:18, extraYen:9000}));
test('判定: 4区分すべてが人材データに1件以上ある', ...);
test('名前に実在の ASP 名が入っていない', () => /* afb|A8|felmat|プレスコ|アクセストレード|レントラックス|もしも|バリューコマース を含まない */);
test('3プリセットとも stages の key が tree に現れる', ...);
```

- [ ] **Step 2: 失敗を確認** — `node --test affiliate/marketing/client-portal/tests/` → FAIL（モジュールがない）
- [ ] **Step 3: 実装** — mulberry32 の疑似乱数。段ごとの率は業種ごとの基準値 × メディアごとのばらつきで、件数は前の段から二項に近い丸めで作る。判定は `rule` の量（`qty` 段の件数がメディア平均以上か）× 質（`qual` の率が全体平均以上か）。停止は「費用あり・直近3か月の最終段0件」または「表記の依頼に3回応じない」。確認のお願いは5件（単価の相談・成果の要確認・表記3回・停止の提案・上限件数の確認）、文面はご利用ガイドの例と矛盾させない。窓口代行の件数は今月 86件（80件の通知済み）
- [ ] **Step 4: 通ることを確認** — 同じコマンドで全 PASS
- [ ] **Step 5: Commit** — `git add affiliate/marketing/client-portal/sample-data.js affiliate/marketing/client-portal/tests/sample-data.test.js` → `feat(client-portal): 架空データと業種プリセット`

### Task 2: 共通の見た目と部品

**Files:**
- Create: `affiliate/marketing/client-portal/assets/portal.css`、`assets/ui.js`
- Test: `tests/ui.test.js`

**Interfaces:**
- Produces（`window.UI` / `module.exports`）: `badge(kind): string`（HTML。kind は Global Constraints の6区分のキー `std|shonin|hyoki|report|kaitaku|vision`）、`funnelSvg(stages, counts, opts): string`、`barSvg(series, opts)`、`scatterSvg(points, opts)`（4区画の背景つき）、`meterSvg({value, marks:[80,100,cap]})`、`table(cols, rows): string`。すべて文字列を返す純関数（Node でテストできる）

- [ ] **Step 1: テスト** — `badge('vision')` に「データをいただける場合（構想）」と class `b-vision`／`funnelSvg` が段の数だけ `<rect` を出し、0件でも NaN を含まない／`meterSvg({value:86,marks:[80,100,150]})` に 3 本の線／`table` が `<`・`&` をエスケープする
- [ ] **Step 2: 失敗を確認** → **Step 3: 実装**（構想のパネルは破線の枠 `.panel.vision`、印刷用の `@media print`）→ **Step 4: PASS** → **Step 5: Commit**

### Task 3: 管理画面 portal.html

**Files:**
- Create: `affiliate/marketing/client-portal/portal.html`、`assets/portal.js`
- Test: `tests/portal.test.js`（`render(dataset): string` を Node で呼び、文字列を検査）

**Interfaces:**
- Consumes: `SampleData.build/PRESETS`、`UI.*`
- Produces: `Portal.render(dataset, tab): string`（タブ: `home|inbox|results|media|shonin|hyoki|madoguchi|settings`）、ブラウザでは業種の切り替え・タブ・返事のボタン（押すと「返事済み」に変わる、見本の中だけ）

- [ ] **Step 1: テスト**
  - 各タブに区分の札がある（home 以外は1つ以上、results は `vision` を含む）
  - 架空である旨の注記が全タブにある、`hyoki` に「一次チェックで、法的な判断ではありません」
  - `inbox` に「同じ内容は Chatwork にも届きます」と、各カードに2〜3個のボタン
  - `madoguchi` に「100件」「1件500円」「30社」「一斉送信は数えません」
  - 業種を `tsuhan` にした `results` に人材の段名（「面接」）がなく、「継続」がある（Review Focus 1）
  - `media` の判定の横に「この判定に使った指標」
  - `settings` に指標の木の全ノード名
  - 回数の表示は「ご契約のプランによります」で、数字の回数を出さない
- [ ] **Step 2: FAIL** → **Step 3: 実装**（設計書 8章の8タブ。ホームの最初の一行は確認のお願いの件数と期限が今日の件数）→ **Step 4: PASS**
- [ ] **Step 5: ブラウザで確認** — `preview_start` でファイルを開き、3業種 × 8タブを切り替えて、コンソールにエラーがないこと、375px 幅で横にはみ出さないことを確認
- [ ] **Step 6: Commit**

### Task 4: 媒体調査の報告書 media-survey.html

**Files:**
- Create: `affiliate/marketing/client-portal/media-survey.html`、`assets/survey.js`
- Test: `tests/survey.test.js`

**Interfaces:**
- Consumes: `SampleData.build('jinzai').survey`、`UI.*`
- Produces: `Survey.render(dataset): string`

- [ ] **Step 1: テスト** — 設計書 9章の5節の見出しがそろう／未提携の一覧が優先順位の順で、各行に理由・次の一手・推定の幅（「〜」を含む）／止まっている提携の各行に「再開の打ち手」か「停止を検討（御社の判断）」／ASP に話す材料の6点（強み・検索需要・リンクを使っているメディア・報酬比較・CVR と理由・ASP 側の収益）／「推定」「成果を約束するものではありません」の注記／札 `kaitaku`
- [ ] **Step 2: FAIL** → **Step 3: 実装** → **Step 4: PASS** → **Step 5: ブラウザと印刷プレビューで確認** → **Step 6: Commit**

### Task 5: 月次レポートの中身（共通の型）と HTML

**Files:**
- Create: `affiliate/marketing/client-portal/report/report-model.js`、`report/monthly-report.html`、`report/sample-report.json`（`node report/report-model.js > report/sample-report.json` で作る）
- Test: `tests/report-model.test.js`

**Interfaces:**
- Consumes: `SampleData.build('jinzai')`
- Produces: `buildReport(dataset): Report` — `{ title, client, month, notes:[string], pages:[{ id, heading, conclusion, badge, blocks:[ {type:'kpis', items:[{label,value,delta,mark:'◎'|'○'|'▲'}]} | {type:'table', cols, rows} | {type:'bars', series} | {type:'bullets', items} | {type:'ask', items:[string]} ] }] }`。HTML と PowerPoint はこの型だけを読む

- [ ] **Step 1: テスト** — ページは設計書 10章の8ページ、各ページに `conclusion`（空でない1文）／差分サマリの `mark` は3種のどれか／要因分解の各要素の合計が目標との差に一致／ご相談は「問題ないでしょうか？」で終わる／`notes` に架空・一次チェック・成果の保証なしの3つ／JSON に直したものが `JSON.parse` で戻る
- [ ] **Step 2: FAIL** → **Step 3: 実装**（HTML は `sample-report.json` を埋め込んで描く。A4 縦、各ページ `break-after: page`）→ **Step 4: PASS**
- [ ] **Step 5: 印刷プレビュー（PDF）で8ページ・はみ出しなしを確認**（Review Focus 4）
- [ ] **Step 6: Commit**

### Task 6: 月次レポートの PowerPoint 版

**Files:**
- Create: `affiliate/marketing/client-portal/report/build_report_pptx.py`、`report/monthly-report-sample.pptx`（生成物も見本として置く）
- Test: `tests/test_build_report_pptx.py`（`python -m unittest`）

**Interfaces:**
- Consumes: `report/sample-report.json`（Task 5 の `Report` 型）
- Produces: `build(report: dict, out_path: str) -> None`（16:9、1ページ＝1スライド＋表紙、フォント Meiryo、色は Global Constraints）

- [ ] **Step 0: `python -m pip install --user python-pptx`**（無料）
- [ ] **Step 1: テスト** — スライド数＝ページ数＋1／各スライドの最初のテキストが `heading`、2番目が `conclusion`／表のセル数が `rows×cols`／全テキストに架空の注記のあるスライドがある／各テキスト枠の文字数が上限（タイトル40・本文の1行60）以下（Review Focus 5）
- [ ] **Step 2: FAIL** → **Step 3: 実装**（表は python-pptx の表、棒グラフは `add_chart`）→ **Step 4: PASS**
- [ ] **Step 5: 生成物を画像にして目で確認**（PowerPoint が無ければ LibreOffice が使えるか確認し、無ければ「見た目は未確認」と記録）
- [ ] **Step 6: Commit**

### Task 7: 公開（Artifact）と記録・報告

- [ ] **Step 1:** Artifact の quickstart → artifact-design を読み、3つの HTML を非公開の Artifact として公開（`files` で assets と sample-data.js を同梱）
- [ ] **Step 2:** `README.md`（このフォルダの中身・作り直し方・テストの実行方法・注意書き）を書く
- [ ] **Step 3:** `docs/workstreams.md` に自分の欄（状態）と、受け渡しに「`marketing/client-portal/` を作った」1行を足す
- [ ] **Step 4:** `git add` 自分のファイルだけ → commit → `git pull --rebase --autostash origin claude/friendly-hawking-5k5ymh` → push
- [ ] **Step 5:** AFF PM に SendMessage（Artifact のリンク、ファイルの場所、決めたこと・迷ったこと、compliance-reviewer を通してほしい旨、料金の相談の返事待ち）
- [ ] **Step 6:** 経営ダッシュボードに自分の行と「最近の動き」1行（メモリ `exec-dashboard` の手順）
