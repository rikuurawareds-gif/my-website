# SEO・AIO 毎日の運用手順書（最速モード）

作成: 2026-11-28（SEO・AIO 担当）。オーナーの方針「スピードを最高レベルに。ほぼ毎日、データ分析・コラム追加・市場調査・リライト・FAQ の改善を行い、AI に選ばれるサービスを調べて質を上げ続ける」による。
定期実行のタスクは、毎回このファイルを最初に読んで動く。

## 0. 毎回最初にやること
1. 作業フォルダ: `C:\Users\rikuu\OneDrive\デスクトップ\Claude\アフィリエイト運用\my-website`
2. `git pull --rebase origin claude/friendly-hawking-5k5ymh`（他のセッションの変更を取り込む。未記録の変更があって失敗したら `git stash` → pull → `git stash pop`）
3. 読む: `affiliate/CLAUDE.md`、`affiliate/docs/workstreams.md`（自分は「SEO・AIO 担当」）、`affiliate/docs/decisions.md` の最新の行、`affiliate/marketing/content-plan.md`、このファイル、最新の `affiliate/marketing/seo-reports/daily/*.md`、`affiliate/marketing/aio-research/*.md`
4. Python は `"$LOCALAPPDATA/Programs/Python/Python312/python.exe"`（以下 PY）
5. **止まっていなかったかを確かめる**（2026-12-18 追加。12/07〜12/17 の11日間、日報・記事・計測シートの自動の書き出しがすべて止まっていたのに、誰も気づかなかったため）: `git log -1 --format=%ad`、最新の日報の日付、計測シートの GSC_ページ の最新の日付を見る。**2日以上あいていたら、日報の先頭と `workstreams.md` の受け渡し（→ PM）に「いつからいつまで止まっていたか、何が止まっていたか」を書く**（計測シートの自動の書き出しは PM の持ち物）
6. **ほかの SEO のタスクが同時に動いていることがある。** `git status` で自分が作っていない未記録のファイル（例: 執筆中の記事）を見つけたら、触らない・build しない・記録しない。週次の見直しは記事を公開しないので build は不要

## 1. 1日の流れ

方針（2026-12-06 オーナー確認）: 新しい記事は1日2本を作り続け、あわせて既存の記事の改善（1日2〜3本）を毎日行う。1ページ目の手前（5〜20位）の記事を上げることを、本数より優先する。
| 時刻（目安） | タスク | やること | 出力 |
|---|---|---|---|
| 毎朝 | 朝の調査と分析 | 市場調査、AI 回答の確認、数字の確認、今日の作業リストを決める | `seo-reports/daily/<日付>.md` |
| 午前 | 記事の追加 | 新しい記事を2本 | 公開 |
| 午後 | リライトと FAQ の改善 | 既存記事2〜3本の改善（順位5〜20位の記事を最優先。新しい記事は書かない） | 公開 |
| 毎週月曜 | 週次の見直し | AI 回答の詳しい確認、競合の確認、記事の候補を30本以上先まで補充、計画と手順の見直し | `seo-reports/weekly/<日付>.md`、content-plan の更新 |

新しい記事は **1日2本が基本、最大3本**。3本目は、その日の候補に独自の数字や知見があるときだけ書く。

## 2. 朝の調査と分析
1. **市場調査**（WebSearch。30分以内）: 消費者庁（ステマ規制・景品表示法）、主要 ASP のお知らせ、アフィリエイト業界のニュースの直近の動き。記事にすべき変化があれば、今日の候補の先頭に入れる
2. **AI 回答の確認**: `marketing/aio-queries.md`（なければ作る。狙う質問を20〜30個）から毎日5問を順番に選び、WebSearch で検索結果の上位と AI による概要に出るサイトを観察する。アフィまかせが出るか、出るのはどんなサイトか、を記録する。ChatGPT・Perplexity の画面での確認は月1回 PM に頼む（`aio-monitor`）
3. **数字の確認**: Google Drive のシート「計測データ_アフィまかせ」（ID `1rwrEPs6HAc-i8PQngdHdWGNsbuUuLGBMEp_cG8t6Icg`）を読む。**Drive の読み取り（read_file_content）は先頭の数十行しか返さないので、download_file_content で xlsx 形式（application/vnd.openxmlformats-officedocument.spreadsheetml.sheet）に書き出し、保存されたファイルを Python（zipfile と xml）で集計する**（2026-12-29 確認。日付はシリアル値）。タブ GSC_ページ・GSC_クエリ（Search Console、3日前の分）と GA4_ページ（前日分）が毎日7時台に自動で入る。直近28日の表示回数・クリック・平均順位、表示は多いのにクリックが少ない記事、順位5〜20位の記事、`/column/` から工数診断・相談への流れを見る。まだ行がなければ「未入荷」と書く。GA4（測定ID G-QWBKWFVKXC、2026-11-29 開始）は **traffic_type=internal（オーナー自身のアクセス）を除いて** 数える。コラムは page_id が `col-` で始まるページ。キーイベントは generate_lead（相談）と diagnosis_complete（工数診断の完了）
4. **今日の作業リスト**: 新しい記事2本（content-plan の一覧の上から。GSC で表示があるのに答える記事がない検索語と、AI 回答の確認で答えるページが少ない質問を優先）と、リライト2〜3本（順位5〜20位の記事を最優先。理由つき: 古い情報、FAQ が弱い、AI に引用されにくい形、内部リンク不足、数字で順位が5〜20位など）
5. 日報に書く: 調べたこと、気づき、今日の作業リスト、PM・オーナーへの依頼

