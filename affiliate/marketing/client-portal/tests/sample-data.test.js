// 架空データのテスト。実行: node --test affiliate/marketing/client-portal/tests/
const test = require('node:test');
const assert = require('node:assert');
const D = require('../sample-data.js');

const IDS = ['jinzai', 'tsuhan', 'fudosan'];

function eachStageRow(ds, fn) {
  const keys = ds.preset.stages.map(s => s.key);
  for (const r of [...ds.media, ...ds.monthly]) fn(r.stageCounts, keys, r.name || r.month);
}

test('段の件数は前の段を超えない（全プリセット・全メディア・全月）', () => {
  for (const id of IDS) {
    eachStageRow(D.build(id), (c, keys, who) => {
      for (let i = 1; i < keys.length; i++) {
        assert.ok(c[keys[i]] <= c[keys[i - 1]], `${id} ${who} ${keys[i]}`);
        assert.ok(c[keys[i]] >= 0);
      }
    });
  }
});

test('ASPごと: 承認＋否認＋要確認＝発生', () => {
  for (const id of IDS) for (const a of D.build(id).asps) {
    const rej = a.rejected.dup + a.rejected.test + a.rejected.cancel;
    assert.strictEqual(a.approved + rej + a.pending, a.hassei, `${id} ${a.name}`);
  }
});

test('同じ seed なら同じデータ、違う seed なら違うデータ', () => {
  assert.deepStrictEqual(D.build('jinzai', 1), D.build('jinzai', 1));
  assert.notDeepStrictEqual(D.build('jinzai', 1).media, D.build('jinzai', 2).media);
});

test('人材の規模: 今月の発生 350〜450件、ASP 6社、メディア 25〜35', () => {
  const ds = D.build('jinzai');
  const total = ds.asps.reduce((t, a) => t + a.hassei, 0);
  assert.ok(total >= 350 && total <= 450, String(total));
  assert.strictEqual(ds.asps.length, 6);
  assert.ok(ds.media.length >= 25 && ds.media.length <= 35);
});

test('rate/cpa は分母0で null、表示は「—」', () => {
  assert.strictEqual(D.rate(3, 0), null);
  assert.strictEqual(D.cpa(1000, 0), null);
  assert.strictEqual(D.fmtRate(null), '—');
  assert.strictEqual(D.fmtYen(null), '—');
  assert.strictEqual(D.fmtRate(0.305), '30.5%');
  assert.strictEqual(D.fmtYen(12345), '12,345円');
});

test('overage: 100件→0円、118件→18件 9,000円', () => {
  assert.deepStrictEqual(D.overage(100), { extraCount: 0, extraYen: 0 });
  assert.deepStrictEqual(D.overage(118), { extraCount: 18, extraYen: 9000 });
});

test('判定: 4区分すべてが各プリセットに1件以上、理由と次の一手がある', () => {
  for (const id of IDS) {
    const ds = D.build(id);
    for (const v of ['強化', '改善', '育成', '停止']) assert.ok(ds.media.some(m => m.verdict === v), `${id} ${v}`);
    for (const m of ds.media) { assert.ok(m.reason.length > 5); assert.ok(m.next.length > 3); }
    assert.ok(ds.media.filter(m => m.verdict === '停止').every(m => m.needsClient));
  }
});

test('名前に実在の ASP 名が入っていない', () => {
  for (const id of IDS) {
    const s = JSON.stringify(D.build(id));
    assert.ok(!/afb|A8|felmat|プレスコ|アクセストレード|レントラックス|もしも|バリューコマース|nikkei/i.test(s));
  }
});

test('3プリセットとも stages の key が tree に現れる', () => {
  const keysOf = n => [n.key, ...(n.children || []).flatMap(keysOf)];
  for (const id of IDS) {
    const p = D.PRESETS[id], ks = keysOf(p.tree);
    for (const s of p.stages) assert.ok(ks.includes(s.key), `${id} ${s.key}`);
  }
});

test('窓口代行・確認のお願い・表記の形', () => {
  for (const id of IDS) {
    const ds = D.build(id);
    const m = ds.madoguchi;
    assert.strictEqual(Object.values(m.byKind).reduce((a, b) => a + b, 0), m.count);
    assert.ok(m.mediaCount <= 30);
    assert.strictEqual(ds.inbox.length, 5);
    for (const q of ds.inbox) assert.ok(q.options.length >= 2 && q.options.length <= 3);
    for (const st of ['requested', 'recheck', 'fixed', 'client']) assert.ok(ds.hyoki.some(h => h.status === st), st);
  }
});

test('通販の確認のお願いに人材の言葉（面接・成約）が出ない', () => {
  const s = JSON.stringify(D.build('tsuhan').inbox);
  assert.ok(!/面接|成約/.test(s));
});

test('媒体調査: 未提携は優先順位の順、止まっている提携は打ち手つき', () => {
  const sv = D.build('jinzai').survey;
  assert.ok(sv.unlinked.length >= 6);
  sv.unlinked.forEach((u, i) => { assert.strictEqual(u.rank, i + 1); assert.ok(u.estimate.min < u.estimate.max); });
  assert.ok(sv.dormant.length >= 3);
  for (const d of sv.dormant) assert.ok(['再開', '停止を検討'].includes(d.action));
});
