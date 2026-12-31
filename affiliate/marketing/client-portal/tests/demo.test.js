// 受注前のデモ管理画面のテスト。実行: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const D = require('../sample-data.js');
const Demo = require('../assets/demo.js');

const PRESETS = ['jinzai', 'tsuhan', 'fudosan'];

test('案内は6ステップで、どれも「御社がすること」と「アフィまかせがすること」がある', () => {
  assert.strictEqual(Demo.TOUR.length, 6);
  for (const s of Demo.TOUR) {
    assert.ok(s.title && s.you && s.we, s.id);
    assert.ok(Demo.TABS.some(t => t.id === s.tab), s.id);
  }
});

test('案内の各ステップが指す場所は、その画面に必ずある', () => {
  for (const p of PRESETS) {
    const ds = D.build(p);
    for (const s of Demo.TOUR) {
      const html = Demo.render(ds, s.tab, {});
      assert.ok(html.includes(`data-spot="${s.spot}"`), `${p} ${s.id} → ${s.spot}`);
    }
  }
});

test('ホームは「御社に決めていただくこと」が一番上で、その下に数字・推移・こちらがやったこと', () => {
  const html = Demo.render(D.build('jinzai'), 'home', {});
  const order = ['御社に決めていただくこと', 'data-spot="kpis"', 'data-spot="trend"', 'アフィまかせが今週やったこと'].map(k => html.indexOf(k));
  order.forEach(i => assert.ok(i >= 0));
  assert.deepStrictEqual([...order].sort((a, b) => a - b), order);
});

test('ホームで返事をすると、その行は「承りました」になり、残りの件数が減る', () => {
  const ds = D.build('jinzai');
  const before = Demo.render(ds, 'home', {});
  assert.match(before, /残り 5件/);
  const after = Demo.render(ds, 'home', { answered: { q1: 'OK' } });
  assert.match(after, /残り 4件/);
  assert.match(after, /「OK」で承りました/);
});

test('社内向けの言葉（構想・見本用）が出ない。区分の札は「データをいただける場合」', () => {
  for (const p of PRESETS) {
    const ds = D.build(p);
    for (const t of Demo.TABS) {
      const html = Demo.render(ds, t.id, {});
      assert.ok(!html.includes('構想'), `${p} ${t.id}`);
      assert.ok(!html.includes('見本用'), `${p} ${t.id}`);
    }
    assert.ok(Demo.render(ds, 'results', {}).includes('データをいただける場合'));
  }
});

test('どの画面にも、架空のデータである旨と、表記チェックは法的な判断ではない旨がある', () => {
  const ds = D.build('tsuhan');
  for (const t of Demo.TABS) {
    const html = Demo.render(ds, t.id, {});
    assert.ok(html.includes('架空'), t.id);
  }
  assert.ok(Demo.render(ds, 'home', {}).includes('法的な判断ではありません'));
  assert.ok(Demo.render(ds, 'hyoki', {}).includes('法的な判断ではありません'));
});

test('最後の導線は、サイトの工数診断とご相談につながる。オプションの料金は書かない', () => {
  const end = Demo.endPanel();
  assert.ok(end.includes('https://afimakase.ixs-llc.com/#diagnosis'));
  assert.ok(end.includes('https://afimakase.ixs-llc.com/#contact'));
  assert.ok(end.includes('https://afimakase.ixs-llc.com/#price'));
  assert.ok(!/[0-9,]+円/.test(end));
});

test('入口では業種を3つから選べる', () => {
  const html = Demo.entry('fudosan');
  for (const p of PRESETS) assert.ok(html.includes(`value="${p}"`));
  assert.match(html, /value="fudosan"[^>]*checked/);
  assert.ok(html.includes('案内つきで見る') && html.includes('自由にさわる'));
});