## 3. 記事の追加（1本ごと）
1. `seo-planner` の考え方で、狙う言葉と検索意図、上位の記事との差（自社だけが出せる数字・知見）を決める。差が作れない題材は書かずに後ろへ回す
2. `content-writer` の定義に従って `affiliate/site/content/<slug>.md` を書く（category を必ず入れる）
3. `seo-editor` の定義に従って自分で点検・修正する（正確さ、言い切り、事例と自社の区別、AIO の形、ノウハウの出し方、内部リンク）
4. **build の直前に必ず `git pull --rebase`**（CSS の版番号 ?v= が変わっていると古い版でページが作られるため）→ `PY affiliate/site/build.py` → リンク検査（下）→ `PY affiliate/checker/check.py --html affiliate/site/column/<slug>/index.html --out <scratch>/r.md` で指摘0件（フッターの「金額や契約に関わる連絡は、必ず人が確認します」の1件は誤検知として記録済みなので無視してよい）
5. `compliance-reviewer` をサブエージェントで呼んで「要修正」を直す
6. 関連する既存の記事・まとめ記事から、新しい記事へのリンクを足す
7. `git add <自分のファイルだけ>` → commit → pull --rebase → push（自動で公開）
8. `docs/workstreams.md` の「受け渡し」に1行（PM が X で紹介する）

リンク検査:
```
PY -c "import re,pathlib as p;c=p.Path('affiliate/site/content');s={f.stem for f in c.glob('*.md')};ng=[(f.name,m) for f in c.glob('*.md') for m in re.findall(r'\]\(/column/([^/)]+)/\)',f.read_text(encoding='utf-8')) if m not in s];print('NG',len(ng),ng)"
```

## 4. リライトと FAQ の改善
- 対象は朝の作業リストのとおり。`seo-rewriter` の定義に従う
- 図があると分かりやすい箇所（手順・流れ・比較・内訳）は、記事名と箇所を AFFデザインに受け渡しで依頼する。届いた図は `![説明](/assets/img/diagrams/<名前>.svg)` を単独の行で差し込む
- **FAQ の質**: 各記事の「よくある質問」を、実際に AI に聞かれる質問の形にそろえ、回答の1文目で答えを言い切る。回答は1段落で完結させる。重複する質問は記事ごとに角度を変える
- 直したら `updated` を今日にする。同じ点検（build、リンク検査、check.py、法令に触れる変更は compliance-reviewer）を通して公開
- LP（`site/index.html`）の FAQ やサービス説明の改善案は、PM の持ち物なので `workstreams.md` の受け渡しに案として書く

## 5. 週次の見直し（毎週月曜）
- 先週の日報をすべて読み、うまくいったこと・止まったことをまとめる（日報がない日は「止まっていた日」として数える）
- AI 回答の確認を全質問で行い、先週との変化を書く。**質問ごとに上位8件のうち「広告主・代理店向けのページ」の数を数え、`seo-data/<日付>_aio-serp-30q.md` に同じ形で残す**（2026-12-18 の形。毎週の推移が独自データになる）。2件以下の質問は「空き」とし、記事の候補とリライトの優先に使う
- 検索の道具（Firecrawl の検索）は Google の結果そのものではない。**自社の順位は Search Console、空き具合と競合の形は検索の道具**、と分けて判断する。道具で自社が出ないことだけで「インデックスから外れた」と判断しない
- 競合（運用代行・代理店・比較サイト）の新しいページ、AI に引用されているページの共通点を調べ、`aio-research/` に追記する
- `seo-data-researcher` の考え方で、独自データを1つ増やす（`marketing/seo-data/`）
- 上位の競合のページを1本は全文で読み、長さ・見出しの数・FAQ の数・出典の書き方を自社の同じテーマの記事と比べる（2026-12-18 時点、上位の企業コラムは約3万字・FAQ 8問。自社は4千〜1.7万字）。自社の記事が大きく短いときは、新しい記事より先にリライトで網羅する
- content-plan の記事候補を **30本以上先まで** 補充し、冒頭の「次に書く順番」の表を付け直す（公開済みに ✅、重なる候補は「書かない」と理由を書く）
- この手順書の改善点を反映する

## 6. 質を守るための決まり（スピードより優先）

