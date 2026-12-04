// 月次レポートの共通の型のテスト。実行: node --test affiliate/marketing/client-portal/tests/
const test = require('node:test');
const assert = require('node:assert');
const D = require('../sample-data.js');
const R = require('../report/report-model.js');

const rep = R.buildReport(D.build('jinzai'));

test('8ページ、各ページに1文の結論', () => {
  assert.deepStrictEqual(rep.pages.map(p => p.id), ['cover', 'diff', 'results', 'factors', 'media', 'ops', 'ask', 'appendix']);
  for (const p of rep.pages) { assert.ok(p.heading.length > 0); assert.ok(p.conclusion.length > 5, p.id); assert.ok(p.blocks.length > 0, p.id); }
});

test('差分サマリの印は ◎○▲ のどれか', () => {
  const k = rep.pages.find(p => p.id === 'diff').blocks.find(b => b.type === 'kpis');
  assert.ok(k.items.length >= 4);
  for (const it of k.items) assert.ok(['◎', '○', '▲'].includes(it.mark), it.mark);
});

test('要因分解の合計が目標との差に一致', () => {
  const f = rep.pages.find(p => p.id === 'factors').blocks.find(b => b.type === 'factors');
  const sum = f.items.reduce((t, x) => t + x.value, 0);
  assert.strictEqual(sum, f.actual - f.target);
  assert.ok(f.items.length >= 4);
});

test('ご相談は「問題ないでしょうか？」で終わる', () => {
  const a = rep.pages.find(p => p.id === 'ask').blocks.find(b => b.type === 'ask');
  assert.ok(a.items.length >= 2);
  for (const s of a.items) assert.ok(s.endsWith('問題ないでしょうか？'), s);
});

test('注記: 架空・一次チェック・成果の保証なし', () => {
  const n = rep.notes.join('\n');
  assert.match(n, /架空/);
  assert.match(n, /一次チェックで、法的な判断ではありません/);
  assert.match(n, /成果を保証するものではありません/);
});

test('表の行の長さが列と一致、JSON で戻る', () => {
  for (const p of rep.pages) for (const b of p.blocks) if (b.type === 'table') for (const r of b.rows) assert.strictEqual(r.length, b.cols.length, p.id);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(rep)), rep);
  assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(rep)));
});

test('構想の部分には vision の札', () => {
  const res = rep.pages.find(p => p.id === 'results');
  assert.ok(res.blocks.some(b => b.badge === 'vision'));
});

test('本文の長さ: 見出し40字・結論70字・箇条書き1項目90字まで（PowerPoint に収める）', () => {
  for (const p of rep.pages) {
    assert.ok(p.heading.length <= 40, p.heading);
    assert.ok(p.conclusion.length <= 70, p.conclusion);
    for (const b of p.blocks) if (b.type === 'bullets' || b.type === 'ask') for (const s of b.items) assert.ok(s.length <= 90, s);
  }
});
