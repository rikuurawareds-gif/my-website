/* 工数診断の計算（決裁シートの数字）。DOM には触らない。ブラウザでは window.AffDiag、node では require で使う。
 * 料金・残る工数の前提は PLANS と fee だけで決まる（docs/pricing.md）。
 * 係数は knowledge/workload-benchmarks.md の実データ（重い運用で月80時間）に合うように置いた目安。 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AffDiag = api;
})(typeof self !== 'undefined' ? self : this, function () {
  // メディア数の選択肢は表記チェックの段階料金に合わせる（〜20／21〜50／51〜100／101〜300／301以上。2026-11-30）
  var ASP = [1, 2.5, 5, 8], MEDIA = [15, 35, 75, 200, 400], CV = [30, 120, 350, 700];
  // 手作業の承認の1件あたりの時間。面談・審査がある業種（人材・金融・不動産など）は、社内の記録で面談の実施などを1件ずつ
  // 確かめるため長い。0.08時間（約5分）は検証ケース01（人材、月65件で5〜8時間）からの当社の想定
  var APPROVE_PER_CV = { ec: { manual: 0.017, auto: 0.002 }, meet: { manual: 0.08, auto: 0.004 } };

  // プランと前提は docs/pricing.md（2026-11-28 オーナー決定）のとおり。変えるときは pricing.md が先。
  // covers が 'all' なら全作業を任せ、残るのは remainHours だけ。一部だけのプランは任せる作業名を並べる。
  // ASP の数は診断の選択肢（1社／2〜3社／4〜6社／7社以上）を 1・3・5・8 社として数える。
  var ASP_COUNT = [1, 3, 5, 8];
  var DEFAULT_WAGE = 5000;
  var PLANS = [
    { id: 'pack', name: 'まるごとパック', base: 90000, perAsp: 10000, approval: true, check: true, remainHours: 4,
      covers: ['ASP担当とのやり取り', 'メディア対応・掲載確認', '素材・キャンペーン', '成果の承認', '表記チェック', '新規開拓・提携手続き', 'レポート・社内報告'],
      remainNote: '週1回のまとめ報告の確認と、任せた範囲を超える判断、素材を用意して渡すこと、請求・予算管理（料金表に含まれないため）' }
    // 窓口代行だけは customPlan([]) で作る（下）
  ];

  // 表記チェックの段階料金（月・税別。2026-11-30 オーナー決定）。100サイト超は見積もりで、試算には100サイトまでの料金を入れる
  var CHECK_FEE = [10000, 20000, 35000, 35000, 35000];
  function checkFee(mediaIdx) { return { fee: CHECK_FEE[mediaIdx], quote: mediaIdx >= 3 }; }

  // 素材の差し替え（受け取った素材の ASP への登録・差し替えとメディアへの周知）は窓口代行に含む（2026-11-30 PM。素材を作るのは範囲外）
  // 窓口代行に足せるオプション（docs/pricing.md）。task は任せる作業（calc の作業名）
  var OPTIONS = [
    { id: 'approval', code: 'a', name: '成果承認', task: '成果の承認' },
    { id: 'check', code: 'k', name: '表記チェック', task: '表記チェック' },
    { id: 'report', code: 'r', name: '月次レポート', task: 'レポート・社内報告' },
    { id: 'dev', code: 'd', name: '新規メディアの調査・開拓', task: '新規開拓・提携手続き' }
  ];
  PLANS.push(customPlan([])); // 窓口代行だけ（オプションなし）

  // 窓口代行＋選んだオプション（ケース01の穴6）。options はオプションの id の配列（知らないものは無視）
  function customPlan(options) {
    var opts = OPTIONS.filter(function (o) { return options.indexOf(o.id) >= 0; });
    var left = OPTIONS.filter(function (o) { return opts.indexOf(o) < 0; }).map(function (o) { return o.name; });
    return { id: 'custom', name: opts.length ? '窓口代行＋' + opts.map(function (o) { return o.name; }).join('・') : '窓口代行だけ',
      base: 30000, perAsp: 10000, remainHours: 2, options: opts.map(function (o) { return o.id; }),
      check: opts.some(function (o) { return o.id === 'check'; }),
      covers: ['ASP担当とのやり取り', 'メディア対応・掲載確認', '素材・キャンペーン'].concat(opts.map(function (o) { return o.task; })),
      remainNote: '週1回のまとめ報告の確認と判断' + (left.length ? '、任せていない作業（' + left.join('・') + 'など）' : '') + '、素材を用意して渡すこと、請求・予算管理' };
  }

  // 共有リンクのプランの部分: まるごとパックは ''、窓口代行＋オプションは 'o-' ＋ オプションの記号（2026-11-28〜30 の 'contact' も読む）
  function planCode(p) {
    return p.id === 'pack' ? '' : 'o-' + OPTIONS.filter(function (o) { return p.options.indexOf(o.id) >= 0; }).map(function (o) { return o.code; }).join('');
  }
  function planFromCode(c) {
    if (!c) return PLANS[0];
    if (c === 'contact') return customPlan([]);
    var m = /^o-([akrd]*)$/.exec(c);
    if (!m) return null;
    return customPlan(OPTIONS.filter(function (o) { return m[1].indexOf(o.code) >= 0; }).map(function (o) { return o.id; }));
  }

  // 委託費（月・税別）。a = 回答（asp・media を使う）。ASP 3社までが基本料金。4社目から窓口 +1万円/社、
  // パックは成果承認も 4社目3,000円・5社目から2,000円/社。パックの表記チェックは20サイトまで込みで、超えたら段階料金との差額
  function fee(p, a) {
    var n = ASP_COUNT[a.asp], f = p.base;
    for (var i = 4; i <= n; i++) f += p.perAsp + (p.approval ? (i === 4 ? 3000 : 2000) : 0);
    if (p.id === 'pack') {
      if (p.check) f += checkFee(a.media).fee - CHECK_FEE[0];
      return f;
    }
    (p.options || []).forEach(function (id) {
      if (id === 'approval') for (var j = 1; j <= n; j++) f += j <= 4 ? 3000 : 2000;
      if (id === 'check') f += checkFee(a.media).fee;
      if (id === 'report') f += 10000;
      if (id === 'dev') f += 40000;
    });
    return f;
  }

  function calc(a) {
    var asp = ASP[a.asp], media = MEDIA[a.media], cv = CV[a.cv], per = APPROVE_PER_CV[a.industry === 'meet' ? 'meet' : 'ec'];
    var t = {
      'ASP担当とのやり取り': asp * 1.8,
      'メディア対応・掲載確認': media * 0.02 + 0.5,
      '成果の承認': a.approve === 'auto' ? cv * per.auto + 0.5 : a.approve === 'manual' ? cv * per.manual + 0.5 : 0,
      '表記チェック': a.check === 'regular' ? media * 0.015 + 1 : a.check === 'sometimes' ? 2 : 0,
      '新規開拓・提携手続き': a.dev === 'regular' ? Math.min(10, 3 + media * 0.02) : a.dev === 'sometimes' ? 3 : 0,
      '素材・キャンペーン': asp * 0.8 + 1,
      'レポート・社内報告': a.report === 'full' ? asp * 1.2 + 4 : a.report === 'sum' ? asp * 0.8 + 1 : 1,
      '請求・予算管理': asp * 0.5
    };
    var total = 0;
    Object.keys(t).forEach(function (k) { t[k] = Math.round(t[k] * 2) / 2; total += t[k]; });
    var alerts = [];
    if (a.approve === 'none') alerts.push('承認をほとんど見ていない場合、重複やキャンセルなど、本来は否認すべき成果にも支払っている可能性があります。');
    if (a.check === 'none') alerts.push('表記チェックをしていない場合、PR表記のない記事や誤解を招く表現が残っている可能性があります。ステマ規制の責任は広告主にあります。');
    if (a.dev === 'none') alerts.push('新規メディアの開拓をしていない場合、競合が載っていて御社が載っていない記事が残っている可能性があります。');
    return { tasks: t, total: Math.round(total), alerts: alerts };
  }

  function money(hoursNow, hoursAfter, wage, fee) {
    var saved = Math.max(0, hoursNow - hoursAfter);
    var labor = Math.round(saved * wage);
    return { hoursNow: hoursNow, hoursAfter: hoursAfter, hoursSaved: saved, laborSaved: labor, fee: fee,
      netMonth: labor - fee, netYear: (labor - fee) * 12 };
  }

  // a = { fee, remainHours }
  function roi(total, wage, a) {
    return money(total, Math.min(a.remainHours, total), wage, a.fee);
  }

  // c = calc の結果、ans = 診断の回答（asp・media・wage を使う）、p = PLANS の1つ。
  // quote: 表記チェックが見積もりの規模（100サイト超）で、実際の委託費は試算より高くなる
  function plan(c, ans, p) {
    var f = fee(p, ans), left = 0;
    Object.keys(c.tasks).forEach(function (k) { if (p.covers.indexOf(k) < 0) left += c.tasks[k]; });
    var r = money(c.total, Math.min(c.total, left + p.remainHours), ans.wage, f);
    r.quote = !!p.check && checkFee(ans.media).quote;
    return r;
  }

  // 最初に見せるプラン（2026-12-29 PM）: まるごとパックと、窓口代行＋オプションの全部の組み合わせのうち、差し引きが最大のもの。
  // 同じ差し引きなら減る時間が多いほう。どれもマイナスなら、マイナスのまま返す。
  // 表記チェックが見積もりの規模（100サイト超）では、仮の料金で比べないよう、表記チェックを含むプランを候補から外す
  function bestPlan(c, ans) {
    var best = customPlan([]), br = plan(c, ans, best), list = [PLANS[0]];
    for (var i = 1; i < 1 << OPTIONS.length; i++) list.push(customPlan(OPTIONS.filter(function (o, j) { return i >> j & 1; }).map(function (o) { return o.id; })));
    list.forEach(function (p) {
      var r = plan(c, ans, p);
      if (r.quote) return;
      if (r.netMonth > br.netMonth || (r.netMonth === br.netMonth && r.hoursSaved > br.hoursSaved)) { best = p; br = r; }
    });
    return best;
  }

  // 表記のリスク（ケース01の穴5）: 回答のまま返す。新しい数字は作らない
  var MEDIA_LABEL = ['〜20', '21〜50', '51〜100', '101〜300', '301以上'];
  function checkRisk(a) { return { level: a.check, media: MEDIA_LABEL[a.media] }; }

  // 伸びしろの目安（ケース01の穴5）: 成果1件あたりの粗利（お客さまが入れる仮定の数字）× 増えた件数。約束ではなく仮定の計算
  var GROWTH_STEPS = [5, 10, 20];
  function growth(profitPerCv) {
    var v = Number(profitPerCv);
    if (!isFinite(v) || v <= 0 || v > 100000000 || profitPerCv === '' || profitPerCv == null) return [];
    v = Math.round(v);
    return GROWTH_STEPS.map(function (n) { return { add: n, month: n * v, year: n * v * 12 }; });
  }

  // 共有リンク用の短い文字列（9文字: ASP・メディア・件数・承認・表記・開拓・レポート・業種・時給）。回答の値だけを入れ、個人情報は入れない。
  // 2026-11-28 の8文字の形（メディア数4区分・業種なし）も読む。
  var CODES = { approve: ['auto', 'a', 'manual', 'm', 'none', 'n'], check: ['regular', 'r', 'sometimes', 's', 'none', 'n'],
    dev: ['regular', 'r', 'sometimes', 's', 'none', 'n'], report: ['view', 'v', 'sum', 's', 'full', 'f'], industry: ['ec', 'e', 'meet', 'm'] };
  var ORDER = ['approve', 'check', 'dev', 'report', 'industry'];
  var OLD_MEDIA = [0, 2, 3, 4]; // 旧: 〜20／21〜100／101〜300／301以上 → 新しい区分
  function pick(list, v, toCode) {
    for (var i = 0; i < list.length; i += 2) if ((toCode ? list[i] : list[i + 1]) === v) return list[toCode ? i + 1 : i];
    return null;
  }
  function encode(a) {
    return '' + a.asp + a.media + a.cv + ORDER.map(function (k) { return pick(CODES[k], a[k], true); }).join('') + (a.wage / 1000);
  }
  function decode(s) {
    if (typeof s !== 'string') return null;
    if (/^[0-3]{3}[amn][rsn][rsn][vsf][345]$/.test(s)) s = s[0] + OLD_MEDIA[+s[1]] + s.slice(2, 7) + 'e' + s[7];
    if (!/^[0-3][0-4][0-3][amn][rsn][rsn][vsf][em][345]$/.test(s)) return null;
    var a = { asp: +s[0], media: +s[1], cv: +s[2] };
    ORDER.forEach(function (k, i) { a[k] = pick(CODES[k], s[3 + i], false); });
    a.wage = +s[8] * 1000;
    return a;
  }

  // 相談フォームの自動入力（2026-12-29 オーナーの依頼）。診断の回答と試算のプランから、相談内容の下書きの項目を作る。
  // on: 最初から文章に入れる項目。時給（人件費）は入れない
  function leadDraft(a, p) {
    var t = calc(a).tasks, has = function (id) { return p.id === 'pack' || p.options.indexOf(id) >= 0; };
    function now(h, none) { return '（' + (h > 0 ? '診断の試算では月' + h + '時間' : none || 'いまはしていない') + '）'; }
    function on(text) { return { text: text, on: true }; }
    function off(text) { return { text: text, on: false }; }
    return [
      { title: 'いまの運用', items: [
        on('利用中のASP: ' + ['1社', '2〜3社', '4〜6社', '7社以上'][a.asp]),
        on('提携メディア: ' + MEDIA_LABEL[a.media]),
        on('成果件数: 月' + ['50件まで', '51〜200件', '201〜500件', '501件以上'][a.cv]),
        on('成果の判定: ' + (a.industry === 'meet' ? '面談・来店・審査の結果を確かめる' : '注文・申込データで判定できる')),
        on('成果の承認: ' + { auto: 'ほぼ自動', manual: '手作業でデータと突き合わせている', none: 'ほとんど見ていない' }[a.approve]),
        on('表記チェック: ' + { regular: '定期的にしている', sometimes: 'たまにしている', none: 'していない' }[a.check]),
        on('新規メディアの開拓: ' + { regular: '継続的にしている', sometimes: 'たまにしている', none: 'していない' }[a.dev]),
        on('レポート: ' + { view: '管理画面を見るだけ', sum: '手作業で集計している', full: '社内報告の資料も作っている' }[a.report]) ] },
      { title: '任せたい作業', items: [
        on('ASP・メディアとの連絡、お渡しする素材の登録・差し替え' + now(t['ASP担当とのやり取り'] + t['メディア対応・掲載確認'] + t['素材・キャンペーン'])),
        { text: '成果の承認' + now(t['成果の承認'], 'いまはほとんど見ていない'), on: has('approval') },
        { text: 'レポート・社内報告' + now(t['レポート・社内報告']), on: has('report') },
        { text: '掲載記事の表記チェック' + now(t['表記チェック']), on: has('check') },
        { text: '新規メディアの調査・開拓' + now(t['新規開拓・提携手続き']), on: has('dev') } ] },
      { title: '相談したいこと', items: [
        on('この内容での見積もりがほしい'), off('始めるまでの流れと期間を知りたい'), off('上長に説明する資料がほしい'),
        off('ASP管理画面のログインやデータの扱いを確認したい'), off('AIをどこまで使うのかを知りたい'), off('いまの代理店からの切り替えを相談したい') ] }
    ];
  }
  function draftText(groups) {
    return groups.map(function (g) {
      var L = g.items.filter(function (i) { return i.on; }).map(function (i) { return '・' + i.text; });
      return L.length ? '■ ' + g.title + '\n' + L.join('\n') : '';
    }).filter(Boolean).join('\n\n');
  }
  // 文章にその行がそのまま入っているか（手で書き直した行は「入っていない」になる）
  function draftHas(text, item) { return text.split('\n').some(function (x) { return x.trim() === '・' + item; }); }
  // 文章に1行足す・1行消す。ほかの行（手で書いた文）には触らない
  function draftToggle(text, title, item, on) {
    if (draftHas(text, item) === on) return text;
    var L = text.split('\n'), head = '■ ' + title, h, i;
    if (on) {
      h = L.map(function (x) { return x.trim(); }).indexOf(head);
      if (h < 0) return (text.trim() ? text.replace(/\s+$/, '') + '\n\n' : '') + head + '\n・' + item;
      for (i = h + 1; i < L.length && L[i].trim().charAt(0) === '・';) i++;
      L.splice(i, 0, '・' + item);
      return L.join('\n');
    }
    for (i = 0; L[i].trim() !== '・' + item;) i++;
    L.splice(i, 1);
    // 見出しの下が空になったら、見出しと続く空行も消す
    if (i > 0 && L[i - 1].trim() === head && (i >= L.length || !L[i].trim())) L.splice(i - 1, i < L.length ? 2 : 1);
    return L.join('\n').replace(/\s+$/, '');
  }

  return { calc: calc, leadDraft: leadDraft, draftText: draftText, draftHas: draftHas, draftToggle: draftToggle, roi: roi, plan: plan, bestPlan: bestPlan, fee: fee, checkFee: checkFee, checkRisk: checkRisk, growth: growth, MEDIA_LABEL: MEDIA_LABEL, customPlan: customPlan, planCode: planCode, planFromCode: planFromCode, OPTIONS: OPTIONS, encode: encode, decode: decode, PLANS: PLANS, DEFAULT_WAGE: DEFAULT_WAGE, ASP_COUNT: ASP_COUNT };
});
