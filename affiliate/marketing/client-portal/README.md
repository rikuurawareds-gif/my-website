# お客さま向け管理画面・報告書の見本（client-portal）

「アフィまかせ」を契約すると、お客さま（広告主）に何が届くかを見せる見本。**データ・会社名・メディア名・ASP 名はすべて架空**（`sample-data.js` が決まった種から作る）。実在の会社のデータは使っていない。

| ファイル | 中身 |
|---|---|
| `demo.html` | 受注前のデモ管理画面。入口で業種を選び、「案内つきで見る」で6つの場面（今月の状況・決めていただくこと・窓口代行・成果承認・表記チェック・媒体の提案）を順に案内する。最後にサイトの工数診断・ご相談へ。ホームは「決めていただくこと」を一番上に置き、ほかの画面は `portal.js` の描画を使う（社内向けの言葉は外す） |
| `portal.html` | 管理画面の見本（今月の状況・確認のお願い・成果と費用・媒体の提案・成果承認・表記チェック・窓口代行・指標の設定）。上の「業種の切り替え」で人材／定期通販／不動産の資料請求を切り替えると、指標の木・段・判定の基準が入れ替わる |
| `media-survey.html` | 媒体調査の報告書の見本（未提携の上位メディア、止まっている提携、ASP に話す材料、ご相談） |
| `monthly-report.html` | 月次レポートの見本（HTML 版。A4 縦8ページで印刷できる） |
| `report/monthly-report-sample.pptx` | 月次レポートの見本（PowerPoint 版。HTML 版と同じ中身） |
| `report/report-model.js` | 月次レポートの「共通の型」。HTML 版と PowerPoint 版はこの型だけを読む |
| `report/build_report_pptx.py` | 共通の型の JSON から PowerPoint を作る |
| `sample-data.js` | 架空データと、業種ごとの設定（指標の木・質の指標・判定の基準） |
| `assets/` | 共通の見た目（`portal.css`）と部品（`ui.js`）、各画面の描画（`portal.js`・`survey.js`） |
| `specs/`・`plans/` | 設計書と実装計画 |

## 区分の札
各パネルに「標準」「オプション：○○」「データをいただける場合（構想）」の札を付けている。構想（お客さまの顧客管理のデータを受け取れたときの姿）は、点線の枠と薄い色で区別する。料金・件数の表示は `docs/pricing.md` に合わせる。媒体調査とレポートの回数は PM に相談中のため、数字を出さず「ご契約のプランによります」と書いている。

## 作り直し・テスト（このフォルダで）
```
node --test tests/
node report/report-model.js > report/sample-report.json
python report/build_report_pptx.py report/sample-report.json report/monthly-report-sample.pptx
python -m unittest discover -s tests -p "test_*.py"
```
（Python は `%LOCALAPPDATA%\Programs\Python\Python312\python.exe`、PowerPoint 版は `python -m pip install --user python-pptx` が必要）

## 注意
- 表記チェックは一次チェックで、法的な判断ではない（画面・報告書のすべてに添えている）
- 推計・見込みを含み、成果を保証するものではない
- お客さまに見せる前に、PM 経由で compliance-reviewer を通す
- 本物の画面の仕組み（ログイン、データの取り込み、お客さまごとの設定）を作る段階になったら、先に PM に非公開リポジトリへの移行を相談する
