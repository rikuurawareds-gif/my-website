// お客さま向け管理画面の見本。render(dataset, tab, state) がタブの中身の HTML を返す（Node でテストできる）。
// ブラウザでは、業種の切り替え・タブ・返事のボタン（見本の中だけの動き）をつなぐ。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../sample-data.js'), require('./ui.js'));
  else root.Portal = factory(root.SampleData, root.UI);
})(typeof self !== 'undefined' ? self : this, function (D, UI) {
  'use strict';
  const { esc, badge, table } = UI;
  const { fmtNum, fmtYen, fmtRate, rate, cpa, shortLabel, stageLabel, overage } = D;

  const TABS = [
    { id: 'home', hash: 'home', label: '今月の状況' },
    { id: 'inbox', hash: 'inbox', label: '確認のお願い' },
    { id: 'results', hash: 'results', label: '成果と費用' },
    { id: 'media', hash: 'media', label: '媒体の提案' },
    { id: 'shonin', hash: 'shonin', label: '成果承認' },
    { id: 'hyoki', hash: 'hyoki', label: '表記チェック' },
    { id: 'madoguchi', hash: 'madoguchi', label: '窓口代行' },
    { id: 'settings', hash: 'shihyo', label: '指標の設定' },
  ];
  const SAMPLE = '<p class="sample-flag">※見本です。会社名・メディア名・数値はすべて架空です。実際の件数や成果を示すものではありません。</p>';
  const LEGAL_HYOKI = '<p class="legal">表記チェックは一次チェックで、法的な判断ではありません。表示の最終的な判断と責任は御社にあり、必要に応じて弁護士などの専門家にご確認ください。</p>';
  const head = (title, badges, lead) => `<div class="panel-h"><h2>${esc(title)}</h2>${badges.map(badge).join('')}</div>${lead ? `<p class="lead">${lead}</p>` : ''}`;
  const panel = (inner, vision) => `<section class="panel${vision ? ' vision' : ''}">${inner}</section>`;
  const kpi = (k, v, s, extra, vision) => `<div class="kpi${vision ? ' vision' : ''}"><div class="k">${k}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}${extra || ''}</div>`;
  const prog = (r, warn) => `<div class="prog${warn ? ' warn' : ''}"><i style="width:${Math.min(100, Math.max(0, r * 100)).toFixed(1)}%"></i></div>`;
  const last = a => a[a.length - 1];

  function openInbox(ds, st) { return ds.inbox.filter(q => !(st.answered || {})[q.id]); }

  // ---------- 今月の状況 ----------
  function home(ds, st) {
    const p = ds.preset, open = openInbox(ds, st), today = open.filter(q => q.due === '今日').length;
    const m = ds.madoguchi, b = ds.budget, fin = p.rule.final;
    const judged = ds.asps.reduce((t, a) => t + a.hassei - a.pending, 0), all = ds.asps.reduce((t, a) => t + a.hassei, 0);
    const notFixed = ds.hyoki.filter(h => h.status !== 'fixed').length;
    const mon = last(ds.monthly), prev = ds.monthly[ds.monthly.length - 2];
    const alert = open.length
      ? `<div class="alert"><div><strong>確認のお願いが ${open.length}件 あります</strong>${today ? `（うち期限が今日 ${today}件）` : ''}<p class="note">判断が要るものだけをお送りしています。ボタンを押すだけで返事が済みます。</p></div><button class="btn primary" data-go="inbox" type="button">確認のお願いを開く</button></div>`
      : `<div class="alert done"><strong>確認のお願いは、すべて返事済みです</strong><p class="note">こちらで先方に返答して進めます。</p></div>`;
    const kpis = `<div class="kpis">
      ${kpi(`窓口代行の対応 ${badge('std')}`, `${m.count}<small>/ 100件</small>`, `料金に含む残り ${Math.max(0, 100 - m.count)}件。80件の通知済み`, prog(m.count / 100, m.count >= 80))}
      ${kpi(`予算の消化 ${badge('shonin')}`, `${Math.round(b.spent / b.monthly * 100)}<small>%</small>`, `${fmtYen(b.spent)} / 月の予算 ${fmtYen(b.monthly)}。着地見込み ${Math.round(b.forecast / b.monthly * 100)}%`, prog(b.spent / b.monthly, b.forecast > b.monthly))}
      ${kpi(`承認の進み ${badge('shonin')}`, `${Math.round(judged / all * 100)}<small>%</small>`, `判定済み ${fmtNum(judged)} / ${fmtNum(all)}件（11月分）`, prog(judged / all))}
      ${kpi(`直っていない表記 ${badge('hyoki')}`, `${notFixed}<small>件</small>`, `うち御社の判断待ち ${ds.hyoki.filter(h => h.status === 'client').length}件`)}
      ${kpi(`${esc(shortLabel(p, fin))}の見込み ${badge('vision')}`, `${fmtNum(mon.stageCounts[fin])}<small>件〜</small>`, `11月の${esc(p.unit)}分の今の件数。10月分はいま ${fmtNum(prev.stageCounts[fin])}件。${esc(p.unit)}した月で追うため、これから増えます`, '', true)}
    </div>`;
    const week = panel(`${head('今週のまとめ（12/1〜12/4）', ['std'], '毎週月曜に、Chatwork とこの画面に同じものが届きます。')}
      <ul class="list">
        <li>対応した件数: ${m.weeks[3]}件（今月の累計 ${m.count}件。料金に含む100件まで残り ${Math.max(0, 100 - m.count)}件）。やり取りしたメディア: ${m.mediaCount}社（上限30社）</li>
        <li>片づいたこと: 素材の差し替えの周知（一斉送信1回）、提携申請の審査 ${m.byKind['提携申請の審査']}件、掲載確認の依頼への返答</li>
        <li>御社の確認待ち: ${open.length}件</li>
        <li>来週の予定: 年末のキャンペーンの周知文の送信（12/16）、11月分の成果承認の反映（御社の確認後）</li>
      </ul>`);
    const deliver = panel(`${head('お届けの状況', ['std', 'report', 'kaitaku'])}
      <div class="kpis small">
        ${kpi('まとめ報告・月次レポート', '今月 1<small>回目</small>', '回数の上限はご契約のプランによります')}
        ${kpi('媒体調査の報告書', '今月 0<small>回</small>', '無料で受けられる回数はご契約のプランによります')}
        ${kpi('レポートの形式', 'PowerPoint', 'PowerPoint か HTML を選べます（いつでも変更できます）')}
      </div>`);
    return `${alert}${kpis}<div class="cols">${week}${deliver}</div>`;
  }

  // ---------- 確認のお願い ----------
  function inbox(ds, st) {
    const ans = st.answered || {};
    const cards = ds.inbox.map(q => {
      const done = ans[q.id];
      return `<article class="ask-card${done ? ' answered' : ''}" id="ask-${q.id}">
        <div class="ask-top"><span class="pill ${q.due === '今日' ? 'bad' : 'warn'}">期限 ${esc(q.due)}</span><span class="ask-kind">${esc(q.kind)}</span><span class="ask-from">${esc(q.from)}</span></div>
        <h3>${esc(q.title)}</h3>
        <ul class="facts">${q.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
        <p class="proposal"><span>こちらの考え</span>${esc(q.proposal)}</p>
        <div class="answers">${q.options.map((o, i) => `<button type="button" class="btn${i === 0 ? ' primary' : ''}" data-answer="${esc(q.id)}" data-label="${esc(o)}"${done ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        ${done ? `<p class="answered-msg"><span class="pill ok">返事済み</span> 「${esc(done)}」で承りました。こちらで先方に返答します。</p>` : ''}
      </article>`;
    }).join('');
    return panel(`${head('確認のお願い', ['std'], '判断が要るものだけをお送りしています。根拠の数字と、こちらの考えを添えています。同じ内容は Chatwork にも届きます。どちらで返事をしても大丈夫です。')}
      <div class="asks">${cards}</div>
      <p class="note">提携の停止・成果の一括否認・契約や報酬の条件の変更は、必ず御社の返事をいただいてから行います。委任範囲の合意書で決めた範囲のことは、こちらで返答して週1回のまとめで報告します。</p>`);
  }

  // ---------- 成果と費用 ----------
  function results(ds, st) {
    const p = ds.preset, stages = p.stages, sel = st.stage && stages.some(s => s.key === st.stage) ? st.stage : p.rule.costStage;
    const tot = {}; for (const s of stages) tot[s.key] = ds.media.reduce((t, m) => t + m.stageCounts[s.key], 0);
    const cost = ds.media.reduce((t, m) => t + m.cost, 0);
    const stageBtns = stages.slice(1).map(s => `<button type="button" class="seg${s.key === sel ? ' on' : ''}" data-stage="${s.key}" aria-pressed="${s.key === sel}">${esc(s.short)}</button>`).join('');
    const isCrm = k => (stages.find(s => s.key === k) || {}).source === 'crm';
    const cols = [
      { key: 'name', label: 'メディア' }, { key: 'asp', label: 'ASP' },
      ...stages.map(s => ({ key: s.key, label: s.short, num: true })),
      { key: 'qual', label: p.rule.qual.label, num: true },
      { key: 'unit', label: `${shortLabel(p, sel)}1件あたりの費用`, num: true },
    ];
    const rows = ds.media.slice(0, 12).map(m => {
      const r = { name: m.name, asp: m.asp, qual: fmtRate(rate(m.stageCounts[p.rule.qual.num], m.stageCounts[p.rule.qual.den])), unit: fmtYen(cpa(m.cost, m.stageCounts[sel])) };
      for (const s of stages) r[s.key] = fmtNum(m.stageCounts[s.key]);
      return r;
    });
    const aspRows = ['ASP-A', 'ASP-B', 'ASP-C', 'ASP-D', 'ASP-E', 'ASP-F'].map(a => {
      const ms = ds.media.filter(m => m.asp === a), c = {}; for (const s of stages) c[s.key] = ms.reduce((t, m) => t + m.stageCounts[s.key], 0);
      const co = ms.reduce((t, m) => t + m.cost, 0), r = { asp: a, n: ms.length, cost: fmtYen(co), unit: fmtYen(cpa(co, c[sel])) };
      for (const s of stages) r[s.key] = fmtNum(c[s.key]);
      return r;
    });
    const trend = UI.barSvg(ds.monthly.map(x => ({ label: x.month.slice(5) + '月', value: x.stageCounts[sel], muted: isCrm(sel) && x === last(ds.monthly) })), { aria: `${shortLabel(p, sel)}の推移` });
    const qualRows = ds.media.slice(0, 8).map(m => { const r = { name: m.name }; for (const q of p.quality) r[q.key] = fmtRate(m.quality[q.key]); return r; });
    return `${panel(`${head('成果と費用（直近3か月）', ['report', 'vision'], `ASP の成果データ（発生・承認・費用）に、御社の顧客管理のデータ（${stages.filter(s => s.source === 'crm').map(s => esc(s.short)).join('・')}）をつなげると、メディアごとの「質」まで見えます。点線の枠と薄い色の段は、データをいただける場合の姿です。`)}
        <div class="two"><div>${UI.funnelSvg(stages, tot)}
          <div class="legend"><span><i style="background:var(--bar)"></i>ASP のデータ（標準・成果承認）</span><span><i style="background:var(--bar-crm)"></i>御社の顧客管理のデータ（構想）</span></div></div>
          <div class="kpis small">${kpi('費用（直近3か月）', fmtYen(cost))}${stages.slice(1).map(s => kpi(`${esc(s.short)}1件あたり`, fmtYen(cpa(cost, tot[s.key])), '', '', s.source === 'crm')).join('')}</div></div>`, false)}
      ${panel(`<div class="panel-h"><h2>メディア別</h2>${badge('report')}<div class="segs" role="group" aria-label="1件あたりの費用を見る段">${stageBtns}</div></div>
        <p class="note">1件あたりの費用は、選んだ段の件数で割っています。上位12メディアを表示（全${ds.media.length}メディア）。</p>
        ${table(cols, rows)}`)}
      <div class="cols">${panel(`${head('ASP 別', ['report'])}${table([{ key: 'asp', label: 'ASP' }, { key: 'n', label: 'メディア数', num: true }, ...stages.map(s => ({ key: s.key, label: s.short, num: true })), { key: 'cost', label: '費用', num: true }, { key: 'unit', label: `${shortLabel(p, sel)}1件あたり`, num: true }], aspRows)}`)}
      ${panel(`${head(`${shortLabel(p, sel)}の推移（6か月）`, [isCrm(sel) ? 'vision' : 'report'])}${trend}${isCrm(sel) ? '<p class="note">登録月で追うため、直近の月はこれから増えます（薄い色）。</p>' : ''}`, isCrm(sel))}</div>
      ${panel(`${head('ユーザーの質（属性の比率）', ['vision'], '御社の顧客管理のデータに属性があれば、メディアごとに質の内訳を出します。どの属性を見るかは、導入時に御社と決めます。')}
        ${table([{ key: 'name', label: 'メディア' }, ...p.quality.map(q => ({ key: q.key, label: q.label, num: true }))], qualRows)}`, true)}`;
  }

  // ---------- 媒体の提案 ----------
  function media(ds) {
    const p = ds.preset, r = p.rule;
    const pts = ds.media.map((m, i) => ({ x: m.stageCounts[r.qty] / 3, y: rate(m.stageCounts[r.qual.num], m.stageCounts[r.qual.den]), label: m.name, group: m.verdict, show: i < 3 || m.verdict === '停止' }));
    const order = { '停止': 0, '強化': 1, '改善': 2, '育成': 3 };
    const list = [...ds.media].sort((a, b) => order[a.verdict] - order[b.verdict] || b.stageCounts.hassei - a.stageCounts.hassei).slice(0, 14);
    const rows = list.map(m => ({ v: UI.verdictChip(m.verdict), name: esc(m.name) + `<div class="note">${esc(m.asp)}・${esc(m.type)}</div>`, reason: esc(m.reason), next: esc(m.next),
      who: m.needsClient ? '<span class="pill warn">御社の判断</span>' : '<span class="pill mute">こちらで進めます</span>' }));
    const count = v => ds.media.filter(m => m.verdict === v).length;
    return `${panel(`${head('媒体の提案（強化・改善・育成・停止）', ['report', 'vision'], '量と質の2つの軸で、メディアごとに次の一手を提案します。強い対応（停止・縮小、単価の変更）は、必ず御社の判断でお決めいただきます。')}
      <div class="criteria"><strong>この判定に使った指標</strong>
        <span>量: ${esc(shortLabel(p, r.qty))}の件数（${esc(r.period)}の月平均。全メディアの平均 ${fmtNum(ds.avg.qty / 3)}件/月 が境目）</span>
        <span>質: ${esc(r.qual.label)}（${esc(shortLabel(p, r.qual.num))} ÷ ${esc(shortLabel(p, r.qual.den))}。全体 ${fmtRate(ds.avg.qual)} が境目）</span>
        <span>停止の候補: 費用があり、全体の率から見て2件以上出るはずの${esc(shortLabel(p, r.final))}が0件、または表記の修正依頼に3回応じていない</span>
        <span class="note">指標と境目は、業種と御社の目標に合わせて導入時に決めます（「指標の設定」）。</span></div>
      <div class="two"><div>${UI.scatterSvg(pts, { xMid: ds.avg.qty / 3, yMid: ds.avg.qual, xLabel: `${shortLabel(p, r.qty)}の件数（月平均）`, yLabel: r.qual.label })}
        <div class="legend">${['強化', '育成', '改善', '停止'].map((v, i) => `<span><i style="background:var(--v${i + 1})"></i>${v} ${count(v)}</span>`).join('')}</div></div>
      <div class="verdict-key">${[['強化', '質が平均以上で、件数も出ている', '単価アップや特集の交渉'], ['改善', '件数は出ているが、質が低い', '訴求や対象の見直しを依頼'], ['育成', '件数は少ないが、質は良い', '素材や記事ネタを提供'], ['停止', '費用に見合う成果が出ない／表記に応じない', '停止・縮小を検討（御社の判断）']].map(([v, a, b]) => `<div>${UI.verdictChip(v)}<p>${a}<br><span class="note">→ ${b}</span></p></div>`).join('')}</div></div>`, true)}
      ${panel(`${head('メディアごとの提案', ['report'])}${table([{ key: 'v', label: '判定', html: true }, { key: 'name', label: 'メディア', html: true }, { key: 'reason', label: '理由', html: true }, { key: 'next', label: '次の一手', html: true }, { key: 'who', label: '進め方', html: true }], rows, { cls: 'wrap' })}`)}`;
  }

  // ---------- 成果承認 ----------
  function shonin(ds) {
    const b = ds.budget, tot = k => ds.asps.reduce((t, a) => t + (typeof k === 'function' ? k(a) : a[k]), 0);
    const pillInv = a => `<span class="pill ${a.invoice === '一致' ? 'ok' : a.invoice.startsWith('差額') ? 'warn' : 'mute'}">${esc(a.invoice)}</span>`;
    const rows = ds.asps.map(a => ({ name: a.name, hassei: fmtNum(a.hassei), ok: fmtNum(a.approved),
      ng: `${fmtNum(a.rejected.dup + a.rejected.test + a.rejected.cancel)}<div class="note">重複${a.rejected.dup}・テスト${a.rejected.test}・取消${a.rejected.cancel}</div>`,
      pend: a.pending ? `<span class="pill warn">${a.pending}件</span>` : '0', refl: `<span class="pill ${a.reflected === '反映済み' ? 'ok' : 'mute'}">${esc(a.reflected)}</span>`,
      amt: fmtYen(a.approvedAmount), bill: a.billedAmount == null ? '—' : fmtYen(a.billedAmount), inv: pillInv(a) + (a.invoiceDiff ? `<div class="note">差額 ${fmtYen(a.invoiceDiff)}</div>` : '') }));
    return `<div class="kpis">
        ${kpi('予算の消化（11月）', `${Math.round(b.spent / b.monthly * 100)}<small>%</small>`, `承認額 ${fmtYen(b.spent)} / 予算 ${fmtYen(b.monthly)}`, prog(b.spent / b.monthly))}
        ${kpi('請求の見込み（着地）', fmtYen(b.forecast), `予算の ${Math.round(b.forecast / b.monthly * 100)}%。月末までの残りの判定と、反映待ちを含む`)}
        ${kpi('判定の内訳', `${fmtNum(tot('approved'))}<small>承認</small>`, `否認 ${fmtNum(tot(a => a.rejected.dup + a.rejected.test + a.rejected.cancel))}件・要確認 ${fmtNum(tot('pending'))}件`)}
        ${kpi('請求書との照合', `${ds.asps.filter(a => a.invoice === '一致').length}<small>/ ${ds.asps.length}社 一致</small>`, '差額のある ASP は一覧でお知らせします。請求の訂正の交渉は御社で行っていただきます')}
      </div>
      ${panel(`${head('ASP ごとの成果承認（11月分）', ['shonin'], '御社の承認基準とデータで判定し、理由をつけて ASP の管理画面に反映します。最初の3か月は、反映の前に御社に一覧を確認していただきます。')}
        ${table([{ key: 'name', label: 'ASP' }, { key: 'hassei', label: '発生', num: true }, { key: 'ok', label: '承認', num: true }, { key: 'ng', label: '否認', num: true, html: true }, { key: 'pend', label: '要確認', num: true, html: true }, { key: 'refl', label: '管理画面への反映', html: true }, { key: 'amt', label: '承認額', num: true }, { key: 'bill', label: '請求額', num: true }, { key: 'inv', label: '請求書との照合', html: true }], rows)}
        <p class="note">ログインなし（CSV 方式）をお選びの場合は、いただいたデータで判定・集計できる範囲で行い、管理画面への反映は御社で行っていただきます。一括否認は、必ず御社の承認を得てから行います。</p>`)}`;
  }

  // ---------- 表記チェック ----------
  const HYOKI_ST = { requested: ['修正を依頼中', 'warn'], recheck: ['期限が来て再確認待ち', 'warn'], fixed: ['直った', 'ok'], client: ['御社の判断待ち', 'bad'] };
  function hyoki(ds) {
    const c = k => ds.hyoki.filter(h => h.status === k).length;
    const flow = ['requested', 'recheck', 'fixed', 'client'].map(k => `<div class="flow-step ${k}"><span class="pill ${HYOKI_ST[k][1]}">${HYOKI_ST[k][0]}</span><b class="num">${c(k)}</b><span class="note">件</span></div>`).join('');
    const rows = ds.hyoki.map(h => ({ media: h.media, article: h.article, issue: h.issue, req: h.requested, due: h.due, tries: `${h.tries}回目`, st: `<span class="pill ${HYOKI_ST[h.status][1]}">${HYOKI_ST[h.status][0]}</span>` }));
    return `${panel(`${head('表記チェック（12月）', ['hyoki'], '御社のルールに沿って提携メディアの記事を一次チェックし、ASP が決めた形式で修正をお願いします。期限が来たら確認し、直っていなければもう一度。3回直らないものは、御社に扱いをご相談します。')}
        ${LEGAL_HYOKI}<div class="flow">${flow}</div>`)}
      ${panel(`${head('修正の依頼と結果', ['hyoki'])}${table([{ key: 'media', label: 'メディア' }, { key: 'article', label: '記事' }, { key: 'issue', label: '指摘' }, { key: 'req', label: '依頼日', num: true }, { key: 'due', label: '期限', num: true }, { key: 'tries', label: '回数', num: true }, { key: 'st', label: '状況', html: true }], rows)}
        <p class="note">記事・確認日・指摘・結果はすべて記録に残し、月次レポートにまとめます。</p>`)}`;
  }

  // ---------- 窓口代行 ----------
  function madoguchi(ds) {
    const m = ds.madoguchi, ov = overage(m.count), maxK = Math.max(...Object.values(m.byKind));
    const kinds = Object.entries(m.byKind).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="hbar"><span>${esc(k)}</span><i style="width:${(v / maxK * 100).toFixed(1)}%"></i><b class="num">${v}</b></div>`).join('');
    return `<div class="kpis">
        ${kpi('今月の対応', `${m.count}<small>件</small>`, '80件を超えた時点でお知らせ済み（12/2）')}
        ${kpi('料金に含む100件まで', `残り ${Math.max(0, 100 - m.count)}<small>件</small>`, '101件目から1件500円（税別）')}
        ${kpi('今月の加算', fmtYen(ov.extraYen), `御社で決めた上限 ${m.cap}件（加算は最大 ${fmtYen(overage(m.cap).extraYen)}）`)}
        ${kpi('やり取りのあるメディア', `${m.mediaCount}<small>/ 30社</small>`, '30社を超える月が2か月続いたら、お見積もりをご相談します')}
      </div>
      ${panel(`${head('対応件数', ['std'])}${UI.meterSvg({ value: m.count, marks: [{ at: 80, label: '80件でお知らせ' }, { at: 100, label: '料金に含む100件' }, { at: m.cap, label: `上限 ${m.cap}件` }] })}
        <p class="note">1件＝1つの相手との1つの用件（問い合わせ・依頼・相談）を、片づくまでのやり取りをまとめて1件と数えます。メッセージの通数ではありません。周知の一斉送信は数えません（返ってきた個別の質問は、用件ごとに1件）。オプションのためのやり取りや、こちらの誤りの訂正も数えません。</p>`)}
      <div class="cols">${panel(`${head('用件の種類', ['std'])}<div class="hbars">${kinds}</div>`)}
        ${panel(`${head('やり取りの多い相手', ['std'])}${table([{ key: 'n', label: '相手' }, { key: 'v', label: '件数', num: true }], m.byPartner.map(([n, v]) => ({ n, v })))}<p class="note">週ごと: ${m.weeks.map((w, i) => `第${i + 1}週 ${w}件`).join('・')}</p>`)}</div>`;
  }

  // ---------- 指標の設定 ----------
  function treeHtml(n) {
    return `<li><span class="node">${esc(n.label)}</span>${n.formula ? `<span class="formula">＝ ${esc(n.formula)}</span>` : ''}${n.children && n.children.length ? `<ul>${n.children.map(treeHtml).join('')}</ul>` : ''}</li>`;
  }
  function settings(ds) {
    const p = ds.preset, r = p.rule;
    const st = table([{ key: 'l', label: '段' }, { key: 's', label: 'データの出どころ' }, { key: 'b', label: '区分', html: true }],
      p.stages.map(s => ({ l: s.label, s: s.source === 'asp' ? 'ASP の成果データ' : '御社の顧客管理のデータ', b: badge(s.badge) })));
    return `${panel(`${head(`指標の木（${p.label}）`, ['report', 'vision'], '最後に見たい成果から、それを左右する指標へと分けていきます。業種や御社の目標によって、木の形も見る指標も変わります。導入時に御社と決め、いつでも見直せます。')}
        <ul class="tree">${treeHtml(p.tree)}</ul>`, true)}
      <div class="cols">${panel(`${head('歩留まりの段', ['report'])}${st}`)}
      ${panel(`${head('判定の基準', ['report'])}<dl class="dl">
        <dt>量</dt><dd>${esc(shortLabel(p, r.qty))}の件数（${esc(r.period)}）</dd>
        <dt>質</dt><dd>${esc(r.qual.label)}（${esc(shortLabel(p, r.qual.num))} ÷ ${esc(shortLabel(p, r.qual.den))}）</dd>
        <dt>1件あたりの費用</dt><dd>${esc(stageLabel(p, r.costStage))}1件あたり</dd>
        <dt>最後の成果</dt><dd>${esc(stageLabel(p, r.final))}</dd>
        <dt>質の内訳</dt><dd>${p.quality.map(q => esc(q.label)).join('、')}</dd></dl>`)}</div>`;
  }

  const RENDER = { home, inbox, results, media, shonin, hyoki, madoguchi, settings };
  function render(ds, tab, state) {
    const t = RENDER[tab] ? tab : 'home';
    return `<div class="tab-body" data-tab="${t}">${RENDER[t](ds, state || {})}${t === 'hyoki' ? '' : (t === 'home' ? LEGAL_HYOKI.replace('<p class="legal">', '<p class="legal small">') : '')}${SAMPLE}</div>`;
  }

  // ---------- ブラウザでの動き ----------
  function mount(doc) {
    const state = { preset: 'jinzai', tab: 'home', stage: null, answered: {} };
    const $ = s => doc.querySelector(s);
    const tabFromHash = () => { const h = (doc.defaultView.location.hash || '').slice(1); const t = TABS.find(x => x.hash === h); return t ? t.id : 'home'; };
    function draw() {
      const ds = D.build(state.preset);
      $('#client-name').textContent = ds.preset.clientName + ' 御中';
      $('#main').innerHTML = render(ds, state.tab, state);
      doc.querySelectorAll('[data-tab-link]').forEach(a => a.setAttribute('aria-current', a.dataset.tabLink === state.tab ? 'page' : 'false'));
      const n = openInbox(ds, state).length;
      doc.querySelectorAll('.inbox-count').forEach(e => { e.textContent = n; e.hidden = !n; });
      $('#tab-title').textContent = TABS.find(t => t.id === state.tab).label;
    }
    doc.addEventListener('click', e => {
      const a = e.target.closest('[data-answer]');
      if (a) { state.answered[a.dataset.answer] = a.dataset.label; draw(); const c = doc.getElementById('ask-' + a.dataset.answer); if (c) c.scrollIntoView({ block: 'nearest' }); return; }
      const g = e.target.closest('[data-go]');
      if (g) { doc.defaultView.location.hash = TABS.find(t => t.id === g.dataset.go).hash; return; }
      const s = e.target.closest('[data-stage]');
      if (s) { state.stage = s.dataset.stage; draw(); }
    });
    $('#preset').addEventListener('change', e => { state.preset = e.target.value; state.stage = null; state.answered = {}; draw(); });
    doc.defaultView.addEventListener('hashchange', () => { state.tab = tabFromHash(); draw(); doc.defaultView.scrollTo(0, 0); });
    state.tab = tabFromHash();
    draw();
  }

  return { TABS, render, mount };
});
