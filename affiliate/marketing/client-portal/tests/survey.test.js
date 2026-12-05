// 媒体調査の報告書のテスト。実行: node --test affiliate/marketing/client-portal/tests/
const test = require('node:test');
const assert = require('node:assert');
const D = require('../sample-data.js');
const S = require('../assets/survey.js');

const ds = D.build('jinzai');
const h = S.render(ds);

test('5つの節の見出し', () => {
  for (const s of ['要約', '未提携の上位メディア', '止まっている提携メディア', 'ASP に話す材料', '来月の進め方と、御社に決めていただくこと']) assert.ok(h.includes(s), s);
});

test('未提携は優先順位の順で、各行に理由・次の一手・推定の幅', () => {
  const rows = h.split('class="u-row"').slice(1);
  assert.strictEqual(rows.length, ds.survey.unlinked.length);
  rows.forEach((r, i) => {
    assert.ok(r.includes(`>${i + 1}<`), 'rank ' + (i + 1));
    assert.match(r, /件〜\d+件/);
    assert.ok(r.includes(ds.survey.unlinked[i].reason));
    assert.ok(r.includes(ds.survey.unlinked[i].next));
  });
});

test('止まっている提携は「再開の打ち手」か「停止を検討（御社の判断）」', () => {
  const rows = h.split('class="d-row"').slice(1);
  assert.strictEqual(rows.length, ds.survey.dormant.length);
  for (const r of rows) assert.ok(/再開の打ち手|停止を検討（御社の判断）/.test(r));
});

test('ASP に話す材料の6点', () => {
  for (const s of ['案件の強み', '検索需要', 'リンクを使っているメディア', '報酬の比較', 'CVR とその理由', 'ASP 側の収益']) assert.ok(h.includes(s), s);
});

test('注記と札', () => {
  assert.match(h, /推定/);
  assert.match(h, /成果を約束するものではありません/);
  assert.match(h, /見本です。会社名・メディア名・数値はすべて架空です/);
  assert.match(h, /b-kaitaku/);
  assert.match(h, /ご契約のプランによります/);
  assert.ok(!/NaN|undefined/.test(h));
});
