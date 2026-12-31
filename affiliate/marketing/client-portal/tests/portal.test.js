// 管理画面の描画のテスト。実行: node --test affiliate/marketing/client-portal/tests/
const test = require('node:test');
const assert = require('node:assert');
const D = require('../sample-data.js');
const P = require('../assets/portal.js');

const TABS = ['home', 'inbox', 'results', 'media', 'shonin', 'hyoki', 'madoguchi', 'settings'];
const ds = D.build('jinzai');
const html = tab => P.render(ds, tab);

test('全タブに架空である旨の注記', () => {
  for (const t of TABS) assert.match(html(t), /見本です。会社名・メディア名・数値はすべて架空です/, t);
});

test('home 以外のタブに区分の札、results は構想の札を含む', () => {
  for (const t of TABS.filter(t => t !== 'home')) assert.match(html(t), /class="badge b-/, t);
  assert.match(html('results'), /b-vision/);
});

test('表記のタブに一次チェックの注記', () => {
  assert.match(html('hyoki'), /一次チェックで、法的な判断ではありません/);
});

test('確認のお願い: Chatwork の注記と、各カードに2〜3個の返事ボタン', () => {
  const h = html('inbox');
  assert.match(h, /同じ内容は Chatwork にも届きます/);
  const cards = h.split('class="ask-card').slice(1);
  assert.strictEqual(cards.length, 5);
  for (const c of cards) { const b = (c.match(/data-answer=/g) || []).length; assert.ok(b >= 2 && b <= 3, String(b)); }
});

test('窓口代行: 料金表どおりの数字と数え方', () => {
  const h = html('madoguchi');
  for (const s of ['100件', '1件500円', '30社', '一斉送信は数えません']) assert.ok(h.includes(s), s);
});

test('業種を通販にすると、人材の段名が出ず、継続が出る（成果と費用・媒体の提案・ホーム・確認のお願い）', () => {
  const t = D.build('tsuhan');
  for (const tab of ['results', 'media', 'home', 'inbox', 'settings']) {
    const h = P.render(t, tab);
    assert.ok(!/面接|成約/.test(h), tab);
  }
  assert.match(P.render(t, 'results'), /継続/);
});

test('媒体の提案: 判定に使った指標を出す', () => {
  assert.match(html('media'), /この判定に使った指標/);
  for (const v of ['強化', '改善', '育成', '停止']) assert.ok(html('media').includes(v));
});

test('指標の設定: 指標の木の全ノード名', () => {
  const names = n => [n.label, ...(n.children || []).flatMap(names)];
  const h = html('settings');
  for (const nm of names(ds.preset.tree)) assert.ok(h.includes(nm), nm);
});

test('回数は数字を出さず「ご契約のプランによります」', () => {
  const h = html('home');
  assert.match(h, /ご契約のプランによります/);
  assert.ok(!/月\d+回まで/.test(TABS.map(html).join('')));
});

test('成果承認: 請求書との照合と予算の消化', () => {
  const h = html('shonin');
  for (const s of ['請求書との照合', '差額あり', '予算の消化', '反映待ち']) assert.ok(h.includes(s), s);
});

test('出力に NaN・undefined がない', () => {
  for (const id of ['jinzai', 'tsuhan', 'fudosan']) for (const t of TABS) {
    const h = P.render(D.build(id), t);
    assert.ok(!/NaN|undefined|Infinity/.test(h), id + ' ' + t);
  }
});
