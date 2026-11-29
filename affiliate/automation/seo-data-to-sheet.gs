/**
 * Search Console と GA4 の数字を、毎日シートに書き出す Apps Script（SEO・AIO 担当が読む用）。
 *
 * 置き場所: 単独の Apps Script プロジェクト「計測データ取込（GSC・GA4）」。書き込み先はシート「計測データ_アフィまかせ」（SHEET_ID）。
 * 設定（1回だけ）:
 *  1. このファイルと appsscript.json（seo-data-to-sheet.appsscript.json の中身）を貼る
 *  2. GA4_PROPERTY_ID を GA4 の「プロパティID」（数字）にする
 *  3. 関数 setup を実行 → 権限の許可（オーナー）
 *  以後、毎日 7時台に次を追記する（同じ日付は二重に入れない）:
 *   - GSC_ページ: 3日前のページ別 クリック・表示回数・CTR・平均順位（Search Console は2〜3日遅れで確定）
 *   - GSC_クエリ: 3日前のページ×検索語 （上位 1,000 行）
 *   - GA4_ページ: 前日のページ別 セッション・PV・フォーム開始・相談・診断完了（社内アクセスは除く）
 * 個人を特定する情報は扱わない（集計値だけ）。
 */
const GSC_SITE = 'sc-domain:ixs-llc.com';
const GSC_HOST = 'afimakase.ixs-llc.com';
const GA4_PROPERTY_ID = '566163089';
const GSC_LAG_DAYS = 3;
const SHEET_ID = '1rwrEPs6HAc-i8PQngdHdWGNsbuUuLGBMEp_cG8t6Icg'; // 計測データ_アフィまかせ

const TABS = {
  gscPage: ['GSC_ページ', ['日付', 'ページ', 'クリック', '表示回数', 'CTR(%)', '平均順位']],
  gscQuery: ['GSC_クエリ', ['日付', 'ページ', '検索語', 'クリック', '表示回数', 'CTR(%)', '平均順位']],
  ga4Page: ['GA4_ページ', ['日付', 'page_id', 'セッション', 'page_view', 'form_start', 'generate_lead', 'diagnosis_complete']],
};

function setup() {
  Object.keys(TABS).forEach(k => tab_(k));
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'daily')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('daily').timeBased().everyDays(1).atHour(7).create();
  backfill(28);
}

/** 過去 n 日分をまとめて入れる（初回用。入っている日は飛ばす） */
function backfill(n) {
  try { for (let i = n + GSC_LAG_DAYS; i >= GSC_LAG_DAYS; i--) importGsc_(daysAgo_(i)); } catch (e) { console.error(e); }
  for (let i = n; i >= 1; i--) importGa4_(daysAgo_(i));
}

function daily() {
  try { importGsc_(daysAgo_(GSC_LAG_DAYS)); } catch (e) { console.error(e); }
  importGa4_(daysAgo_(1));
}

function importGsc_(date) {
  if (has_('gscPage', date)) return;
  const filter = [{ filters: [{ dimension: 'page', operator: 'contains', expression: GSC_HOST }] }];
  const pages = gscQuery_({ startDate: date, endDate: date, dimensions: ['page'],
    dimensionFilterGroups: filter, rowLimit: 1000 });
  const queries = gscQuery_({ startDate: date, endDate: date, dimensions: ['page', 'query'],
    dimensionFilterGroups: filter, rowLimit: 1000 });
  const r = x => Math.round(x * 10) / 10;
  // 表示ゼロの日も「取り込み済み」と分かるように1行入れる
  append_('gscPage', pages.length
    ? pages.map(p => [date, p.keys[0], p.clicks, p.impressions, r(p.ctr * 100), r(p.position)])
    : [[date, '(データなし)', 0, 0, '', '']]);
  if (queries.length) {
    append_('gscQuery', queries.map(q => [date, q.keys[0], q.keys[1], q.clicks, q.impressions, r(q.ctr * 100), r(q.position)]));
  }
}

function gscQuery_(body) {
  const url = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(GSC_SITE) + '/searchAnalytics/query';
  const res = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) throw new Error('Search Console ' + res.getResponseCode() + ': ' + res.getContentText());
  return JSON.parse(res.getContentText()).rows || [];
}

function importGa4_(date) {
  if (GA4_PROPERTY_ID === '000000000' || has_('ga4Page', date)) return;
  const events = ['page_view', 'form_start', 'generate_lead', 'diagnosis_complete'];
  const prop = 'properties/' + GA4_PROPERTY_ID;
  const range = [{ startDate: date, endDate: date }];
  const notInternal = { notExpression: { filter: { fieldName: 'customEvent:traffic_type', stringFilter: { value: 'internal' } } } };
  const ev = AnalyticsData.Properties.runReport({
    dateRanges: range,
    dimensions: [{ name: 'customEvent:page_id' }, { name: 'eventName' }],
    metrics: [{ name: 'eventCount' }],
    dimensionFilter: { andGroup: { expressions: [
      { filter: { fieldName: 'eventName', inListFilter: { values: events } } }, notInternal] } },
    limit: 10000,
  }, prop);
  const ss = AnalyticsData.Properties.runReport({
    dateRanges: range, dimensions: [{ name: 'customEvent:page_id' }],
    metrics: [{ name: 'sessions' }], dimensionFilter: notInternal, limit: 10000,
  }, prop);
  const pages = {};
  const get = id => (pages[id] = pages[id] || { sessions: 0, page_view: 0, form_start: 0, generate_lead: 0, diagnosis_complete: 0 });
  (ev.rows || []).forEach(r => { get(r.dimensionValues[0].value)[r.dimensionValues[1].value] = Number(r.metricValues[0].value); });
  (ss.rows || []).forEach(r => { get(r.dimensionValues[0].value).sessions = Number(r.metricValues[0].value); });
  const rows = Object.keys(pages).filter(id => id && id !== '(not set)').map(id => {
    const p = pages[id];
    return [date, id, p.sessions, p.page_view, p.form_start, p.generate_lead, p.diagnosis_complete];
  });
  append_('ga4Page', rows.length ? rows : [[date, '(データなし)', 0, 0, 0, 0, 0]]);
}

// ---- シートの小道具 ----
function tab_(key) {
  const [name, header] = TABS[key];
  const book = SpreadsheetApp.openById(SHEET_ID);
  let sh = book.getSheetByName(name);
  if (!sh) {
    sh = book.insertSheet(name);
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function has_(key, date) {
  const sh = tab_(key);
  if (sh.getLastRow() < 2) return false;
  return sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().some(r => r[0] === date);
}
function append_(key, rows) {
  const sh = tab_(key);
  const start = sh.getLastRow() + 1;
  sh.getRange(start, 1, rows.length, 1).setNumberFormat('@'); // 日付は文字のまま（重複チェック用）
  sh.getRange(start, 1, rows.length, rows[0].length).setValues(rows);
}
function daysAgo_(n) {
  const d = new Date(Date.now() - n * 86400000);
  return Utilities.formatDate(d, 'Asia/Tokyo', 'yyyy-MM-dd');
}
