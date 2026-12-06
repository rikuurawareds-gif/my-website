// 受注前のデモ管理画面。見込みのお客さまに「契約後の毎日」を見せる。
// ホームだけデモ用に組み直し（一番上に「御社に決めていただくこと」、次に数字3つ・推移・こちらがやったこと）、
// ほかの画面は管理画面の見本（portal.js）の描画を使い、社内向けの言葉を外す。
// render / entry / endPanel は文字列を返す（Node でテストできる）。mount はブラウザでの動き（入口・案内・返事）。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../sample-data.js'), require('./ui.js'), require('./portal.js'));
  else root.Demo = factory(root.SampleData, root.UI, root.Portal);
})(typeof self !== 'undefined' ? self : this, function (D, UI, Portal) {
  'use strict';
  const { esc, badge } = UI;
  const { fmtNum, fmtYen, shortLabel } = D;
  // お客さまに見せる札では「構想」と書かない
  UI.BADGES.vision = 'データをいただける場合';

  const SITE = 'https://afimakase.ixs-llc.com/';
  const TABS = Portal.TABS.map(t => (t.id === 'home' ? Object.assign({}, t, { label: 'ホーム' }) : t));
  const SAMPLE = '<p class="sample-flag">※デモ画面です。会社名・メディア名・数値はすべて架空で、実際の件数や成果を示すものではありません。</p>';
  const LEGAL = '<p class="legal small">表記チェックは一次チェックで、法的な判断ではありません。表示の最終的な判断と責任は御社にあり、必要に応じて弁護士などの専門家にご確認ください。</p>';

  // 案内の6ステップ。spot は画面の中の data-spot の名前
  const TOUR = [
    { id: 'kpis', tab: 'home', spot: 'kpis', title: '今月の状況が、ひと目でわかります',
      you: 'ホームを開いて、数字を眺めるだけです。',
      we: '成果の件数・予算の消化・窓口の対応件数を毎日まとめ、先月との違いを添えます。' },
    { id: 'todo', tab: 'home', spot: 'todo', title: '御社の作業は「決めること」だけです',
      you: '判断が要るものだけが、一番上に届きます。ボタンを押せば返事が済みます（ここで押してみてください）。',
      we: '根拠の数字と、こちらの考えを添えてお送りします。返事をいただいたら、先方への返答まで行います。' },
    { id: 'madoguchi', tab: 'madoguchi', spot: 'meter', title: 'ASP・メディアとのやり取りは、すべてお任せください',
      you: '月に何件対応したかを、ここで確かめるだけです。',
      we: '提携申請の審査、問い合わせへの返答、素材のやり取りなどを窓口として引き受けます。料金に含む件数に近づいたら先にお知らせします。' },
    { id: 'shonin', tab: 'shonin', spot: 'shonin', title: '成果の承認と、請求書の照合も',
      you: '判定の一覧に目を通していただきます（最初の3か月）。一括否認は、必ず御社の承認をいただいてから行います。',
      we: '御社の基準で成果を判定し、理由をつけて ASP の管理画面に反映します。ASP ごとの承認額・請求の見込み・請求書との差額もまとめます。' },
    { id: 'hyoki', tab: 'hyoki', spot: 'hyoki', title: '提携メディアの表記を、一次チェックします',
      you: '3回お願いしても直らない記事だけ、扱いをご判断いただきます。',
      we: '御社のルールに沿って記事を確認し、ASP の決めた形式で修正をお願いします。期限が来たら直ったかを確かめます。法的な判断ではなく、一次チェックです。' },
    { id: 'media', tab: 'media', spot: 'media', title: 'どのメディアに力を入れるかを提案します',
      you: '停止や単価の変更など、強い対応だけをお決めいただきます。上の「業種を切り替える」で、御社に近い業種の見え方も試せます。',
      we: '量と質の2つの軸で、メディアごとに「強化・育成・改善・停止」の次の一手を提案します。見る指標は、業種と御社の目標に合わせて導入時に決めます。' },
  ];

  // ---------- ホーム（デモ用） ----------
  function todo(ds, st) {
    const ans = st.answered || {}, open = ds.inbox.filter(q => !ans[q.id]);
    const rows = ds.inbox.map(q => {
      const done = ans[q.id];
      if (done) return `<li class="t-row done"><span class="pill ok">返事済み</span><div class="t-main"><b>${esc(q.title)}</b><span class="note">「${esc(done)}」で承りました。こちらで先方に返答します。</span></div></li>`;
      return `<li class="t-row" id="ask-${esc(q.id)}"><span class="pill ${q.due === '今日' ? 'bad' : 'warn'}">期限 ${esc(q.due)}</span>
        <div class="t-main"><span class="t-kind">${esc(q.kind)}・${esc(q.from)}</span><b>${esc(q.title)}</b><span class="t-prop">こちらの考え: ${esc(q.proposal)}</span></div>
        <div class="t-act">${q.options.map((o, i) => `<button type="button" class="btn${i === 0 ? ' primary' : ''}" data-answer="${esc(q.id)}" data-label="${esc(o)}">${esc(o)}</button>`).join('')}</div></li>`;
    }).join('');
    return `<section class="todo" data-spot="todo">
      <div class="todo-h"><h2>御社に決めていただくこと</h2><span class="todo-count">${open.length ? `残り ${open.length}件` : 'すべて返事済み'}</span><a href="#inbox" class="todo-all">くわしく見る</a></div>
      <p class="note">判断が要るものだけが届きます。それ以外は、アフィまかせが進めて週1回まとめて報告します。</p>
      <ul class="t-list">${rows}</ul></section>`;
  }

  function delta(now, prev) {
    if (!prev) return '<span class="d flat">先月の数字なし</span>';
    const r = (now - prev) / prev, cls = r > 0.005 ? 'up' : r < -0.005 ? 'down' : 'flat';
    return `<span class="d ${cls}">先月より ${r > 0 ? '+' : ''}${(r * 100).toFixed(1)}%</span>`;
  }

  function kpis(ds) {
    const p = ds.preset, mon = ds.monthly, cur = mon[mon.length - 1], prev = mon[mon.length - 2];
    const b = ds.budget, m = ds.madoguchi, sh = shortLabel(p, 'shonin');
    const cell = (label, tag, v, sub) => `<div class="k-cell"><div class="k-l">${label}${tag}</div><div class="k-v">${v}</div>${sub}</div>`;
    return `<section class="kstrip" data-spot="kpis">
      ${cell(`${esc(sh)}の件数（11月）`, badge('std'), `${fmtNum(cur.stageCounts.shonin)}<small>件</small>`, delta(cur.stageCounts.shonin, prev.stageCounts.shonin))}
      ${cell('予算の消化', badge('shonin'), `${Math.round(b.spent / b.monthly * 100)}<small>%</small>`, `<span class="d flat">${fmtYen(b.spent)} / ${fmtYen(b.monthly)}。着地見込み ${Math.round(b.forecast / b.monthly * 100)}%</span>`)}
      ${cell('窓口の対応', badge('std'), `${m.count}<small>/ 100件</small>`, `<span class="d flat">料金に含む残り ${Math.max(0, 100 - m.count)}件</span>`)}
    </section>`;
  }

  function trend(ds) {
    const p = ds.preset, sh = shortLabel(p, 'shonin');
    const svg = UI.barSvg(ds.monthly.map(x => ({ label: Number(x.month.slice(5)) + '月', value: x.stageCounts.shonin })), { aria: `${sh}の推移`, height: 200 });
    return `<section class="panel" data-spot="trend"><div class="panel-h"><h2>${esc(sh)}の推移（6か月）</h2>${badge('std')}</div>${svg}</section>`;
  }

  function activity(ds) {
    const m = ds.madoguchi, k = m.byKind, h = s => ds.hyoki.filter(x => x.status === s).length;
    const pending = ds.asps.reduce((t, a) => t + a.pending, 0);
    const rows = [
      ['12/4', '窓口', `提携申請の審査 ${k['提携申請の審査']}件（今月の累計）`, 'ok', '完了'],
      ['12/3', '窓口', '素材の差し替えを提携メディアに一斉に周知（1回）', 'ok', '完了'],
      ['12/3', '表記チェック', `修正の依頼 ${h('requested')}件・期限が来た記事の再確認 ${h('recheck')}件`, 'warn', '対応中'],
      ['12/2', '成果承認', `11月分を判定。データだけでは決められない ${pending}件を一覧にしました`, 'warn', '御社の確認待ち'],
      ['12/1', '窓口', `問い合わせへの返答 ${k['問い合わせへの返答']}件（今月の累計）`, 'ok', '完了'],
    ];
    return `<section class="panel"><div class="panel-h"><h2>アフィまかせが今週やったこと</h2>${badge('std')}</div>
      <ul class="log">${rows.map(([d, w, t, c, s]) => `<li><span class="log-d num">${d}</span><span class="log-w">${esc(w)}</span><span class="log-t">${esc(t)}</span><span class="pill ${c}">${esc(s)}</span></li>`).join('')}</ul>
      <p class="note">同じまとめが、毎週月曜に Chatwork にも届きます。</p></section>`;
  }

  function home(ds, st) {
    return `${todo(ds, st)}${kpis(ds)}<div class="cols">${trend(ds)}${activity(ds)}</div>${LEGAL}`;
  }

  // ---------- 画面の組み立て ----------
  const SPOTS = { // 管理画面の見本の描画に、案内が指す印をつける
    madoguchi: ['<svg class="chart meter"', '<svg data-spot="meter" class="chart meter"'],
    shonin: ['<div class="tbl-wrap">', '<div class="tbl-wrap" data-spot="shonin">'],
    hyoki: ['<div class="flow">', '<div class="flow" data-spot="hyoki">'],
    media: ['<svg class="chart scatter"', '<svg data-spot="media" class="chart scatter"'],
  };
  function render(ds, tab, st) {
    const t = TABS.some(x => x.id === tab) ? tab : 'home';
    if (t === 'home') return `<div class="tab-body" data-tab="home">${home(ds, st || {})}${SAMPLE}</div>`;
    let html = Portal.render(ds, t, st || {});
    if (SPOTS[t]) html = html.replace(SPOTS[t][0], SPOTS[t][1]);
    return html.replace(/（構想）/g, '').replace(/構想/g, 'データをいただける場合の姿')
      .replace(/<p class="sample-flag">[\s\S]*?<\/p>/, SAMPLE);
  }

  const PRESET_CARDS = [
    ['jinzai', '人材（転職）', '登録 → 承認 → 面接 → 成約'],
    ['tsuhan', '定期通販', '初回購入 → 承認 → 2回目の継続 → 6か月継続'],
    ['fudosan', '不動産の資料請求', '資料請求 → 承認 → 面談予約 → 面談 → 契約'],
  ];
  function entry(presetId) {
    const sel = PRESET_CARDS.some(c => c[0] === presetId) ? presetId : 'jinzai';
    return `<div class="entry-in">
      <p class="eyebrow">アフィまかせ 管理画面デモ</p>
      <h1>契約後の毎日が、<br>3分でわかります</h1>
      <p class="entry-lead">アフィリエイトの運用をまるごとお任せいただいたあと、御社に届く画面です。御社がすることと、アフィまかせがすることを、6つの場面で順にご案内します。</p>
      <fieldset class="presets"><legend>御社に近い業種を選んでください（あとで切り替えられます）</legend>
        ${PRESET_CARDS.map(([v, l, s]) => `<label class="preset"><input type="radio" name="preset" value="${v}"${v === sel ? ' checked' : ''}><span><b>${esc(l)}</b><small>${esc(s)}</small></span></label>`).join('')}
      </fieldset>
      <div class="entry-go"><button type="button" class="btn primary big" data-start="tour">案内つきで見る</button><button type="button" class="btn big ghost" data-start="free">自由にさわる</button></div>
      <p class="entry-note">会社名・メディア名・数値はすべて架空です。</p></div>`;
  }

  function endPanel() {
    return `<div class="end">
      <p class="eyebrow">ご案内は以上です</p>
      <h2>御社の場合、どれだけ手が離れるか</h2>
      <p>いまの運用にかかっている時間を、1分の工数診断で確かめられます。画面や進め方のご質問は、ご相談からどうぞ。</p>
      <div class="end-go"><a class="btn primary" href="${SITE}#diagnosis" target="_blank" rel="noopener">工数診断（1分）</a><a class="btn" href="${SITE}#contact" target="_blank" rel="noopener">相談する</a></div>
      <p class="note">成果承認・表記チェック・月次レポート・新規メディアの調査・開拓はオプションです。内容と料金は<a href="${SITE}#price" target="_blank" rel="noopener">サイトの料金</a>をご覧ください。</p>
      <button type="button" class="btn ghost" data-tour-close>画面を自由にさわる</button></div>`;
  }

  // ---------- ブラウザでの動き ----------
  function mount(doc) {
    const win = doc.defaultView, $ = s => doc.querySelector(s);
    const state = { preset: 'jinzai', tab: 'home', stage: null, answered: {}, step: -1 };
    const tabFromHash = () => { const h = (win.location.hash || '').slice(1); const t = TABS.find(x => x.hash === h); return t ? t.id : 'home'; };
    const hashOf = id => TABS.find(t => t.id === id).hash;

    function spotlight() {
      doc.querySelectorAll('.spot').forEach(e => e.classList.remove('spot'));
      $('#preset-box').classList.toggle('pulse', state.step === 5);
      const card = $('#tour');
      if (state.step < 0) { card.hidden = true; doc.body.classList.remove('touring'); return; }
      card.hidden = false; doc.body.classList.add('touring');
      if (state.step >= TOUR.length) { card.innerHTML = endPanel(); card.querySelector('.btn.primary').focus({ preventScroll: true }); return; }
      const s = TOUR[state.step], el = $(`[data-spot="${s.spot}"]`);
      const target = el && (el.closest('.panel, .kstrip, .todo') || el);
      if (target) { target.classList.add('spot'); target.scrollIntoView({ block: 'start', behavior: win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      card.innerHTML = `<div class="tour-h"><span class="num">${state.step + 1} / ${TOUR.length}</span><div class="dots">${TOUR.map((_, i) => `<i class="${i === state.step ? 'on' : i < state.step ? 'past' : ''}"></i>`).join('')}</div><button type="button" class="x" data-tour-close aria-label="案内を閉じる">×</button></div>
        <h2>${esc(s.title)}</h2>
        <div class="roles"><div class="you"><span>御社がすること</span><p>${esc(s.you)}</p></div><div class="we"><span>アフィまかせがすること</span><p>${esc(s.we)}</p></div></div>
        <div class="tour-go">${state.step ? '<button type="button" class="btn" data-tour="-1">戻る</button>' : ''}<button type="button" class="btn primary" data-tour="1">${state.step === TOUR.length - 1 ? 'まとめを見る' : '次へ'}</button></div>`;
    }

    function draw() {
      const ds = D.build(state.preset);
      $('#client-name').textContent = ds.preset.clientName + ' 御中';
      $('#main').innerHTML = render(ds, state.tab, state);
      doc.querySelectorAll('[data-tab-link]').forEach(a => a.setAttribute('aria-current', a.dataset.tabLink === state.tab ? 'page' : 'false'));
      const n = ds.inbox.filter(q => !state.answered[q.id]).length;
      doc.querySelectorAll('.inbox-count').forEach(e => { e.textContent = n; e.hidden = !n; });
      $('#tab-title').textContent = TABS.find(t => t.id === state.tab).label;
      $('#preset').value = state.preset;
      spotlight();
    }

    function go(step) {
      state.step = step;
      const s = TOUR[step];
      if (s && s.tab !== state.tab) { win.location.hash = hashOf(s.tab); return; } // hashchange で描き直す
      if (!s && step >= 0) { spotlight(); return; }
      draw();
    }

    function start(mode) {
      const r = doc.querySelector('input[name="preset"]:checked');
      state.preset = r ? r.value : 'jinzai'; state.answered = {}; state.stage = null;
      $('#entry').hidden = true; $('#app').hidden = false;
      win.scrollTo(0, 0);
      if (mode === 'tour') { state.tab = 'home'; if (tabFromHash() !== 'home') { state.step = 0; win.location.hash = 'home'; return; } go(0); }
      else { state.step = -1; state.tab = tabFromHash(); draw(); }
    }

    doc.addEventListener('click', e => {
      const t = e.target;
      const st = t.closest('[data-start]'); if (st) { start(st.dataset.start); return; }
      const a = t.closest('[data-answer]');
      if (a) { state.answered[a.dataset.answer] = a.dataset.label; const keep = state.step; draw(); state.step = keep; return; }
      const tr = t.closest('[data-tour]'); if (tr) { go(state.step + Number(tr.dataset.tour)); return; }
      if (t.closest('[data-tour-close]')) { state.step = -1; spotlight(); return; }
      if (t.closest('[data-tour-open]')) { go(0); return; }
      const s = t.closest('[data-stage]'); if (s) { state.stage = s.dataset.stage; draw(); return; }
      const g = t.closest('[data-go]'); if (g) { win.location.hash = hashOf(g.dataset.go); }
    });
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && state.step >= 0) { state.step = -1; spotlight(); } });
    $('#preset').addEventListener('change', e => { state.preset = e.target.value; state.stage = null; state.answered = {}; draw(); });
    win.addEventListener('hashchange', () => {
      state.tab = tabFromHash();
      if (state.step >= 0 && TOUR[state.step] && TOUR[state.step].tab !== state.tab) state.step = -1; // 案内の途中で別の画面に移ったら案内を閉じる
      draw(); if (state.step < 0) win.scrollTo(0, 0);
    });
    $('#entry').innerHTML = entry('jinzai');
  }

  return { TABS, TOUR, render, entry, endPanel, mount };
});
