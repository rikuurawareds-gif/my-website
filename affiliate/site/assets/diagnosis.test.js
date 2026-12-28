// 工数診断の計算のテスト。実行: node --test site/assets/diagnosis.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('./diagnosis.js');

// media は 0:〜20 1:21〜50 2:51〜100 3:101〜300 4:301以上（2026-11-30 表記チェックの段階料金に合わせた）
// industry は ec（通販など、注文データで判定できる）／ meet（人材・金融・不動産など、面談・審査の結果で判定する）
const MID = { asp: 1, media: 2, cv: 1, approve: 'manual', check: 'regular', dev: 'regular', report: 'full', industry: 'ec', wage: 4000 };
const pack = D.PLANS.find(p => p.id === 'pack'), contact = D.customPlan([]);

test('calc: 通販の中くらいの運用', () => {
  const c = D.calc(MID);
  assert.strictEqual(c.tasks['成果の承認'], 2.5);
  assert.strictEqual(c.tasks['表記チェック'], 2);
  assert.strictEqual(c.total, 27);
});

test('calc: 面談・審査がある業種は、手作業の承認を1件あたり約0.08時間で見る', () => {
  const c = D.calc({ ...MID, industry: 'meet' });
  assert.strictEqual(c.tasks['成果の承認'], 10);         // 120件 × 0.08 + 0.5
  assert.strictEqual(c.total, 35);
  assert.strictEqual(D.calc({ ...MID, industry: 'meet', approve: 'auto' }).tasks['成果の承認'], 1);
  assert.strictEqual(D.calc({ ...MID, industry: 'meet', approve: 'none' }).tasks['成果の承認'], 0);
});

test('calc: 業種が無い古い回答は通販として扱う', () => {
  const { industry, ...old } = MID;
  assert.strictEqual(D.calc(old).total, 27);
});

test('calc: 承認・表記・開拓をしていないと注意が出る', () => {
  assert.strictEqual(D.calc({ ...MID, approve: 'none', check: 'none', dev: 'none' }).alerts.length, 3);
});

test('checkFee: 表記チェックの段階料金（2026-11-30）', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4].map(i => D.checkFee(i).fee), [10000, 20000, 35000, 35000, 35000]);
  assert.deepStrictEqual([0, 1, 2, 3, 4].map(i => D.checkFee(i).quote), [false, false, false, true, true]);
});

test('fee: まるごとパックは ASP 4社目からの加算と、表記チェックの20サイト超の差額', () => {
  assert.strictEqual(D.fee(pack, { asp: 0, media: 0 }), 90000);
  assert.strictEqual(D.fee(pack, { asp: 1, media: 1 }), 90000 + 10000);
  assert.strictEqual(D.fee(pack, { asp: 1, media: 2 }), 90000 + 25000);
  assert.strictEqual(D.fee(pack, { asp: 2, media: 0 }), 90000 + 2 * 10000 + 3000 + 2000);
  assert.strictEqual(D.fee(pack, { asp: 3, media: 4 }), 90000 + 5 * 10000 + 3000 + 4 * 2000 + 25000);
});

test('fee: 窓口代行だけは表記チェックを含まないので、メディア数で変わらない', () => {
  assert.strictEqual(D.fee(contact, { asp: 1, media: 4 }), 30000);
  assert.strictEqual(D.fee(contact, { asp: 3, media: 0 }), 30000 + 5 * 10000);
});

test('roi: 月48時間・時給4,000円・委託費5万円・残り4時間', () => {
  assert.deepStrictEqual(D.roi(48, 4000, { fee: 50000, remainHours: 4 }),
    { hoursNow: 48, hoursAfter: 4, hoursSaved: 44, laborSaved: 176000, fee: 50000, netMonth: 126000, netYear: 1512000 });
});

test('roi: 工数が残る工数より小さいとき、差し引きはマイナスのまま', () => {
  const r = D.roi(3, 4000, { fee: 50000, remainHours: 4 });
  assert.strictEqual(r.hoursSaved, 0);
  assert.strictEqual(r.netYear, -600000);
});

test('plan: まるごとパックは確認の月4時間＋料金表に含まれない請求・予算管理が残る（素材の差し替えは窓口代行に含む。2026-11-30 PM）', () => {
  const r = D.plan(D.calc(MID), MID, pack);
  assert.strictEqual(r.hoursAfter, 4 + 1.5);
  assert.strictEqual(r.fee, 115000);
  assert.strictEqual(r.netMonth, (27 - 5.5) * 4000 - 115000);
  assert.strictEqual(r.quote, false);
});

