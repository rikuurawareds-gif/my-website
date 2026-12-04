// お客さま向け管理画面・報告書の見本で使う「架空のデータ」と「業種ごとの指標の設定」。
// 会社名・メディア名・ASP 名・数値はすべて架空。実在のデータは使っていない。
// ブラウザでは window.SampleData、Node では require で使う。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SampleData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- 業種ごとの設定（指標の木・質の指標・判定の基準） ----------
  // stages: 歩留まりの段。source は asp（ASP の成果データ）か crm（お客さまの顧客管理のデータ）
  // badge: 区分の札（std=標準 / shonin=成果承認 / report=月次レポート / vision=データをいただける場合（構想））
  const PRESETS = {
    jinzai: {
      id: 'jinzai', label: '人材（転職）', clientName: 'サンプル人材株式会社',
      unit: '登録', unitPrice: 2500, budget: 1000000, valueLabel: '売上', valuePer: 600000,
      stages: [
        { key: 'hassei', label: '発生（登録）', short: '発生', source: 'asp', badge: 'std', base: 1 },
        { key: 'shonin', label: '承認', short: '承認', source: 'asp', badge: 'shonin', base: 0.86 },
        { key: 'mensetsu', label: '面接', short: '面接', source: 'crm', badge: 'vision', base: 0.42 },
        { key: 'seiyaku', label: '成約', short: '成約', source: 'crm', badge: 'vision', base: 0.22 },
      ],
      tree: { key: 'seiyaku', label: '成約', formula: '面接 × 成約率', children: [
        { key: 'mensetsu', label: '面接', formula: '承認 × 面接率', children: [
          { key: 'shonin', label: '承認', formula: '発生 × 承認率', children: [
            { key: 'hassei', label: '発生（登録）', children: [] },
            { key: 'shoninRate', label: '承認率', children: [] } ] },
          { key: 'mensetsuRate', label: '面接率', children: [
            { key: 'q_seishain', label: '正社員希望の比率', children: [] },
            { key: 'q_jiki', label: '希望時期3か月以内の比率', children: [] },
            { key: 'q_age', label: '年代の比率', children: [] } ] } ] },
        { key: 'seiyakuRate', label: '成約率', children: [
          { key: 'q_keiken', label: '経験者の比率', children: [] } ] } ] },
      quality: [ { key: 'q_seishain', label: '正社員希望の比率', base: 0.62 }, { key: 'q_jiki', label: '希望時期3か月以内の比率', base: 0.48 } ],
      rule: { qty: 'shonin', qual: { num: 'mensetsu', den: 'shonin', label: '面接率' }, costStage: 'seiyaku', final: 'seiyaku', period: '直近3か月' },
      themes: ['転職ブログ', '比較サイト', '転職ノート', 'キャリア比較', '求人まとめ', '働き方メディア', '転職ランキング', '職務経歴ガイド', '第二新卒ナビ', '口コミ比較'],
      words: { result: '面接', ask: '面接の結果' },
    },
    tsuhan: {
      id: 'tsuhan', label: '定期通販', clientName: 'サンプル通販株式会社',
      unit: '購入', unitPrice: 4000, budget: 1600000, valueLabel: 'LTV', valuePer: 18000,
      stages: [
        { key: 'hassei', label: '発生（初回購入）', short: '発生', source: 'asp', badge: 'std', base: 1 },
        { key: 'shonin', label: '承認', short: '承認', source: 'asp', badge: 'shonin', base: 0.9 },
        { key: 'keizoku2', label: '2回目の継続', short: '2回目継続', source: 'crm', badge: 'vision', base: 0.68 },
        { key: 'keizoku6', label: '6か月継続', short: '6か月継続', source: 'crm', badge: 'vision', base: 0.45 },
      ],
      tree: { key: 'keizoku6', label: '6か月継続', formula: '2回目の継続 × 長期継続率', children: [
        { key: 'keizoku2', label: '2回目の継続', formula: '承認 × 2回目継続率', children: [
          { key: 'shonin', label: '承認', formula: '発生 × 承認率', children: [
            { key: 'hassei', label: '発生（初回購入）', children: [] },
            { key: 'shoninRate', label: '承認率', children: [] } ] },
          { key: 'keizoku2Rate', label: '2回目継続率', children: [
            { key: 'q_teiki', label: '定期コースへの引き上げ率', children: [] },
            { key: 'q_kaiyaku', label: '初回後すぐの解約率', children: [] } ] } ] },
        { key: 'keizoku6Rate', label: '長期継続率', children: [
          { key: 'q_doukon', label: '同梱物の開封率（参考）', children: [] } ] } ] },
      quality: [ { key: 'q_teiki', label: '定期コースへの引き上げ率', base: 0.55 }, { key: 'q_kaiyaku', label: '初回後すぐの解約率', base: 0.18 } ],
      rule: { qty: 'shonin', qual: { num: 'keizoku2', den: 'shonin', label: '2回目継続率' }, costStage: 'keizoku2', final: 'keizoku6', period: '直近3か月' },
      themes: ['美容ブログ', 'コスメ比較', '健康ノート', 'サプリ比較', '暮らしメディア', '口コミまとめ', 'ランキングサイト', 'ママの毎日', 'エイジングケア帳', 'SNS広告面'],
      words: { result: '2回目の継続', ask: '継続の状況' },
    },
    fudosan: {
      id: 'fudosan', label: '不動産の資料請求', clientName: 'サンプル不動産株式会社',
      unit: '資料請求', unitPrice: 3000, budget: 1200000, valueLabel: '契約額', valuePer: 1200000,
      stages: [
        { key: 'hassei', label: '発生（資料請求）', short: '発生', source: 'asp', badge: 'std', base: 1 },
        { key: 'shonin', label: '承認', short: '承認', source: 'asp', badge: 'shonin', base: 0.84 },
        { key: 'yoyaku', label: '面談予約', short: '面談予約', source: 'crm', badge: 'vision', base: 0.3 },
        { key: 'mendan', label: '面談', short: '面談', source: 'crm', badge: 'vision', base: 0.75 },
        { key: 'keiyaku', label: '契約', short: '契約', source: 'crm', badge: 'vision', base: 0.12 },
      ],
      tree: { key: 'keiyaku', label: '契約', formula: '面談 × 契約率', children: [
        { key: 'mendan', label: '面談', formula: '面談予約 × 来場率', children: [
          { key: 'yoyaku', label: '面談予約', formula: '承認 × 予約率', children: [
            { key: 'shonin', label: '承認', formula: '発生 × 承認率', children: [
              { key: 'hassei', label: '発生（資料請求）', children: [] },
              { key: 'shoninRate', label: '承認率', children: [] } ] },
            { key: 'yoyakuRate', label: '予約率', children: [
              { key: 'q_area', label: '対象エリア内の比率', children: [] },
              { key: 'q_yosan', label: '予算帯が合う比率', children: [] } ] } ] },
          { key: 'raijoRate', label: '来場率', children: [] } ] },
        { key: 'keiyakuRate', label: '契約率', children: [] } ] },
      quality: [ { key: 'q_area', label: '対象エリア内の比率', base: 0.7 }, { key: 'q_yosan', label: '予算帯が合う比率', base: 0.5 } ],
      rule: { qty: 'shonin', qual: { num: 'mendan', den: 'shonin', label: '面談率' }, costStage: 'mendan', final: 'keiyaku', period: '直近3か月' },
      themes: ['住まいブログ', '注文住宅比較', '家づくりノート', 'マンション比較', '暮らしの間取り', '住宅ローン帳', '不動産ランキング', '新築まとめ', 'リノベ図鑑', 'SNS広告面'],
      words: { result: '面談', ask: '面談の状況' },
    },
  };

  // ---------- 計算と表示 ----------
  const rate = (n, d) => (d > 0 ? n / d : null);
  const cpa = (cost, n) => (n > 0 ? Math.round(cost / n) : null);
  const fmtNum = x => (x == null || !isFinite(x) ? '—' : Math.round(x).toLocaleString('ja-JP'));
  const fmtYen = x => (x == null || !isFinite(x) ? '—' : Math.round(x).toLocaleString('ja-JP') + '円');
  const fmtRate = x => (x == null || !isFinite(x) ? '—' : (Math.round(x * 1000) / 10).toFixed(1) + '%');
  // 窓口代行: 月100件まで基本料金、101件目から1件500円（税別）（docs/pricing.md）
  const INCLUDED = 100, EXTRA_YEN = 500;
  const overage = count => { const extraCount = Math.max(0, count - INCLUDED); return { extraCount, extraYen: extraCount * EXTRA_YEN }; };

  function mulberry32(a) {
    return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // 判定（オーナー確認 2026-12-04）。量＝rule.qty の件数がメディア平均以上か、質＝rule.qual の率が全体以上か
  function classify(m, avg, preset) {
    const r = preset.rule, c = m.stageCounts;
    if (m.hyokiIgnored) return '停止';
    // 費用があり、全体の率から見て2件以上出るはずの最後の成果が0件
    if (m.cost > 0 && c[r.final] === 0 && c[r.qty] * avg.finalRate >= 2) return '停止';
    const qty = c[r.qty] >= avg.qty;
    const q = rate(c[r.qual.num], c[r.qual.den]);
    const qual = q != null && q >= avg.qual;
    if (qty && qual) return '強化';
    if (!qty && qual) return '育成';
    return '改善'; // 量があって質が低い、または量も質も平均未満（成果はある）
  }

  function stageLabel(p, key) { return (p.stages.find(s => s.key === key) || {}).label || key; }
  function shortLabel(p, key) { return (p.stages.find(s => s.key === key) || {}).short || key; }

  function reasonFor(v, m, avg, p) {
    const r = p.rule, c = m.stageCounts, q = rate(c[r.qual.num], c[r.qual.den]);
    const qty = `${shortLabel(p, r.qty)} ${fmtNum(c[r.qty] / 3)}件/月（平均 ${fmtNum(avg.qty / 3)}件）`;
    const qual = `${r.qual.label} ${fmtRate(q)}（全体 ${fmtRate(avg.qual)}）`;
    if (v === '停止' && m.hyokiIgnored) return `表記の修正依頼に3回応じていない。${qual}`;
    if (v === '停止') return `${r.period}で費用 ${fmtYen(m.cost)} に対し、${shortLabel(p, r.final)}が0件`;
    if (v === '強化') return `${qual}で質が高く、${qty}と件数も多い`;
    if (v === '育成') return `${qual}で質は高いが、${qty}と件数が少ない`;
    return `${qty}。${qual}で質が平均を下回る`;
  }
  const NEXT = {
    '強化': '単価アップか特集の掲載を ASP 経由で相談（合意書の範囲内）',
    '改善': '訴求と対象の書き方の見直しを依頼し、素材を差し替え',
    '育成': '記事のネタと素材を提供し、掲載面を増やしてもらう',
    '停止': '停止・縮小を検討（御社の判断）。それまでは新しい素材を送らない',
  };

  function build(presetId, seed) {
    const p = PRESETS[presetId];
    if (!p) throw new Error('unknown preset: ' + presetId);
    const rnd = mulberry32((seed == null ? 1 : seed) * 9973 + presetId.length * 131);
    const between = (a, b) => a + (b - a) * rnd();
    const keys = p.stages.map(s => s.key);
    const ASPS = ['ASP-A', 'ASP-B', 'ASP-C', 'ASP-D', 'ASP-E', 'ASP-F'];
    const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    // メディア（直近3か月の合計）。最初の4つは判定の4区分が必ず出るよう形を決める
    const n = 30, media = [];
    const shapes = [ { vol: 3.2, q: 1.35 }, { vol: 3.0, q: 0.6 }, { vol: 0.5, q: 1.45 }, { vol: 2.6, q: 0, zero: true } ];
    for (let i = 0; i < n; i++) {
      const sh = shapes[i] || { vol: Math.exp(between(-1.4, 1.0)), q: between(0.55, 1.4) };
      const hassei = Math.max(2, Math.round(40 * sh.vol));
      const c = { hassei };
      for (let k = 1; k < keys.length; k++) {
        const base = p.stages[k].base, f = k === 1 ? between(0.92, 1.06) : sh.q * between(0.85, 1.15);
        let v = Math.round(c[keys[k - 1]] * Math.min(1, base * f));
        if (sh.zero && k >= 2) v = k === keys.length - 1 ? 0 : Math.round(c[keys[k - 1]] * 0.3);
        c[keys[k]] = Math.min(v, c[keys[k - 1]]);
      }
      const name = p.themes[i % p.themes.length] + LETTERS[Math.floor(i / p.themes.length) * 3 + (i % 3)];
      const quality = {};
      for (const q of p.quality) quality[q.key] = Math.min(0.95, Math.max(0.05, q.base * (q.key === 'q_kaiyaku' ? 2 - Math.min(1.6, sh.q) : Math.min(1.5, sh.q || 0.5)) * between(0.9, 1.1)));
      media.push({ id: 'm' + (i + 1), name, asp: ASPS[i % 6], type: name.includes('SNS') ? 'SNS 広告' : name.match(/比較|ランキング/) ? '比較・ランキング' : '記事', stageCounts: c, cost: c.shonin * p.unitPrice, quality, hyokiIgnored: i === 7 });
    }
    // 名前の重複を避ける
    const seen = {};
    for (const m of media) { while (seen[m.name]) m.name += '2'; seen[m.name] = 1; }

    const tot = k => media.reduce((t, m) => t + m.stageCounts[k], 0);
    const avg = { qty: tot(p.rule.qty) / n, qual: rate(tot(p.rule.qual.num), tot(p.rule.qual.den)), finalRate: rate(tot(p.rule.final), tot(p.rule.qty)) };
    for (const m of media) {
      m.verdict = classify(m, avg, p);
      m.reason = reasonFor(m.verdict, m, avg, p);
      m.next = NEXT[m.verdict];
      m.needsClient = m.verdict === '停止' || m.verdict === '強化';
      m.unitCost = cpa(m.cost, m.stageCounts[p.rule.costStage]);
    }
    media.sort((a, b) => b.stageCounts.hassei - a.stageCounts.hassei);

    // 今月（2026年11月分）の ASP ごとの成果承認
    const monthScale = 400 / (tot('hassei') / 3);
    const asps = ASPS.map((name, i) => {
      const hassei = Math.round(media.filter(m => m.asp === name).reduce((t, m) => t + m.stageCounts.hassei, 0) / 3 * monthScale);
      const dup = Math.round(hassei * between(0.03, 0.06)), test = Math.round(hassei * 0.01), cancel = Math.round(hassei * between(0.01, 0.03));
      const pending = Math.round(hassei * between(0.01, 0.03));
      const approved = hassei - dup - test - cancel - pending;
      const approvedAmount = approved * p.unitPrice;
      const diff = i === 2 ? 6600 : 0;
      return { id: 'a' + (i + 1), name, hassei, approved, rejected: { dup, test, cancel }, pending,
        reflected: i < 4 ? '反映済み' : '反映待ち（御社の確認後）', approvedAmount,
        billedAmount: i === 5 ? null : approvedAmount + diff, invoice: i === 5 ? '請求書待ち' : diff ? '差額あり（確認中）' : '一致', invoiceDiff: diff };
    });
    const spent = asps.reduce((t, a) => t + a.approvedAmount, 0);
    const budget = { monthly: p.budget, spent, forecast: Math.round(spent * 1.04) };

    // 6か月の推移（後の段は、直近の月ほどまだ途中）
    const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
    const total3 = {}; for (const k of keys) total3[k] = tot(k) / 3;
    const monthly = months.map((month, i) => {
      const f = [0.88, 0.93, 0.9, 0.97, 1.02, 1.0][i] * monthScale, c = {};
      keys.forEach((k, j) => {
        const lag = p.stages[j].source === 'crm' ? [1, 1, 1, 0.97, 0.85, 0.55][i] * (j === keys.length - 1 ? [1, 1, 1, 0.9, 0.7, 0.35][i] : 1) : 1;
        c[k] = Math.round(total3[k] * f * lag * between(0.97, 1.03));
        if (j > 0) c[k] = Math.min(c[k], c[keys[j - 1]]);
      });
      return { month, stageCounts: c, cost: c.shonin * p.unitPrice, value: c[p.rule.final] * p.valuePer };
    });

    // 確認のお願い（5件）。業種の言葉で書く
    const top = media.find(m => m.verdict === '強化'), stop = media.find(m => m.verdict === '停止' && !m.hyokiIgnored), ignored = media.find(m => m.hyokiIgnored);
    const up = Math.round(p.unitPrice * 1.2 / 100) * 100, mid = Math.round(p.unitPrice * 1.12 / 100) * 100;
    const inbox = [
      { id: 'q1', kind: '単価の相談', from: top.name + '（' + top.asp + '経由）', due: '今日', title: `来月の特集で上位に載せる条件として、単価を ${fmtYen(p.unitPrice)} → ${fmtYen(up)} にしてほしいと相談がありました`,
        facts: [`合意書で決めた範囲（±10%）を超えるため、確認させてください`, `${p.rule.period}: ${shortLabel(p, 'shonin')} ${fmtNum(top.stageCounts.shonin / 3)}件/月、${p.rule.qual.label} ${fmtRate(rate(top.stageCounts[p.rule.qual.num], top.stageCounts[p.rule.qual.den]))}`],
        proposal: `特集の期間（1か月）だけ ${fmtYen(mid)} で返答するのがよいと考えます`, options: [`OK（${fmtYen(mid)}・1か月）`, `${fmtYen(up)}でOK`, '見送り'] },
      { id: 'q2', kind: '成果の要確認', from: '成果承認（11月分）', due: '12/8', title: `データだけでは判定できない成果が ${asps.reduce((t, a) => t + a.pending, 0)}件あります`,
        facts: [`${p.words.ask}がまだデータにないもの。一覧をフォルダに置きました`, '記入いただいた分から ASP の管理画面に反映します'], proposal: '判断を一覧に記入してください', options: ['一覧を開く', '今回は全件承認でよい'] },
      { id: 'q3', kind: '表記', from: ignored.name, due: '12/10', title: '表記の修正依頼に3回応じていません（期限切れ）',
        facts: ['指摘: 根拠のない「No.1」の表示', '依頼: 10/20・11/5・11/20（ASP 指定の形式）'], proposal: '提携の停止を検討しますか。停止するかどうかは御社の判断です', options: ['停止の手続きを進める', 'もう1回だけ依頼する'] },
      { id: 'q4', kind: '停止の提案', from: stop.name + '（' + stop.asp + '経由）', due: '12/12', title: `${p.rule.period}で費用 ${fmtYen(stop.cost)} に対し、${shortLabel(p, p.rule.final)}が0件です`,
        facts: [stop.reason, '止めても、Cookie の有効期間中は成果が出ることがあります'], proposal: '掲載の縮小を ASP 経由で伝え、1か月後に再確認するのがよいと考えます', options: ['縮小でOK', '停止でOK', 'このまま続ける'] },
      { id: 'q5', kind: '件数の上限', from: '窓口代行', due: '12/15', title: '今月の対応が80件を超えました（86件）',
        facts: ['料金に含む100件を超えると、101件目から1件500円（税別）が加算されます', '御社で決めた上限は150件です'], proposal: '年末のキャンペーンの周知が続くため、上限は150件のままがよいと考えます', options: ['150件のまま', '100件で止める'] },
    ];

    const hyoki = [
      { media: media[0].name, article: '比較記事（トップ）', issue: '料金の表示が古い', requested: '11/25', due: '12/9', tries: 1, status: 'requested' },
      { media: media[3].name, article: 'おすすめ5選', issue: '根拠の書いていない「満足度98%」', requested: '11/18', due: '12/2', tries: 1, status: 'recheck' },
      { media: media[5].name, article: '体験談の記事', issue: '広告である旨の表示がない', requested: '11/20', due: '12/4', tries: 2, status: 'recheck' },
      { media: ignored.name, article: 'ランキング記事', issue: '根拠のない「No.1」の表示', requested: '10/20', due: '12/1', tries: 3, status: 'client' },
      { media: media[1].name, article: '比較表', issue: '申込みの条件の書き落とし', requested: '11/10', due: '11/24', tries: 1, status: 'fixed' },
      { media: media[2].name, article: 'Q&A の記事', issue: '断定の表現（「必ず」）', requested: '11/12', due: '11/26', tries: 2, status: 'fixed' },
      { media: media[6].name, article: 'まとめ記事', issue: '古いキャンペーンの表示', requested: '11/28', due: '12/12', tries: 1, status: 'requested' },
    ];

    const byKind = { '提携申請の審査': 22, '掲載確認・素材のやり取り': 19, '問い合わせへの返答': 24, '単価・条件の相談': 9, '日程の調整': 12 };
    const byPartner = [ ['ASP-A', 17], ['ASP-B', 14], [media[0].name, 9], [media[1].name, 7], ['ASP-C', 7] ];
    const madoguchi = { count: 86, cap: 150, byKind, byPartner, mediaCount: 14, mediaCap: 30, weeks: [18, 24, 21, 23], notified80: true };

    // 媒体調査（未提携の上位メディアと、止まっている提携）
    const sTheme = p.themes;
    const unlinked = [
      ['比較・ランキング', 9, 3, 'ASP-B', [18, 30], '高', '主要語の多くで上位。競合3社が上位に載っているのに、御社だけ載っていない'],
      ['比較・ランキング', 7, 2, 'ASP-D', [12, 22], '高', 'ASP-D のリンクを使っており、提携済みの ASP からすぐ声をかけられる'],
      ['記事', 6, 2, 'ASP-A', [8, 15], '高', '体験談の記事が検索で強い。質（' + p.rule.qual.label + '）が高い傾向の記事型'],
      ['SNS 広告', 0, 4, 'ASP-E', [10, 25], '中', '件数は見込めるが質のばらつきが大きい。少額で試すのがよい'],
      ['記事', 4, 1, 'ASP-B', [5, 10], '中', '更新が多く、新しい案件を載せやすい'],
      ['比較・ランキング', 3, 2, '未利用の ASP', [5, 12], '中', '御社が使っていない ASP 経由。新しい ASP との提携が必要'],
      ['記事', 2, 0, 'ASP-C', [2, 6], '低', '規模は小さいが競合がおらず、単価で負けない'],
      ['記事', 1, 1, 'ASP-F', [1, 4], '低', '個人運営で、返事がない可能性がある'],
    ].map(([type, top5, comp, asp, est, pri, why], i) => ({
      rank: i + 1, name: (type === 'SNS 広告' ? 'SNS 広告面' : sTheme[(i + 3) % sTheme.length]) + '（未提携）' + 'PQRSTUVW'[i], type,
      exposure: type === 'SNS 広告' ? '検索の対象外（SNS 広告の配信面）' : `主要12語のうち ${top5}語で5位以内`,
      competitors: `競合 ${comp}社が掲載`, asp, estimate: { min: est[0], max: est[1] }, priority: pri, reason: why,
      next: asp === '未利用の ASP' ? '新しい ASP との提携を御社に相談したうえで申し込み' : `${asp} の担当に、案件の強みと報酬の比較をそろえて掲載を依頼`,
    }));
    const dormant = [
      { name: media[media.length - 1].name, asp: media[media.length - 1].asp, before: 6, recent: 0, cause: '検索の順位が落ちて、記事が読まれていない', action: '再開', plan: '記事の更新に使える最新の情報と素材を送る' },
      { name: media[media.length - 2].name, asp: media[media.length - 2].asp, before: 9, recent: 1, cause: '競合の単価が上がり、掲載の順位が下がった', action: '再開', plan: '特単（期間限定の単価）を ASP 経由で提案（御社の判断）' },
      { name: media[media.length - 3].name, asp: media[media.length - 3].asp, before: 4, recent: 0, cause: '素材が古いまま（キャンペーンの終了後に差し替えていない）', action: '再開', plan: '新しい素材への差し替えを依頼' },
      { name: ignored.name, asp: ignored.asp, before: 5, recent: 0, cause: '表記の修正依頼に応じず、返事もない', action: '停止を検討', plan: '提携の停止を検討（御社の判断）' },
    ];
    const survey = { keywords: 12, pagesChecked: 46, unlinked, dormant };

    return { preset: p, month: '2026-11', asps, media, monthly, budget, inbox, hyoki, madoguchi, survey, avg };
  }

  return { PRESETS, build, rate, cpa, fmtNum, fmtYen, fmtRate, overage, classify, stageLabel, shortLabel, INCLUDED, EXTRA_YEN };
});
