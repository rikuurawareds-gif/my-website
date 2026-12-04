// 媒体調査の報告書の見本。render(dataset) が報告書の HTML を返す（Node でテストできる）。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../sample-data.js'), require('./ui.js'));
  else root.Survey = factory(root.SampleData, root.UI);
})(typeof self !== 'undefined' ? self : this, function (D, UI) {
  'use strict';
  const { esc, badge } = UI;
  const PRI = { '高': 'bad', '中': 'warn', '低': 'mute' };

  function rangeBar(min, max, top) {
    const x = v => (v / top) * 100;
    return `<div class="range" aria-label="推定 ${min}〜${max}件"><i style="left:${x(min).toFixed(1)}%;width:${(x(max) - x(min)).toFixed(1)}%"></i></div>`;
  }

  function render(ds) {
    const p = ds.preset, sv = ds.survey, u = sv.unlinked, top = Math.max(...u.map(x => x.estimate.max));
    const high = u.filter(x => x.priority === '高');
    const sum = (k, arr) => arr.reduce((t, x) => t + x.estimate[k], 0);
    const unit = p.unit;
    const summary = `<section class="sec" id="summary">
      <div class="sec-h"><h2>要約</h2>${badge('kaitaku')}</div>
      <p class="lead">主要な検索語 ${sv.keywords}語の検索結果と、比較・ランキングの面 ${sv.pagesChecked}面を調べ、御社がまだ載っていない上位のメディアと、提携はあるのに成果が止まっているメディアを洗い出しました。</p>
      <div class="facts-grid">
        <div><span class="k">未提携の上位メディア</span><b class="num">${u.length}<small>件</small></b><span class="s">うち優先度「高」 ${high.length}件</span></div>
        <div><span class="k">止まっている提携</span><b class="num">${sv.dormant.length}<small>件</small></b><span class="s">直近90日の${esc(unit)}が0件、または8割以上減</span></div>
        <div><span class="k">優先度「高」を載せた場合の目安（推定）</span><b class="num">${sum('min', high)}〜${sum('max', high)}<small>件/月</small></b><span class="s">${esc(unit)}の件数。掲載順位・単価で大きく変わります</span></div>
      </div>
      <div class="reco"><strong>おすすめの3件</strong><ol>${u.slice(0, 3).map(x => `<li><b>${esc(x.name)}</b>（${esc(x.type)}・${esc(x.asp)}）: ${esc(x.reason)}</li>`).join('')}</ol></div>
    </section>`;

    const rows = u.map(x => `<article class="u-row">
        <div class="rank num">${x.rank}</div>
        <div class="u-main"><div class="u-top"><h3>${esc(x.name)}</h3><span class="pill ${PRI[x.priority]}">優先度 ${esc(x.priority)}</span><span class="tag">${esc(x.type)}</span><span class="tag">${esc(x.asp)}</span></div>
          <dl class="u-dl"><dt>検索での露出</dt><dd>${esc(x.exposure)}</dd><dt>競合の掲載</dt><dd>${esc(x.competitors)}</dd><dt>理由</dt><dd>${esc(x.reason)}</dd><dt>次の一手</dt><dd>${esc(x.next)}</dd></dl></div>
        <div class="u-est"><span class="k">想定の${esc(unit)}（推定）</span><b class="num">${x.estimate.min}件〜${x.estimate.max}件<small>/月</small></b>${rangeBar(x.estimate.min, x.estimate.max, top)}</div>
      </article>`).join('');
    const unlinked = `<section class="sec" id="unlinked"><div class="sec-h"><h2>未提携の上位メディア</h2>${badge('kaitaku')}</div>
      <p class="lead">優先順位は「検索での露出 × 競合の掲載 × 声のかけやすさ（使っている ASP）」で決めました。想定の件数は、同じ種類のメディアの実績と検索の需要から出した推定で、幅を持たせています。</p>
      <div class="u-list">${rows}</div></section>`;

    const drows = sv.dormant.map(d => `<article class="d-row">
        <div><h3>${esc(d.name)}</h3><span class="note">${esc(d.asp)}・90日前までの月平均 ${d.before}件 → 直近90日 ${d.recent}件</span></div>
        <p><span class="k">止まっている理由の見立て</span>${esc(d.cause)}</p>
        <p><span class="k">${d.action === '再開' ? '再開の打ち手' : '停止を検討（御社の判断）'}</span>${esc(d.plan)}</p>
      </article>`).join('');
    const dormant = `<section class="sec" id="dormant"><div class="sec-h"><h2>止まっている提携メディア</h2>${badge('kaitaku')}</div>
      <p class="lead">提携はあるのに、直近90日の${esc(unit)}が0件、または前の3か月と比べて8割以上減ったメディアです。多くは、素材や単価を見直せば戻る見込みがあります。</p>
      <div class="d-list">${drows}</div></section>`;

    const first = u[0];
    const pitch = `<section class="sec" id="pitch"><div class="sec-h"><h2>ASP に話す材料（1位のメディアの例）</h2>${badge('kaitaku')}</div>
      <p class="lead">ASP の担当者が「声をかけたい」と思える材料をそろえてから依頼します。数字はすべて架空の例です。</p>
      <ol class="pitch">
        <li><b>案件の強み</b>入力の項目が少なく、スマホで1分で終わる。初回の連絡が当日中</li>
        <li><b>検索需要</b>主要12語の合計で月およそ数万回の検索がある（推定）</li>
        <li><b>リンクを使っているメディア</b>${esc(first.name)} は ${esc(first.asp)} のリンクを使っており、提携の打診がすぐできる</li>
        <li><b>報酬の比較</b>競合の案件より単価は少し低いが、承認率が高い</li>
        <li><b>CVR とその理由</b>フォームが短いため、CVR が同じ種類の案件より高い傾向（御社の実績から）</li>
        <li><b>ASP 側の収益</b>単価 × CVR × 承認率で見ると、1クリックあたりの報酬（EPC）は競合と同じ水準になる</li>
      </ol></section>`;

    const next = `<section class="sec" id="next"><div class="sec-h"><h2>来月の進め方と、御社に決めていただくこと</h2>${badge('kaitaku')}</div>
      <ul class="plan">
        <li>12月第2週: 優先度「高」の3件を、ASP 経由で掲載の打診（委任範囲の合意書の範囲内）</li>
        <li>12月第3週: 止まっている提携のうち「再開」の3件に、素材と最新の情報を送付</li>
        <li>1月の報告: 打診の結果と、掲載が始まったメディアの初動</li>
      </ul>
      <div class="asks-box"><strong>ご相談</strong><ul>
        <li>「${esc(u[5].name)}」は御社が使っていない ASP 経由です。新しい ASP との提携を進める方針で問題ないでしょうか？</li>
        <li>「${esc(sv.dormant[3].name)}」は表記の修正依頼に応じていません。提携の停止を検討する方針で問題ないでしょうか？</li>
        <li>優先度「高」のメディアから単価の条件を求められた場合、合意書の範囲（±10%）で返答する方針で問題ないでしょうか？</li>
      </ul></div>
      <p class="note">媒体調査の報告書を無料で受けられる回数は、ご契約のプランによります。メディアへの実際の掲載依頼と交渉（開拓）はオプション「新規メディアの調査・開拓」で承ります。</p></section>`;

    const notes = `<footer class="doc-foot">
      <p>※見本です。会社名・メディア名・数値はすべて架空です。実際の件数や成果を示すものではありません。</p>
      <p>想定の件数は推定で、成果を約束するものではありません。掲載するかどうか、掲載の順位や条件は、メディアと ASP が決めます。</p>
      <p>運営: 合同会社IXS（アフィまかせ）</p></footer>`;

    return `<header class="doc-head"><p class="eyebrow">媒体調査の報告書 ／ 2026年12月</p><h1>${esc(p.clientName)} 御中<br>まだ載っていない面と、止まっている面</h1>
      <p class="meta">調べた期間: 2026年11月18日〜12月2日 ／ 対象: ${esc(p.label)}の主要な検索語 ${sv.keywords}語</p></header>
      ${summary}${unlinked}${dormant}${pitch}${next}${notes}`;
  }
  return { render };
});