- **顧客の実績ができるまで、実績や経験があるように読める言い方は使わない**（2026-12-06 PM 決定・compliance 指摘）: 「私たちの見立て」「私たちの経験では」「多くの広告主は」「私たちのおすすめ」「〜がおすすめです」は書かない。数字は「仮の数字」と明記し（例: 取引先が少なければ月20時間ほど）、助言は「〜する方法があります」「〜と比べやすくなります」の形にする。ASP の料金などの出典が1社なら「ASP運営会社1社のコラムによる目安」と書き、「相場」ではなく「目安」にする。出典は `marketing/seo-data/shutten-memo.md` に記事ごとに残す（原稿に HTML コメントを書くと、公開ページの本文に文字のまま出る。2026-12-29 に8本で確認して移した）
- Google は、検索順位を操作する目的で価値の低いページを大量に作ることをスパムとしている。**本数は目的ではない。** 毎記事に「自社だけが出せる数字・知見・判断の基準」を最低1つ入れる。入れられないなら書かない
- 似た記事を増やさない。既存の記事と狙う言葉が重なるなら、新しく書かずに既存の記事を直す
- 顧客名・媒体名・元資料の新しい数字は使わない（使うなら PM に回す）。法律の解釈に迷うものも PM に回す
- 点検（build・リンク・check.py・compliance-reviewer）を1つでも通らない記事は公開しない
- **日付だけの更新はしない。** 直すときは中身を直し、記事の末尾に「更新履歴: YYYY-MM-DD 〇〇を追記」の1行を残す（Google の helpful content の警告サイン。`aio-research/2026-11-28-ai-selection.md` 6章10）
- **自社を1位にする比較・ランキング記事は作らない。** 選び方の記事は判断の基準と「どんな会社に何が向くか」で書き、自社は「向いている会社・向いていない会社」として最後に短く置く（同6章7）
- 他社名を挙げたランキング・おすすめ○選は作らない
- 公開した記事が検索・AI に悪い影響を出している兆し（インデックスから外れる、表示回数の急な減少）があれば、新しい記事を止めて日報と PM に報告する

## 6.5 AI に選ばれるための優先順位（2026-11-28 の調査より。根拠は `aio-research/2026-11-28-ai-selection.md`）
1. Google の AI による概要は通常の検索順位の延長（引用の約76%が上位10位から）。**まず普通の SEO で上位を取る**
2. ChatGPT などは質問を言い換えた複数の検索で選ぶ。**1つの記事で、言い換えた質問（FAQ）にも答える**
3. サービスの推薦と最も相関が強いのは **外部での言及**（YouTube・note・PR TIMES・比較サイト）。被リンクより強い → `digital-pr` の計画を毎週進める（実行はオーナー承認）
   - オーナーの判断（2026-11-28）: 比較サイト・企業データベースへの掲載申請と工数アンケートは **進めてよい**（候補・下書きまでは SEO・AIO の判断。申し込み・配布の前に PM 経由でオーナー確認）。PR TIMES のリリースと著者の実名化は **見送り**（記事の著者はアフィまかせ／合同会社IXS のまま）
   - 公式 note は note 担当のセッション（Note memo）が運用する。note に載せたい AIO 向けの切り口（コラムの要点版、実務の失敗談など、自社サイトにない角度）は、`docs/workstreams.md` の受け渡しに「SEO・AIO → Note memo」で書く。週次の見直しで毎週1〜2本の案を出す
4. **独自データ**（出典・人数・時期つき）を増やす → 毎週 `seo-data-researcher`
5. llms.txt・構造化データの追加は効果が確認されていない。優先度は低い（今あるものは残す）

## 7. 記録と報告
- **経営ダッシュボードの「SEO・コラム」タブ**（1日の最後のタスクが1回だけ書く。URL はメモリ `exec-dashboard`）:
  - 今の数字: collection `data/ops/channel_metrics`、doc_id `seo-<名前>`、`{channel:"seo", label, value(数値), unit, sort, note?, target?, targetBy?, lowerIsBetter?, updatedAt}`。既存の行は get して if_version で update
  - 推移: collection `data/ops/channel_history`、doc_id `<metric>-<YYYY-MM-DD>`、`{channel:"seo", metric, date, value}`。1日1行（既にあれば get → if_version）
  - 書く数字（値が取れたものだけ。推測の値は書かない）: `seo-columns` 公開コラム（目標86本・2026-12-31）、`seo-backlog` 記事の候補、`seo-impressions` 検索の表示回数（直近28日）、`seo-clicks` クリック（直近28日）、`seo-position` 平均順位（lowerIsBetter: true）、`seo-aio-mentions` AI の回答でアフィまかせが出た回数（その週に確認した質問のうち）、`seo-leads` コラム経由の相談数（GA4 から取れるようになったら）

- 日報: `affiliate/marketing/seo-reports/daily/<YYYY-MM-DD>.md`（その日の全タスクが追記する）
- 作業の区切りで、経営ダッシュボードの `data/ops/projects/aff-seo`（get → if_version で update: phase / next / progress / updatedAt）と `data/ops/events`（`e-<YYYYMMDDHHmm>-seo`）、公開したら `data/ops/kpis/columns` の value を更新する。ダッシュボードの URL はメモリ `exec-dashboard` にある（リポジトリには書かない）
- 1日の最後のタスクは、`workstreams.md` の SEO・AIO 欄の「状態」を更新する
- 記録は `git add <パス>` だけ。`git add -A` は使わない
