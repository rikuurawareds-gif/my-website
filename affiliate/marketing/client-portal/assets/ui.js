// 見本の共通部品。すべて HTML/SVG の文字列を返す（Node でテストできる）。色は CSS のトークンで付ける。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.UI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = x => (x == null || !isFinite(x) ? '—' : Math.round(x).toLocaleString('ja-JP'));
  const pct = x => (x == null || !isFinite(x) ? '—' : (Math.round(x * 1000) / 10).toFixed(1) + '%');

  const BADGES = {
    std: '標準',
    shonin: 'オプション：成果承認',
    hyoki: 'オプション：表記チェック',
    report: 'オプション：月次レポート',
    kaitaku: 'オプション：新規メディアの調査・開拓',
    vision: 'データをいただける場合（構想）',
  };
  const badge = kind => `<span class="badge b-${esc(kind)}">${esc(BADGES[kind] || kind)}</span>`;

  // 歩留まり: 段ごとの横棒（最初の段を100%とした長さ）と、前の段からの率
  function funnelSvg(stages, counts, opts) {
    const o = Object.assign({ width: 560, row: 34, labelW: 132 }, opts || {});
    const first = counts[stages[0].key] || 0, barW = o.width - o.labelW - 150, h = stages.length * o.row + 8;
    const rows = stages.map((s, i) => {
      const v = counts[s.key] || 0, w = first > 0 ? Math.max(2, (v / first) * barW) : 2, y = 4 + i * o.row;
      const prev = i ? counts[stages[i - 1].key] || 0 : null, r = i ? (prev > 0 ? v / prev : null) : null;
      const cls = s.source === 'crm' ? 'bar crm' : 'bar';
      return `<g><text class="lbl" x="0" y="${y + o.row / 2 + 4}">${esc(s.short || s.label)}</text>` +
        `<rect class="${cls}" x="${o.labelW}" y="${y + 6}" width="${w.toFixed(1)}" height="${o.row - 14}" rx="4"><title>${esc(s.label)}: ${num(v)}件</title></rect>` +
        `<text class="val" x="${o.labelW + w + 8}" y="${y + o.row / 2 + 4}">${num(v)}件${i ? `<tspan class="sub"> ← ${pct(r)}</tspan>` : ''}</text></g>`;
    }).join('');
    const empty = first > 0 ? '' : `<text class="sub" x="${o.labelW}" y="${h - 2}">データがありません（—）</text>`;
    return `<svg class="chart funnel" viewBox="0 0 ${o.width} ${h + (first > 0 ? 0 : 14)}" role="img" aria-label="歩留まり">${rows}${empty}</svg>`;
  }

  // 件数のメーター（窓口代行）。marks: [{at,label}]
  function meterSvg({ value, marks }) {
    const W = 560, max = Math.max(value, ...marks.map(m => m.at)) * 1.08, x = v => 8 + (v / max) * (W - 16);
    const ms = marks.map((m, i) => `<g class="mark"><line x1="${x(m.at).toFixed(1)}" x2="${x(m.at).toFixed(1)}" y1="8" y2="44"/><text x="${x(m.at).toFixed(1)}" y="${i % 2 ? 72 : 60}" text-anchor="middle">${esc(m.label)}</text></g>`).join('');
    return `<svg class="chart meter" viewBox="0 0 ${W} 80" role="img" aria-label="今月の対応件数 ${num(value)}件">` +
      `<rect class="track" x="8" y="16" width="${W - 16}" height="20" rx="10"/>` +
      `<rect class="fill" x="8" y="16" width="${Math.max(0, x(value) - 8).toFixed(1)}" height="20" rx="10"><title>今月 ${num(value)}件</title></rect>${ms}</svg>`;
  }

  // 1系列の縦棒（月の推移など）
  function barSvg(series, opts) {
    const o = Object.assign({ width: 560, height: 180, unit: '件' }, opts || {});
    const max = Math.max(1, ...series.map(s => s.value || 0)), pad = 28, bw = (o.width - pad * 2) / series.length;
    const y = v => o.height - 24 - ((v || 0) / max) * (o.height - 52);
    const grid = [0.5, 1].map(f => `<line class="grid" x1="${pad}" x2="${o.width - pad}" y1="${y(max * f).toFixed(1)}" y2="${y(max * f).toFixed(1)}"/>`).join('');
    const bars = series.map((s, i) => {
      const bx = pad + i * bw + bw * 0.22, w = bw * 0.56, top = y(s.value);
      const last = i === series.length - 1;
      return `<rect class="bar${s.muted ? ' muted' : ''}${last ? ' last' : ''}" x="${bx.toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${(o.height - 24 - top).toFixed(1)}" rx="4"><title>${esc(s.label)}: ${num(s.value)}${esc(o.unit)}</title></rect>` +
        `<text class="lbl" x="${(bx + w / 2).toFixed(1)}" y="${o.height - 8}" text-anchor="middle">${esc(s.label)}</text>` +
        (last || i === 0 ? `<text class="val" x="${(bx + w / 2).toFixed(1)}" y="${(top - 6).toFixed(1)}" text-anchor="middle">${num(s.value)}</text>` : '');
    }).join('');
    return `<svg class="chart bars" viewBox="0 0 ${o.width} ${o.height}" role="img" aria-label="${esc(o.aria || '推移')}"><line class="axis" x1="${pad}" x2="${o.width - pad}" y1="${o.height - 24}" y2="${o.height - 24}"/>${grid}${bars}</svg>`;
  }

  // 量×質の散布図。4区画（右上=強化、右下=改善、左上=育成、左下=改善/停止）
  const GROUP_CLASS = { '強化': 'g1', '育成': 'g2', '改善': 'g3', '停止': 'g4' };
  function scatterSvg(points, o) {
    const W = 560, H = 320, L = 48, R = 16, T = 16, B = 40;
    const xMax = Math.max(o.xMid * 2, ...points.map(p => p.x)) * 1.05, yMax = Math.max(o.yMid * 2, ...points.map(p => p.y || 0)) * 1.05;
    const sx = v => L + (v / xMax) * (W - L - R), sy = v => H - B - ((v || 0) / yMax) * (H - T - B);
    const qx = sx(o.xMid), qy = sy(o.yMid);
    const quad = `<rect class="q q1" x="${qx}" y="${T}" width="${W - R - qx}" height="${qy - T}"/>` +
      `<text class="qlbl" x="${W - R - 6}" y="${T + 16}" text-anchor="end">強化</text>` +
      `<text class="qlbl" x="${L + 6}" y="${T + 16}">育成</text>` +
      `<text class="qlbl" x="${W - R - 6}" y="${H - B - 8}" text-anchor="end">改善</text>` +
      `<text class="qlbl" x="${L + 6}" y="${H - B - 8}">改善・停止の候補</text>`;
    const axes = `<line class="axis" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/><line class="axis" x1="${L}" x2="${L}" y1="${T}" y2="${H - B}"/>` +
      `<line class="mid" x1="${qx}" x2="${qx}" y1="${T}" y2="${H - B}"/><line class="mid" x1="${L}" x2="${W - R}" y1="${qy}" y2="${qy}"/>` +
      `<text class="lbl" x="${(L + W - R) / 2}" y="${H - 10}" text-anchor="middle">${esc(o.xLabel)} →</text>` +
      `<text class="lbl" x="14" y="${(T + H - B) / 2}" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle">${esc(o.yLabel)} →</text>`;
    const dots = points.map(p => `<circle class="dot ${GROUP_CLASS[p.group] || ''}" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="6"><title>${esc(p.label)}（${esc(p.group)}）</title></circle>`).join('');
    const labels = points.filter(p => p.show).map(p => { const right = sx(p.x) > W * 0.6;
      return `<text class="dlbl" x="${(sx(p.x) + (right ? -9 : 9)).toFixed(1)}" y="${(sy(p.y) + 4).toFixed(1)}"${right ? ' text-anchor="end"' : ''}>${esc(p.label)}</text>`; }).join('');
    return `<svg class="chart scatter" viewBox="0 0 ${W} ${H}" role="img" aria-label="量と質の散布図">${quad}${axes}${dots}${labels}</svg>`;
  }

  // 表。cols: [{key,label,num?,html?}]
  function table(cols, rows, opts) {
    const o = opts || {};
    const head = cols.map(c => `<th${c.num ? ' class="n"' : ''}>${esc(c.label)}</th>`).join('');
    const body = rows.map(r => `<tr>${cols.map(c => `<td${c.num ? ' class="n"' : ''}>${c.html ? r[c.key] : esc(r[c.key])}</td>`).join('')}</tr>`).join('');
    return `<div class="tbl-wrap"><table class="tbl${o.cls ? ' ' + o.cls : ''}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  const verdictChip = v => `<span class="chip ${GROUP_CLASS[v] || ''}">${esc(v)}</span>`;

  return { esc, num, pct, badge, BADGES, funnelSvg, meterSvg, barSvg, scatterSvg, table, verdictChip };
});
