// 共通部品のテスト。実行: node --test affiliate/marketing/client-portal/tests/
const test = require('node:test');
const assert = require('node:assert');
const UI = require('../assets/ui.js');

test('badge: 6区分の札。構想は文言と class', () => {
  assert.match(UI.badge('vision'), /データをいただける場合（構想）/);
  assert.match(UI.badge('vision'), /b-vision/);
  assert.match(UI.badge('std'), /標準/);
  assert.match(UI.badge('shonin'), /オプション：成果承認/);
  assert.match(UI.badge('hyoki'), /オプション：表記チェック/);
  assert.match(UI.badge('report'), /オプション：月次レポート/);
  assert.match(UI.badge('kaitaku'), /オプション：新規メディアの調査・開拓/);
});

test('funnelSvg: 段の数だけ棒、0件でも NaN を出さない', () => {
  const st = [{ key: 'a', label: '発生' }, { key: 'b', label: '承認' }, { key: 'c', label: '面接' }];
  const s = UI.funnelSvg(st, { a: 100, b: 80, c: 30 });
  assert.strictEqual((s.match(/<rect class="bar/g) || []).length, 3);
  const z = UI.funnelSvg(st, { a: 0, b: 0, c: 0 });
  assert.ok(!/NaN|Infinity/.test(z));
  assert.match(z, /—/);
});

test('meterSvg: 通知・料金に含む・上限の3本の線', () => {
  const s = UI.meterSvg({ value: 86, marks: [{ at: 80, label: '80件' }, { at: 100, label: '100件' }, { at: 150, label: '上限150件' }] });
  assert.strictEqual((s.match(/class="mark"/g) || []).length, 3);
  assert.ok(!/NaN/.test(s));
});

test('table: < と & をエスケープ', () => {
  const s = UI.table([{ key: 'n', label: '名前' }], [{ n: 'A<b>&' }]);
  assert.match(s, /A&lt;b&gt;&amp;/);
});

test('scatterSvg: 点の数、4区画の名前', () => {
  const s = UI.scatterSvg([{ x: 1, y: 0.3, label: 'A', group: '強化' }, { x: 5, y: 0.1, label: 'B', group: '改善' }], { xMid: 3, yMid: 0.2, xLabel: '件数', yLabel: '率' });
  assert.strictEqual((s.match(/<circle/g) || []).length, 2);
  for (const g of ['強化', '改善', '育成', '停止']) assert.match(s, new RegExp(g));
});

test('barSvg: 系列の数だけ棒', () => {
  const s = UI.barSvg([{ label: '6月', value: 10 }, { label: '7月', value: 0 }]);
  assert.strictEqual((s.match(/<rect class="bar/g) || []).length, 2);
  assert.ok(!/NaN/.test(s));
});
