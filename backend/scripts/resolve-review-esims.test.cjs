'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { normalizeInput, tag } = require('./assign-review-esims.cjs');
const { resolve, validateMap, omissionPositions, privateOutputPath, parseArgs, main } = require('./resolve-review-esims.cjs');
const env = { AIRALO_CLIENT_ID: 'fake-resolve-client', AIRALO_CLIENT_SECRET: 'fake-resolve-secret' };
function fixture() {
  const raw = { version: 1, targetUsername: 'molinus', expectedCount: 10, screenshotStatus: 'Not active',
    iccids: Array.from({ length: 10 }, (_, i) => '8911111111111111' + String(i).padStart(2, '0')) };
  const actual = raw.iccids.map(iccid => iccid.slice(0, 4) + '0' + iccid.slice(4));
  const map = { version: 1, expectedCount: 10, clientIdTag: tag(env.AIRALO_CLIENT_ID),
    candidates: raw.iccids.map((iccid, i) => ({ inputTag: tag(iccid), candidateTag: tag(actual[i]), sourceOrderId: String(500 + i), length: 19 })) };
  const sims = actual.map((iccid, i) => ({ id: 200 + i, iccid, lpa: 'fake.invalid', matching_id: 'FAKE-' + i,
    qrcode: 'LPA:1$fake.invalid$FAKE-' + i, recycled: false,
    order: { id: 500 + i, code: 'FAKE-ORDER-' + i, type: 'sim', status: { slug: 'completed' },
      package_id: 'fake-package', package: 'Fake plan', data: '1 GB', validity: '7', currency: 'USD' } }));
  return { raw, actual, map, sims };
}
function setup(f, mutate = payload => payload) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    const u = new URL(url); calls.push({ url: u, options });
    let payload;
    if (u.pathname.endsWith('/token')) payload = { data: { access_token: 'fake-resolve-token', token_type: 'Bearer' } };
    else if (u.pathname.endsWith('/sims')) {
      const i = f.raw.iccids.findIndex(iccid => iccid.endsWith(u.searchParams.get('filter[iccid]')));
      payload = mutate({ data: [structuredClone(f.sims[i])], meta: { total: 1, last_page: 1 } }, 'list', i);
    } else {
      const i = f.actual.indexOf(u.pathname.split('/').pop());
      payload = mutate({ data: structuredClone(f.sims[i]) }, 'detail', i);
    }
    if (payload instanceof Error) throw payload;
    if (payload?.httpStatus) return { ok: false, status: payload.httpStatus };
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  };
  return { calls, fetchImpl, pause: async () => {} };
}
test('一趟认证20个GET，用API真实19位号生成可导入10卡资料，原文件对象不变', async () => {
  const f = fixture(), s = setup(f), before = JSON.stringify(f.raw);
  const result = await resolve(f.raw, f.map, env, s);
  assert.equal(s.calls.length, 21);
  assert.equal(s.calls.filter(call => call.options.method === 'POST').length, 1);
  assert.ok(s.calls.slice(1).every(call => call.options.method === 'GET' && call.options.redirect === 'error'
    && call.url.origin === 'https://partners-api.airalo.com'));
  assert.deepEqual(result.output.iccids, f.actual);
  assert.equal(normalizeInput(result.output).exports.size, 10);
  assert.equal(result.output.provider.orders.length, 10);
  assert.equal(JSON.stringify(f.raw), before);
  assert.ok(result.summaries.every(row => row.omittedDigit === '0' && row.resolvedLength === 19));
  const report = JSON.stringify(result.summaries);
  for (const value of [...f.actual, ...f.raw.iccids, 'fake-resolve-secret', 'fake-resolve-token', 'FAKE-0']) assert.ok(!report.includes(value));
});
test('仅检查删除一位是否复原，拒绝非插入差异及尾8位改变', () => {
  const f = fixture();
  assert.deepEqual(omissionPositions(f.raw.iccids[0], f.actual[0]), [4]);
  assert.deepEqual(omissionPositions(f.raw.iccids[0], '9' + f.actual[0].slice(1)), []);
  assert.deepEqual(omissionPositions(f.raw.iccids[0], f.raw.iccids[0] + '5'), []);
  assert.deepEqual(omissionPositions(f.raw.iccids[0], Number(f.actual[0])), []);
});
test('输入/映射/账户指纹变化和重复目标在认证前拒绝', async () => {
  for (const mutate of [f => { f.map.clientIdTag = '000000000000'; }, f => { f.map.candidates[0].inputTag = '000000000000'; },
    f => { f.map.candidates[1].candidateTag = f.map.candidates[0].candidateTag; }, f => { f.map.candidates[0].candidateTag = '60c8660b77ca'; },
    f => { f.raw.approvedTransfers = [{ iccid: f.raw.iccids[0], fromOrderId: 1, fromUserId: 9 }]; }]) {
    const f = fixture(); mutate(f); const s = setup(f);
    await assert.rejects(resolve(f.raw, f.map, env, s)); assert.equal(s.calls.length, 0);
  }
});
test('候选不唯一、分页不全及候选hash变化均停止，不取错误详情', async () => {
  for (const mutate of [p => { p.data.push(p.data[0]); return p; }, p => { p.meta.last_page = 2; return p; },
    p => { p.data[0].iccid = '8999999999999999900'; return p; }]) {
    const f = fixture(), s = setup(f, (p, stage) => stage === 'list' ? mutate(p) : p);
    await assert.rejects(resolve(f.raw, f.map, env, s)); assert.equal(s.calls.length, 2);
  }
});
test('原订单不匹配、未completed或两份来源冲突，拒绝整批', async () => {
  for (const mutate of [p => { p.data[0].order.id = 999; return p; }, p => { p.data[0].order.status.slug = 'refunded'; return p; },
    p => { p.data[0].simable = { id: 999 }; return p; }]) {
    const f = fixture(), s = setup(f, (p, stage) => stage === 'list' ? mutate(p) : p);
    await assert.rejects(resolve(f.raw, f.map, env, s));
  }
});
test('详情ICCID、SIM ID、安装码、订单code或回收状态不一致均拒绝', async () => {
  for (const mutate of [p => { p.data.iccid = '8999999999999999999'; return p; }, p => { p.data.id++; return p; },
    p => { p.data.matching_id = 'DIFFERENT'; return p; }, p => { p.data.order.code = 'DIFFERENT'; return p; },
    p => { p.data.recycled = true; return p; }]) {
    const f = fixture(), s = setup(f, (p, stage) => stage === 'detail' ? mutate(p) : p);
    await assert.rejects(resolve(f.raw, f.map, env, s));
  }
});
for (const status of [401, 404, 429]) test('HTTP ' + status + '停止整批，不返回部分修正资料', async () => {
  const f = fixture(), s = setup(f, () => ({ httpStatus: status }));
  await assert.rejects(resolve(f.raw, f.map, env, s), error => error.message.includes('HTTP ' + status));
  assert.equal(s.calls.length, 2);
});
test('网络原始错误中即使含密钥也不会输出', async () => {
  const f = fixture(), s = setup(f, () => Error('PRIVATE-RAW-ERROR-SECRET'));
  await assert.rejects(resolve(f.raw, f.map, env, s), error => !error.message.includes('PRIVATE-RAW-ERROR-SECRET'));
});
function files(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'resolve-review-'));
  const dir = path.join(root, '.tools'); fs.mkdirSync(dir);
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const f = fixture(); const input = path.join(dir, 'input.json'), map = path.join(dir, 'map.json'), output = path.join(dir, 'output.json');
  const config = path.join(root, 'constant.js');
  fs.writeFileSync(input, JSON.stringify(f.raw)); fs.writeFileSync(map, JSON.stringify(f.map));
  fs.writeFileSync(config, 'module.exports=' + JSON.stringify(env));
  return { ...f, root, input, mapFile: map, output, config };
}
test('CLI成功创建私有新JSON，原清单与映射不变，不导入SDK或mysql', async t => {
  const f = files(t), s = setup(f), original = fs.readFileSync(f.input, 'utf8'), originalMap = fs.readFileSync(f.mapFile, 'utf8');
  const oldFetch = globalThis.fetch, oldLog = console.log, logs = [];
  try {
    globalThis.fetch = s.fetchImpl; console.log = text => logs.push(text);
    await main(['--input', f.input, '--candidate-map', f.mapFile, '--output', f.output, '--deps-dir', f.root, '--airalo-config', f.config]);
  } finally { globalThis.fetch = oldFetch; console.log = oldLog; }
  assert.deepEqual(JSON.parse(fs.readFileSync(f.output, 'utf8')).iccids, f.actual);
  assert.equal(fs.readFileSync(f.input, 'utf8'), original); assert.equal(fs.readFileSync(f.mapFile, 'utf8'), originalMap);
  assert.ok(!Object.keys(require.cache).some(p => /[\\/]node_modules[\\/](mysql2|dotenv)|[\\/]config[\\/]database\.js/.test(p)));
  assert.ok(logs.at(-1).includes('未连接数据库、未导入'));
  if (process.platform !== 'win32') assert.equal(fs.statSync(f.output).mode & 0o777, 0o600);
});
test('最后一张失败不创建输出文件，也不修改原JSON', async t => {
  const f = files(t), s = setup(f, (p, stage, i) => i === 9 && stage === 'detail' ? { httpStatus: 404 } : p);
  const oldFetch = globalThis.fetch;
  try {
    globalThis.fetch = s.fetchImpl;
    await assert.rejects(main(['--input', f.input, '--candidate-map', f.mapFile, '--output', f.output, '--deps-dir', f.root, '--airalo-config', f.config]));
  } finally { globalThis.fetch = oldFetch; }
  assert.equal(fs.existsSync(f.output), false);
  assert.deepEqual(JSON.parse(fs.readFileSync(f.input, 'utf8')), f.raw);
});
test('允许本工具scripts同目录输出，拒绝覆盖及任意公开目录；CLI无apply/猜号开关', t => {
  const f = files(t);
  assert.throws(() => privateOutputPath(f.input, f.input, f.mapFile));
  assert.throws(() => privateOutputPath(path.join(f.root, 'public.json'), f.input, f.mapFile));
  const scriptOutput = path.join(__dirname, 'test-resolved-not-created-' + Date.now() + '.json');
  assert.equal(privateOutputPath(scriptOutput, f.input, f.mapFile), scriptOutput);
  fs.writeFileSync(f.output, 'KEEP'); assert.throws(() => privateOutputPath(f.output, f.input, f.mapFile));
  assert.equal(fs.readFileSync(f.output, 'utf8'), 'KEEP');
  assert.throws(() => parseArgs(['--apply'])); assert.throws(() => parseArgs(['--guess-iccid']));
  assert.equal(parseArgs(['--help']).help, true);
  assert.equal(validateMap(f.raw, f.map).size, 10);
});
