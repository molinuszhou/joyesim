'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { diagnose, candidate, selectCandidates, parseArgs } = require('./diagnose-review-airalo.cjs');
const raw = () => ({ version: 1, targetUsername: 'molinus', expectedCount: 10, screenshotStatus: 'Not active',
  iccids: Array.from({ length: 10 }, (_, i) => '8911111111111111' + String(i).padStart(2, '0')) });
const credentials = { AIRALO_CLIENT_ID: 'fake-client', AIRALO_CLIENT_SECRET: 'fake-secret' };
function response(payload, status = 200) { return { status, ok: status >= 200 && status < 300, text: async () => JSON.stringify(payload) }; }
function setup(route) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: new URL(url), options });
    if (url.endsWith('/token')) return response({ data: { access_token: 'fake-bearer-token', token_type: 'Bearer' } });
    return route(new URL(url), options);
  };
  return { calls, fetchImpl, pause: async () => {} };
}
const empty = () => response({ data: [], meta: { last_page: 1, total: 0 } });
test('单次认证，全部10卡均404也继续详情及两种列表查询', async () => {
  const s = setup(url => /\/sims\/\d+$/.test(url.pathname) ? response({}, 404) : empty());
  const report = await diagnose(raw(), credentials, s);
  assert.equal(s.calls.length, 31);
  assert.equal(report.cards.length, 10);
  assert.equal(report.detailExactCount, 0);
  assert.equal(report.databaseConnected, false);
  assert.equal(s.calls.filter(call => call.options.method === 'POST').length, 1);
  for (const call of s.calls.slice(1)) {
    assert.equal(call.options.method, 'GET');
    assert.equal(call.url.origin, 'https://partners-api.airalo.com');
    assert.equal(call.options.redirect, 'error');
    assert.equal(call.options.headers.Authorization, 'Bearer fake-bearer-token');
  }
});
test('过滤是包含匹配，18位输入的20位候选不计作精确匹配', async () => {
  const input = raw();
  const s = setup(url => /\/sims\/\d+$/.test(url.pathname) ? response({}, 404)
    : url.pathname.endsWith('/sims') ? response({ data: [{ iccid: input.iccids[0] + '12', order: { id: 23 } }], meta: { last_page: 1 } }) : empty());
  const report = await diagnose(input, credentials, s);
  assert.equal(report.listExactCount, 0);
  assert.equal(report.cards[0].simList.candidates[0].length, 20);
  assert.equal(report.cards[0].simList.candidates[0].exact, false);
});
test('通过原订单sims精确找到卡，即使详情404也单独显示', async () => {
  const input = raw();
  const s = setup(url => /\/sims\/\d+$/.test(url.pathname) ? response({}, 404)
    : url.pathname.endsWith('/orders') ? response({ data: [{ id: 42, sims: [{ iccid: url.searchParams.get('filter[iccid]') }] }], meta: { last_page: 1 } }) : empty());
  const report = await diagnose(input, credentials, s);
  assert.equal(report.listExactCount, 10);
  assert.equal(report.cards[0].orderList.candidates[0].sourceOrderId, '42');
  assert.equal(s.calls.find(call => call.url.pathname.endsWith('/orders')).url.searchParams.get('include'), 'sims,status');
});
test('使用固定生产URL按page翻页，不跟随供应商返回的其他域链接', async () => {
  const s = setup(url => /\/sims\/\d+$/.test(url.pathname) ? response({}, 404)
    : url.pathname.endsWith('/sims') ? response({ data: [], meta: { last_page: 2 }, links: { next: 'https://evil.invalid/leak' } }) : empty());
  const report = await diagnose(raw(), credentials, s);
  assert.equal(s.calls.length, 41);
  assert.deepEqual(report.cards[0].simList.statuses, [200, 200]);
  assert.ok(s.calls.every(call => call.url.origin === 'https://partners-api.airalo.com'));
});
test('超过分页上限标记不完整，不当作未找到，不做尾号搜索', async () => {
  const s = setup(url => /\/sims\/\d+$/.test(url.pathname) ? response({}, 404)
    : response({ data: [], meta: { last_page: 20, total: 500 } }));
  const report = await diagnose(raw(), credentials, { ...s, suffixSearch: true });
  assert.equal(report.cards[0].simList.complete, false);
  assert.equal(report.cards[0].simList.statuses.length, 3);
  assert.equal(report.cards[0].suffixSimList, undefined);
});
for (const status of [401, 403, 429]) test('HTTP ' + status + '停止后续供应商请求，明确标记未检查的9张', async () => {
  const s = setup(() => response({}, status));
  const report = await diagnose(raw(), credentials, s);
  assert.equal(s.calls.length, 2);
  assert.equal(report.stopped, 'HTTP_' + status);
  assert.equal(report.cards.filter(card => card.skipped).length, 9);
  assert.equal(report.cards[0].simList.complete, false);
});
test('可选尾8位搜索仅提示候选，不改输入、无导入数据', async () => {
  const input = raw(); const before = JSON.stringify(input);
  const s = setup(url => /\/sims\/\d+$/.test(url.pathname) ? response({}, 404)
    : url.pathname.endsWith('/sims') && url.searchParams.get('filter[iccid]').length === 8
      ? response({ data: [{ iccid: '8999999999' + url.searchParams.get('filter[iccid]') }], meta: { last_page: 1 } }) : empty());
  const report = await diagnose(input, credentials, { ...s, suffixSearch: true });
  assert.equal(s.calls.length, 51);
  assert.equal(report.cards[0].suffixSimList.candidates[0].exact, false);
  assert.equal(JSON.stringify(input), before);
  assert.equal(report.provider, undefined);
});
test('输出不含Token、密钥、完整ICCID、二维码或用户信息', async () => {
  const input = raw();
  const s = setup(url => /\/sims\/\d+$/.test(url.pathname) ? response({ data: {
    iccid: url.pathname.split('/').pop(), lpa: 'SECRET-LPA', matching_id: 'SECRET-ACTIVATION',
    qrcode: 'SECRET-QR', order: { id: 31, user: { email: 'private@example.invalid' } } } }) : empty());
  const report = await diagnose(input, credentials, s);
  const text = JSON.stringify(report);
  for (const value of [...input.iccids, 'fake-client', 'fake-secret', 'fake-bearer-token', 'SECRET-LPA', 'SECRET-ACTIVATION', 'SECRET-QR', 'private@example.invalid'])
    assert.ok(!text.includes(value));
  assert.equal(report.detailExactCount, 10);
});
test('无效响应、网络异常不泄露正文，继续其余卡诊断', async () => {
  let count = 0;
  const s = setup(url => {
    if (/\/sims\/\d+$/.test(url.pathname)) { if (count++ === 0) throw Error('private-token-in-error'); return { status: 200, ok: true, text: async () => 'SECRET-INVALID-JSON' }; }
    return empty();
  });
  const report = await diagnose(raw(), credentials, s);
  assert.equal(report.cards[0].detail.error, 'NETWORK_OR_TIMEOUT');
  assert.equal(report.cards[1].detail.error, 'INVALID_JSON_OR_SIZE');
  assert.ok(!JSON.stringify(report).includes('SECRET-INVALID-JSON'));
  assert.equal(report.cards.length, 10);
});
test('数字ICCID拒绝精度不安全转换，候选输出去重', () => {
  assert.equal(candidate({ iccid: 891111111111111100 }, raw().iccids[0]), null);
  const sim = { iccid: raw().iccids[0] };
  assert.equal(selectCandidates([sim, sim], 'sims', sim.iccid).length, 1);
});
test('拒绝apply、env-file及重复参数；支持帮助和显式只读路径', () => {
  assert.throws(() => parseArgs(['--apply']));
  assert.throws(() => parseArgs(['--env-file', 'x']));
  assert.throws(() => parseArgs(['--suffix-search', '--suffix-search']));
  assert.equal(parseArgs(['--help']).help, true);
  assert.equal(parseArgs(['--input', 'a', '--airalo-config', 'b', '--suffix-search']).suffixSearch, true);
});
test('拒绝11张与不完整10张，认证前先验证白名单', async () => {
  const s = setup(() => empty());
  const input = raw(); input.expectedCount = 11; input.iccids.push('891111111111111199');
  await assert.rejects(diagnose(input, credentials, s));
  await assert.rejects(diagnose({ ...raw(), iccids: [] }, credentials, s));
  assert.equal(s.calls.length, 0);
});
