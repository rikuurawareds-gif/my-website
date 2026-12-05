// 月次レポートの「共通の型」。データから、ページごとの見出し・結論・部品（blocks）を作る。
// HTML 版（monthly-report.html）と PowerPoint 版（build_report_pptx.py）は、どちらもこの型だけを読む。
// 型: { title, client, month, notes:[string], pages:[{ id, heading, conclusion, badge, blocks:[...] }] }
// blocks: kpis {items:[{label,value,delta,mark}]} / table {cols,rows} / bars {series:[{label,value}],unit} /
//         bullets {items} / ask {items} / factors {target,actual,items:[{label,value}]}。各 block に任意で badge。
// Node で実行すると、人材の見本の JSON を標準出力に書く: node report/report-model.js > report/sample-report.json
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../sample-data.js'));
  else root.ReportModel = factory(root.SampleData);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const { fmtNum, fmtYen, fmtRate, rate, cpa, shortLabel } = D;
  const pctDiff = (a, b) => (b > 0 ? (a - b) / b : null);
  const sign = x => (x == null ? '—' : (x >= 0 ? '+' : '') + (Math.round(x * 1000) / 10).toFixed(1) + '%');
  const mark = (x, goodUp = true) => { if (x == null) return '○'; const v = goodUp ? x : -x; return v >= 0.03 ? '◎' : v <= -0.03 ? '▲' : '○'; };

  function buildReport(ds) {
    const p = ds.preset, st = p.stages, m = ds.monthly, cur = m[m.length - 1], prev = m[m.length - 2];
    const q = p.rule.qual, apr = 'shonin';
    const qrate = x => rate(x.stageCounts[q.num], x.stageCounts[q.den]);
    // 顧客管理のデータの段は、直近の月がまだ途中。質の比較は、データがほぼそろった3か月前と4か月前の月で行う
    const qa = m[m.length - 3], qb = m[m.length - 4], qLabel = qa.month.slice(5).replace(/^0/, '') + '月分';
    const curCpa = cpa(cur.cost, cur.stageCounts[apr]), prevCpa = cpa(prev.cost, prev.stageCounts[apr]);
    const dA = pctDiff(cur.stageCounts[apr], prev.stageCounts[apr]);
    const stops = ds.media.filter(x => x.verdict === '停止'), strong = ds.media.filter(x => x.verdict === '強化');
    const mad = ds.madoguchi, b = ds.budget;
    const pendAll = ds.asps.reduce((t, a) => t + a.pending, 0);
    const diffAsp = ds.asps.find(a => a.invoiceDiff);

    // 目標（承認の件数）と、ずれの要因。合計が必ず差に一致するよう、最後の要素で端数を合わせる
    const actual = cur.stageCounts[apr], target = Math.round(actual * 1.06 / 10) * 10, gap = actual - target;
    const shares = [['季節の要因（年末に向けて応募が減る時期）', 0.45], ['メディア個別（停止の候補2件の減少）', 0.55], ['競争の強さ（競合の単価の上昇）', 0.3], ['質の施策（重複の多いメディアの絞り込み）', 0.15]];
    const items = shares.map(([label, s]) => ({ label, value: Math.round(gap * s) }));
    const added = Math.max(3, Math.round(-gap * 0.35));
    items.push({ label: '新規メディアの追加（3件の掲載開始）', value: added });
    items[0].value += gap - items.reduce((t, x) => t + x.value, 0);

    const cols6 = ['月', ...st.map(s => s.short), '費用', `${shortLabel(p, apr)}1件あたり`];
    const rows6 = m.map(x => [x.month.replace('2026-', '') + '月', ...st.map(s => fmtNum(x.stageCounts[s.key])), fmtYen(x.cost), fmtYen(cpa(x.cost, x.stageCounts[apr]))]);

    const pages = [
      { id: 'cover', heading: `${p.clientName} 御中 11月の運用報告`, badge: 'report',
        conclusion: `${shortLabel(p, apr)}は前月比 ${sign(dA)}。目標には ${Math.abs(gap)}件届かず、主な要因は季節と停止の候補でした。`,
        blocks: [{ type: 'bullets', items: [
          `${shortLabel(p, apr)} ${fmtNum(actual)}件（目標 ${fmtNum(target)}件、前月 ${fmtNum(prev.stageCounts[apr])}件）、${shortLabel(p, apr)}1件あたりの費用 ${fmtYen(curCpa)}`,
          `強化の対象 ${strong.length}件で単価の交渉を進め、停止の候補 ${stops.length}件は御社の判断をお願いしています`,
          `窓口代行の対応 ${mad.count}件。成果承認の要確認 ${pendAll}件と、請求書の差額 1件をご確認ください`,
        ] }] },
      { id: 'diff', heading: '前月との差', badge: 'report',
        conclusion: `${shortLabel(p, apr)}は前月より${dA >= 0 ? '増え' : '減り'}、${q.label}（${qLabel}）は${qrate(qa) >= qrate(qb) ? '上がって' : '下がって'}います。`,
        blocks: [{ type: 'kpis', items: [
          { label: shortLabel(p, 'hassei'), value: fmtNum(cur.stageCounts.hassei) + '件', delta: sign(pctDiff(cur.stageCounts.hassei, prev.stageCounts.hassei)), mark: mark(pctDiff(cur.stageCounts.hassei, prev.stageCounts.hassei)) },
          { label: shortLabel(p, apr), value: fmtNum(actual) + '件', delta: sign(dA), mark: mark(dA) },
          { label: `${shortLabel(p, apr)}率`, value: fmtRate(rate(actual, cur.stageCounts.hassei)), delta: sign(pctDiff(rate(actual, cur.stageCounts.hassei), rate(prev.stageCounts[apr], prev.stageCounts.hassei))), mark: mark(pctDiff(rate(actual, cur.stageCounts.hassei), rate(prev.stageCounts[apr], prev.stageCounts.hassei))) },
          { label: `${shortLabel(p, apr)}1件あたり`, value: fmtYen(curCpa), delta: sign(pctDiff(curCpa, prevCpa)), mark: mark(pctDiff(curCpa, prevCpa), false) },
          { label: `${q.label}（構想・${qLabel}）`, value: fmtRate(qrate(qa)), delta: sign(pctDiff(qrate(qa), qrate(qb))), mark: mark(pctDiff(qrate(qa), qrate(qb))) },
        ] }, { type: 'bullets', items: ['◎ 3%以上の改善、○ ±3%以内、▲ 3%以上の悪化（1件あたりの費用は下がると改善）', `${q.label}は、データがほぼそろった${qLabel}を前の月と比べています`] }] },
      { id: 'results', heading: '実績と達成状況（6か月）', badge: 'report',
        conclusion: `${shortLabel(p, apr)}は秋から横ばい。成果報酬のため${shortLabel(p, apr)}1件あたりの費用は一定で、差は後ろの段に出ます。`,
        blocks: [
          { type: 'bars', series: m.map(x => ({ label: x.month.slice(5) + '月', value: x.stageCounts[apr] })), unit: '件', title: `${shortLabel(p, apr)}の推移` },
          { type: 'table', cols: cols6, rows: rows6 },
          { type: 'bullets', badge: 'vision', items: [`${st.filter(s => s.source === 'crm').map(s => s.short).join('・')}は、御社の顧客管理のデータをいただける場合の数字です（${p.unit}した月で追うため、直近の月はこれから増えます）`, '計画との比較は、御社の計画の数字をいただける場合に、この表の右に並べます'] },
        ] },
      { id: 'factors', heading: '目標とのずれの要因', badge: 'report',
        conclusion: `目標比 ${gap}件（${sign(gap / target)}）。季節とメディア個別で大半を説明でき、新規の追加で一部を取り戻しました。`,
        blocks: [{ type: 'factors', target, actual, items }, { type: 'bullets', items: ['要因ごとの件数は、メディア別・日別の動きから当社が見積もった推計です（実績ではありません）'] }] },
      { id: 'media', heading: 'メディア別の実績と媒体の提案', badge: 'report',
        conclusion: `強化 ${strong.length}件・停止の候補 ${stops.length}件。停止の候補は費用に見合う成果がなく、御社の判断をお願いします。`,
        blocks: [{ type: 'table', cols: ['判定', 'メディア', 'ASP', `${shortLabel(p, apr)}（3か月）`, q.label, '理由'],
          rows: [...strong.slice(0, 3), ...ds.media.filter(x => x.verdict === '改善').slice(0, 2), ...ds.media.filter(x => x.verdict === '育成').slice(0, 2), ...stops].map(x => [x.verdict, x.name, x.asp, fmtNum(x.stageCounts[apr]), fmtRate(rate(x.stageCounts[q.num], x.stageCounts[q.den])), x.reason]) },
          { type: 'bullets', items: [`判定: 量＝${shortLabel(p, p.rule.qty)}の件数、質＝${q.label}（${p.rule.period}）。強い対応は必ず御社の判断です`] }] },
      { id: 'ops', heading: '運用の記録（窓口代行・成果承認・表記チェック）', badge: 'std',
        conclusion: `対応 ${mad.count}件（料金に含む100件の内）。承認の反映は${ds.asps.filter(a => a.reflected === '反映済み').length}社が完了しています。`,
        blocks: [
          { type: 'kpis', items: [
            { label: '窓口代行の対応', value: `${mad.count}件`, delta: `残り ${Math.max(0, 100 - mad.count)}件`, mark: '○' },
            { label: '予算の消化', value: `${Math.round(b.spent / b.monthly * 100)}%`, delta: `見込み ${Math.round(b.forecast / b.monthly * 100)}%`, mark: b.forecast > b.monthly ? '▲' : '○' },
            { label: '請求書との照合', value: `${ds.asps.filter(a => a.invoice === '一致').length}/${ds.asps.length}社 一致`, delta: diffAsp ? `${diffAsp.name} 差額 ${fmtYen(diffAsp.invoiceDiff)}` : '—', mark: diffAsp ? '▲' : '○' },
            { label: '表記の修正', value: `${ds.hyoki.filter(h => h.status === 'fixed').length}件 直った`, delta: `依頼中 ${ds.hyoki.filter(h => h.status !== 'fixed').length}件`, mark: '○' },
          ] },
          { type: 'bullets', items: ['表記チェックは一次チェックで、法的な判断ではありません', `用件の内訳: ${Object.entries(mad.byKind).map(([k, v]) => `${k} ${v}`).join('、')}`.slice(0, 90)] },
        ] },
      { id: 'ask', heading: '次の動きとご相談', badge: 'report',
        conclusion: '来月は強化の対象の単価交渉と、新規3件の掲載の立ち上がりを見ます。3点のご判断をお願いします。',
        blocks: [
          { type: 'bullets', items: ['12月: 強化の対象に特集の掲載を相談、年末のキャンペーンの周知（12/16）', '1月: 新規に掲載が始まったメディアの初動を、質の指標とあわせて報告'] },
          { type: 'ask', items: [
            `${strong[0].name} の単価を、特集の期間だけ合意書の範囲（+10%）で上げる方針で問題ないでしょうか？`,
            `${stops[0].name} の掲載を縮小し、1か月後に再確認する方針で問題ないでしょうか？`,
            `${diffAsp ? diffAsp.name : 'ASP'} の請求書の差額について、御社から ASP に確認していただく方針で問題ないでしょうか？`,
          ] },
        ] },
      { id: 'appendix', heading: '指標の定義と数字の出し方', badge: 'report',
        conclusion: '数字は ASP の成果データと、いただいた顧客管理のデータを、11月30日締めでそろえています。',
        blocks: [{ type: 'bullets', items: [
          `発生＝ASP で成果が発生した件数。${shortLabel(p, apr)}＝御社の承認基準で承認した件数`,
          `${q.label}＝${shortLabel(p, q.num)} ÷ ${shortLabel(p, q.den)}。顧客管理のデータの段は${p.unit}した月で追います`,
          '1件あたりの費用＝費用 ÷ その段の件数。費用は承認額（税別）',
          '件数が少ないメディアの率は参考値です。過去の月も毎回最新のデータで更新します',
        ] }] },
    ];
    return {
      title: `${p.clientName} 御中 11月の運用報告`, client: p.clientName, month: ds.month, preset: p.id,
      notes: [
        '※見本です。会社名・メディア名・数値はすべて架空です。',
        '表記チェックは一次チェックで、法的な判断ではありません。',
        '推計・見込みを含みます。成果を保証するものではありません。',
      ],
      pages,
    };
  }
  return { buildReport };
});

if (typeof module === 'object' && require.main === module) {
  const D = require('../sample-data.js');
  process.stdout.write(JSON.stringify(module.exports.buildReport(D.build('jinzai')), null, 2) + '\n');
}