test('plan: 100サイト超は見積もり（quote）の印が付く。窓口代行だけでは付かない', () => {
  const a = { ...MID, media: 3 };
  assert.strictEqual(D.plan(D.calc(a), a, pack).quote, true);
  assert.strictEqual(D.plan(D.calc(a), a, contact).quote, false);
});

test('plan: 窓口代行だけは、窓口の作業以外の時間と確認の2時間が残る', () => {
  const c = D.calc(MID), r = D.plan(c, MID, contact);
  assert.strictEqual(r.hoursAfter, 27 - 4.5 - 2 - 3 + 2);
  assert.strictEqual(r.netMonth, (27 - r.hoursAfter) * 4000 - 30000);
});

test('plan: 既定はまるごとパック、時給の既定は5,000円', () => {
  assert.strictEqual(D.PLANS[0].id, 'pack');
  assert.strictEqual(D.DEFAULT_WAGE, 5000);
});

test('encode / decode: 9文字で往復できる', () => {
  assert.strictEqual(D.encode(MID), '121mrrfe4');
  for (const media of [0, 1, 2, 3, 4])
    for (const industry of ['ec', 'meet'])
      for (const approve of ['auto', 'manual', 'none'])
        for (const wage of [3000, 4000, 5000]) {
          const a = { asp: 3, media, cv: 2, approve, check: 'sometimes', dev: 'none', report: 'sum', industry, wage };
          assert.deepStrictEqual(D.decode(D.encode(a)), a);
        }
});

test('decode: 2026-11-28 の8文字のリンクも読める（メディア数は新しい区分に置き換え、業種は通販）', () => {
  assert.deepStrictEqual(D.decode('111mrrf4'), { asp: 1, media: 2, cv: 1, approve: 'manual', check: 'regular', dev: 'regular', report: 'full', industry: 'ec', wage: 4000 });
  assert.strictEqual(D.decode('333mnnf5').media, 4);
  assert.strictEqual(D.decode('000asnv5').media, 0);
  assert.strictEqual(D.decode('221msnf5').media, 3);
});

test('decode: 壊れた文字列は null', () => {
  for (const s of ['', 'zzz', '911mrrf4', '111mrrf9', '111mrrf4x', '151mrrfe4', '121mrrfx4', '121mrrfe9', '411mrrf4', null, undefined, '<script>'])
    assert.strictEqual(D.decode(s), null, String(s));
});

// ---- 窓口代行＋一部のオプション（ケース01の穴6。2026-11-30） ----
// オプション: approval（成果承認）／check（表記チェック）／report（月次レポート）／dev（新規メディアの調査・開拓）
test('customPlan: オプションなしは、これまでの「窓口代行だけ」と同じ', () => {
  const p = D.customPlan([]), r = D.plan(D.calc(MID), MID, p);
  assert.strictEqual(p.name, '窓口代行だけ');
  assert.strictEqual(r.fee, 30000);
  assert.strictEqual(r.hoursAfter, 27 - 4.5 - 2 - 3 + 2);
});

test('customPlan: 成果承認と表記チェックを足すと、その料金と作業が加わる', () => {
  const p = D.customPlan(['approval', 'check']), r = D.plan(D.calc(MID), MID, p);
  assert.strictEqual(p.name, '窓口代行＋成果承認・表記チェック');
  assert.strictEqual(r.fee, 30000 + 3 * 3000 + 35000);              // ASP 3社・提携メディア51〜100
  assert.strictEqual(r.hoursAfter, 27 - (4.5 + 2 + 3 + 2.5 + 2) + 2);
  assert.strictEqual(r.quote, false);
});

test('customPlan: 成果承認は ASP 1社3,000円、5社目から2,000円', () => {
  assert.strictEqual(D.fee(D.customPlan(['approval']), { asp: 2, media: 0 }), 30000 + 2 * 10000 + 4 * 3000 + 2000);
});

test('customPlan: 4つすべて足すと、個別の合計 99,000円（ASP 3社・20サイトまで）', () => {
  assert.strictEqual(D.fee(D.customPlan(['approval', 'check', 'report', 'dev']), { asp: 1, media: 0 }), 99000);
});

test('customPlan: 表記チェックを足して100サイト超なら見積もりの印', () => {
  const a = { ...MID, media: 4 };
  assert.strictEqual(D.plan(D.calc(a), a, D.customPlan(['check'])).quote, true);
  assert.strictEqual(D.plan(D.calc(a), a, D.customPlan(['report'])).quote, false);
});

