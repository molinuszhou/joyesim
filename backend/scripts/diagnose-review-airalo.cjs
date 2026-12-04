'use strict';

// 只读供应商诊断：复用认证/清单校验，不加载SDK、mysql2或业务数据库。
const path = require('node:path');
const crypto = require('node:crypto');
const {
  normalizeInput, readInput, dependencyRequire, providerAuthEnv, requestAiraloToken, tag, ReviewError
} = require('./assign-review-esims.cjs');
const BASE = 'https://partners-api.airalo.com/v2/';
const LIMIT = 25;
const MAX_PAGES = 3;
const pause = () => new Promise(resolve => setTimeout(resolve, 250));
function ensure(ok, message) { if (!ok) throw new ReviewError(message); }
function parseArgs(args) {
  const options = { depsDir: path.resolve(__dirname, '..') };
  const fields = { '--input': 'input', '--deps-dir': 'depsDir', '--airalo-config': 'airaloConfig' };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    ensure(!seen.has(arg), '诊断参数不得重复。'); seen.add(arg);
    if (arg === '--help') options.help = true;
    else if (arg === '--suffix-search') options.suffixSearch = true;
    else {
      ensure(fields[arg] && args[i + 1] && !args[i + 1].startsWith('--'), '未知参数或缺少路径；请使用--help。');
      options[fields[arg]] = path.resolve(args[++i]);
    }
  }
  if (!options.help) ensure(options.input && options.airaloConfig, '须显式指定--input和可信--airalo-config constant.js。');
  return options;
}
function candidate(sim, requested, orderId) {
  if (!sim || typeof sim.iccid !== 'string' || !/^\d{18,22}$/.test(sim.iccid)) return null;
  const result = { cardTag: tag(sim.iccid), length: sim.iccid.length, tail4: sim.iccid.slice(-4), exact: sim.iccid === requested };
  const source = orderId ?? sim.order?.id ?? sim.simable?.id;
  if ((Number.isSafeInteger(source) && source > 0) || (typeof source === 'string' && /^[1-9]\d{0,19}$/.test(source)))
    result.sourceOrderId = String(source);
  return result;
}
function selectCandidates(items, endpoint, requested) {
  const found = [];
  for (const item of items) {
    if (endpoint === 'sims') { const result = candidate(item, requested); if (result) found.push(result); }
    else for (const sim of Array.isArray(item?.sims) ? item.sims : []) {
      const result = candidate(sim, requested, item.id); if (result) found.push(result);
    }
  }
  const unique = new Map();
  for (const item of found) unique.set(item.cardTag + ':' + (item.sourceOrderId || ''), item);
  return [...unique.values()];
}
async function diagnose(raw, authEnv, options = {}) {
  const input = normalizeInput(raw);
  ensure(input.expectedCount === 10, '本工具只核查排除用户9原卡后的10张清单，不更改任何归属。');
  ensure(!input.provider || input.provider.orders.length === 0, '请使用原始10卡清单，而非含安装资料的provider导出。');
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const wait = options.pause || pause;
  const token = await requestAiraloToken(authEnv, fetchImpl);
  let stopped = null;
  const report = {
    version: 1, mode: 'provider-read-only', authenticated: true, databaseConnected: false,
    suffixSearch: !!options.suffixSearch, maxPagesPerFilter: MAX_PAGES, cards: []
  };
  async function get(url) {
    if (stopped) return { status: null, error: 'STOPPED_' + stopped };
    let response;
    try {
      response = await fetchImpl(url, { method: 'GET', redirect: 'error',
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + token },
        signal: AbortSignal.timeout(20000) });
    } catch (_) { await wait(); return { status: null, error: 'NETWORK_OR_TIMEOUT' }; }
    await wait();
    const status = Number.isInteger(response?.status) ? response.status : null;
    if ([401, 403, 429].includes(status)) stopped = 'HTTP_' + status;
    if (!response?.ok) return { status, error: 'HTTP_ERROR' };
    try {
      const text = await response.text();
      ensure(Buffer.byteLength(text, 'utf8') <= 4 * 1024 * 1024, '响应过大。');
      return { status, payload: JSON.parse(text) };
    } catch (_) { return { status, error: 'INVALID_JSON_OR_SIZE' }; }
  }
  async function list(endpoint, filter, requested) {
    const results = [];
    const statuses = [];
    let complete = true;
    let total = null;
    let error = null;
    let returnedRows = 0;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = new URL(endpoint, BASE);
      url.searchParams.set('include', endpoint === 'sims' ? 'order,order.status' : 'sims,status');
      url.searchParams.set('filter[iccid]', filter);
      url.searchParams.set('limit', String(LIMIT));
      url.searchParams.set('page', String(page));
      const response = await get(url.href);
      statuses.push(response.status);
      if (response.error || !Array.isArray(response.payload?.data)) {
        error = response.error || 'INVALID_LIST_SHAPE'; complete = false; break;
      }
      const payload = response.payload;
      returnedRows += payload.data.length;
      results.push(...selectCandidates(payload.data, endpoint, requested));
      if (Number.isSafeInteger(payload.meta?.total) && payload.meta.total >= 0) total = payload.meta.total;
      const last = Number(payload.meta?.last_page);
      if (Number.isSafeInteger(last) && last >= 1) {
        if (page >= last) break;
        if (page === MAX_PAGES) complete = false;
      } else if (payload.links && Object.hasOwn(payload.links, 'next')) {
        if (!payload.links.next) break;
        if (page === MAX_PAGES) complete = false;
      } else {
        // 无分页元数据时，满页不能当作完整结果；不信任供应商返回的链接跳转。
        if (payload.data.length < LIMIT) break;
        if (page === MAX_PAGES) complete = false;
      }
    }
    const unique = [...new Map(results.map(item => [item.cardTag + ':' + (item.sourceOrderId || ''), item])).values()];
    return { statuses, complete, returnedRows, total, exactCount: unique.filter(item => item.exact).length,
      candidates: unique.slice(0, 75), candidatesTruncated: unique.length > 75, ...(error ? { error } : {}) };
  }
  for (const iccid of input.iccids) {
    const row = { cardTag: tag(iccid), inputLength: iccid.length, tail4: iccid.slice(-4) };
    if (stopped) { row.skipped = stopped; report.cards.push(row); continue; }
    const url = new URL('sims/' + encodeURIComponent(iccid), BASE);
    url.searchParams.set('include', 'order,order.status');
    const detail = await get(url.href);
    row.detail = { status: detail.status };
    if (detail.error) row.detail.error = detail.error;
    else {
      const sim = candidate(detail.payload?.data, iccid);
      row.detail.exact = !!sim?.exact;
      if (sim) row.detail.candidate = sim;
    }
    row.simList = await list('sims', iccid, iccid);
    row.orderList = await list('orders', iccid, iccid);
    if (options.suffixSearch && !stopped && detail.status === 404
      && row.simList.complete && row.orderList.complete
      && row.simList.exactCount === 0 && row.orderList.exactCount === 0) {
      // 仅提示候选，不认为尾号唯一、不补位、不替换白名单、不执行导入。
      row.suffixSimList = await list('sims', iccid.slice(-8), iccid);
      row.suffixOrderList = await list('orders', iccid.slice(-8), iccid);
    }
    report.cards.push(row);
    if (options.onCard) options.onCard(row);
  }
  report.stopped = stopped;
  report.detailExactCount = report.cards.filter(row => row.detail?.exact).length;
  report.listExactCount = report.cards.filter(row => row.simList?.exactCount > 0 || row.orderList?.exactCount > 0).length;
  return report;
}
async function main(args = process.argv.slice(2)) {
  const options = parseArgs(args);
  if (options.help) {
    console.log('用法：node After-end/scripts/diagnose-review-airalo.cjs --input .tools/review-esims-10.json --deps-dir After-end --airalo-config After-end/src/config/constant.js [--suffix-search]\n需要Node.js 18+。只POST一次令牌认证，随后GET详情/SIM列表/订单列表。不加载mysql2、不读取DB环境、不连接数据库，不下单/激活/充值/导入，不保存Token或安装资料。输出仅卡标记、长度、尾4位、原供应商订单ID与HTTP状态。\n--suffix-search仅在详情404且列表未找到完整匹配时，用尾8位筛选提示候选；不自动映射或修改卡号。每个筛选最多3页，每页25条；不完整结果会标记complete=false。401/403/429会停止后续请求，404不阻断其余卡。');
    return;
  }
  ensure(Number(process.versions.node.split('.')[0]) >= 18, '需要Node.js 18或更高版本。');
  const input = readInput(options.input);
  normalizeInput(input);
  const dependency = dependencyRequire(options.depsDir);
  // 清空环境凭据选项，由明确constant.js提供；不读取DB_CONFIG或.env。
  const env = providerAuthEnv(options, dependency, {});
  console.log('配置路径：' + options.airaloConfig);
  console.log('Client ID去敏指纹：' + crypto.createHash('sha256').update(env.AIRALO_CLIENT_ID).digest('hex').slice(0, 12));
  console.log('开始供应商只读核查；不连接数据库，不导入卡片。');
  const report = await diagnose(input, env, { ...options, onCard: row => console.log(JSON.stringify(row)) });
  console.log('核查结束：' + JSON.stringify({ authenticated: report.authenticated, expectedCount: 10,
    detailExactCount: report.detailExactCount, listExactCount: report.listExactCount,
    skippedCount: report.cards.filter(row => row.skipped).length, stopped: report.stopped, databaseConnected: false }));
}
module.exports = { parseArgs, candidate, selectCandidates, diagnose, main };
if (require.main === module) main().catch(error => {
  console.error(error instanceof ReviewError ? error.message : '只读诊断失败；未输出供应商响应、凭证或安装资料。');
  process.exitCode = 1;
});