test('customPlan: 知らないオプションは無視し、並びは決まった順にそろえる', () => {
  assert.deepStrictEqual(D.customPlan(['dev', 'x', 'approval', 'dev']).options, ['approval', 'dev']);
});

test('planCode / planFromCode: 共有リンクのプランの部分', () => {
  assert.strictEqual(D.planCode(D.PLANS[0]), '');
  assert.strictEqual(D.planCode(D.customPlan([])), 'o-');
  assert.strictEqual(D.planCode(D.customPlan(['check', 'approval'])), 'o-ak');
  assert.strictEqual(D.planFromCode('').id, 'pack');
  assert.deepStrictEqual(D.planFromCode('o-akrd').options, ['approval', 'check', 'report', 'dev']);
  assert.deepStrictEqual(D.planFromCode('contact').options, []);   // 2026-11-28〜30 の p=contact
  assert.strictEqual(D.planFromCode('o-zz'), null);
  assert.strictEqual(D.planFromCode('<b>'), null);
});

// ---- 決裁シートの「表記のリスク」と「伸びしろ」（ケース01の穴5。2026-11-30） ----
test('checkRisk: 表記チェックをしていない・たまにだけなら、確認できていない提携メディアの範囲を回答のまま返す', () => {
  assert.deepStrictEqual(D.checkRisk({ ...MID, check: 'none', media: 1 }), { level: 'none', media: '21〜50' });
  assert.deepStrictEqual(D.checkRisk({ ...MID, check: 'sometimes', media: 4 }), { level: 'sometimes', media: '301以上' });
  assert.deepStrictEqual(D.checkRisk({ ...MID, check: 'regular' }), { level: 'regular', media: '51〜100' });
});

test('growth: 成果1件あたりの粗利から、月5・10・20件増えた場合の目安（月・年）', () => {
  assert.deepStrictEqual(D.growth(8000), [
    { add: 5, month: 40000, year: 480000 }, { add: 10, month: 80000, year: 960000 }, { add: 20, month: 160000, year: 1920000 }]);
});

test('growth: 粗利が空・0・負・数字でない・大きすぎるときは空', () => {
  for (const v of [undefined, null, '', 0, -1, 'abc', NaN, 100000001]) assert.deepStrictEqual(D.growth(v), [], String(v));
  assert.strictEqual(D.growth('12000')[0].month, 60000);
});

// ---- 最初に見せるプラン（2026-12-29 PM。まるごとパック固定だと、多くの回答で差し引きがマイナスになり、相談の前に離れるため） ----
test('bestPlan: 面談ありの中くらいの運用では、窓口代行＋成果承認・月次レポートが差し引き最大', () => {
  const a = { ...MID, industry: 'meet' }, c = D.calc(a), p = D.bestPlan(c, a), r = D.plan(c, a, p);
  assert.deepStrictEqual(p.options, ['approval', 'report']);
  assert.strictEqual(r.fee, 49000);
  assert.strictEqual(r.netMonth, 51000);
  assert.strictEqual(D.plan(c, a, pack).netMonth, 3000);   // これまで最初に出ていた数字
});

test('bestPlan: 差し引きは、見積もりにならない組み合わせのどれよりも小さくならない', () => {
  const ids = D.OPTIONS.map(o => o.id);
  for (const asp of [0, 1, 2, 3]) for (const media of [0, 2, 4]) for (const cv of [0, 3]) for (const industry of ['ec', 'meet'])
    for (const approve of ['auto', 'manual', 'none']) for (const dev of ['regular', 'none']) for (const report of ['view', 'full']) {
      const a = { ...MID, asp, media, cv, industry, approve, dev, report }, c = D.calc(a);
      const best = D.plan(c, a, D.bestPlan(c, a));
      assert.strictEqual(best.quote, false);   // 表記チェックが見積もりの規模では、仮の料金で比べない
      const all = [pack]; for (let i = 0; i < 16; i++) all.push(D.customPlan(ids.filter((_, j) => i >> j & 1)));
      all.map(p => D.plan(c, a, p)).filter(r => !r.quote).forEach(r => assert.ok(best.netMonth >= r.netMonth));
    }
});

test('bestPlan: 工数が少なければ、マイナスのまま返す（数字をよく見せない）', () => {
  const a = { asp: 0, media: 0, cv: 0, industry: 'ec', approve: 'none', check: 'none', dev: 'none', report: 'view', wage: 3000 }, c = D.calc(a);
  assert.ok(D.plan(c, a, D.bestPlan(c, a)).netMonth < 0);
});
