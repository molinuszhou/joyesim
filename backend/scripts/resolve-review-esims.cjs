'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {
  normalizeInput, cleanSim, copyOrder, readInput, readableFile, dependencyRequire,
  providerAuthEnv, requestAiraloToken, tag, ReviewError, SIM_FIELDS, ORDER_COPY
} = require('./assign-review-esims.cjs');
const BASE = 'https://partners-api.airalo.com/v2/';
const pause = () => new Promise(resolve => setTimeout(resolve, 250));
function ensure(ok, message) { if (!ok) throw new ReviewError(message); }
function sourceId(value) {
  ensure((Number.isSafeInteger(value) && value > 0) || (typeof value === 'string' && /^[1-9]\d{0,19}$/.test(value)), '供应商订单/SIM ID无效。');
  return String(value);
}
function parseArgs(args) {
  const options = { depsDir: path.resolve(__dirname, '..') };
  const fields = { '--input': 'input', '--candidate-map': 'candidateMap', '--output': 'output', '--deps-dir': 'depsDir', '--airalo-config': 'airaloConfig' };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]; ensure(!seen.has(arg), '参数不得重复。'); seen.add(arg);
    if (arg === '--help') options.help = true;
    else {
      ensure(fields[arg] && args[i + 1] && !args[i + 1].startsWith('--'), '未知参数或缺少路径；请使用--help。');
      options[fields[arg]] = path.resolve(args[++i]);
    }
  }
  if (!options.help) for (const name of ['input', 'candidateMap', 'output', 'airaloConfig']) ensure(options[name], '须显式指定--input、--candidate-map、--output及--airalo-config。');
  return options;
}
function validateMap(raw, map) {
  const input = normalizeInput(raw);
  ensure(input.expectedCount === 10 && (!input.approvedTransfers || input.approvedTransfers.length === 0)
    && (!input.provider || input.provider.orders.length === 0), '只接受无转移批准、无provider的原始10卡清单。');
  ensure(map?.version === 1 && map.expectedCount === 10 && /^[a-f0-9]{12}$/.test(map.clientIdTag)
    && Array.isArray(map.candidates) && map.candidates.length === 10, '候选映射须为10项去敏诊断证据。');
  const entries = new Map(); const targets = new Set();
  for (const item of map.candidates) {
    ensure(item && Object.keys(item).every(key => ['inputTag', 'candidateTag', 'sourceOrderId', 'length'].includes(key))
      && /^[a-f0-9]{12}$/.test(item.inputTag) && /^[a-f0-9]{12}$/.test(item.candidateTag)
      && item.length === 19 && !entries.has(item.inputTag) && !targets.has(item.candidateTag), '映射标记/长度无效或重复。');
    ensure(item.candidateTag !== '60c8660b77ca' && item.inputTag !== '60c8660b77ca', '不得包含用户9原卡。');
    sourceId(item.sourceOrderId); entries.set(item.inputTag, item); targets.add(item.candidateTag);
  }
  for (const iccid of input.iccids) ensure(iccid.length === 18 && entries.has(tag(iccid)), '映射与本次原始18位清单不一致。');
  return entries;
}
// 只核对差异，不枚举/生成任何候选卡号。完整号码必须来自API响应。
function omissionPositions(original, actual) {
  if (typeof actual !== 'string' || !/^\d{19}$/.test(actual) || actual.length !== original.length + 1
    || !actual.endsWith(original.slice(-8))) return [];
  const positions = [];
  for (let i = 0; i < actual.length; i++) if (actual.slice(0, i) + actual.slice(i + 1) === original) positions.push(i);
  return positions;
}
function source(sim, expected) {
  const order = sim?.order && typeof sim.order === 'object' ? sim.order : sim?.simable;
  ensure(order && order.type === 'sim' && sourceId(order.id) === String(expected), '真实来源订单与诊断证据不一致。');
  if (sim.order && sim.simable) ensure(sourceId(sim.order.id) === sourceId(sim.simable.id), '两份来源订单不一致。');
  const status = typeof order.status === 'object' && order.status ? order.status.slug : order.status;
  ensure(status === 'completed', '原订单没有明确completed状态；停止生成。');
  ensure(typeof order.code === 'string' && order.code.length > 0 && order.code.length <= 255, '缺少真实来源订单code。');
  copyOrder(order, sim.iccid);
  return order;
}
async function resolve(raw, map, env, options = {}) {
  const entries = validateMap(raw, map);
  ensure(typeof env.AIRALO_CLIENT_ID === 'string' && tag(env.AIRALO_CLIENT_ID) === map.clientIdTag, 'Client ID指纹与此前成功诊断不一致。');
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const wait = options.pause || pause;
  const token = await requestAiraloToken(env, fetchImpl);
  async function get(url, label) {
    let response;
    try { response = await fetchImpl(url, { method: 'GET', redirect: 'error',
      headers: { Accept: 'application/json', Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(20000) }); }
    catch (_) { throw new ReviewError(label + '网络失败或超时；未输出原始错误，未生成文件。'); }
    await wait();
    ensure(response?.ok, label + '返回HTTP ' + (Number.isInteger(response?.status) ? response.status : '未知') + '；停止整批，不生成文件。');
    try {
      const text = await response.text(); ensure(Buffer.byteLength(text, 'utf8') <= 4 * 1024 * 1024, '响应过大。');
      return JSON.parse(text);
    } catch (_) { throw new ReviewError(label + '响应无效或过大；未输出正文，未生成文件。'); }
  }
  const iccids = []; const orders = new Map(); const summaries = [];
  for (const original of raw.iccids) {
    const pin = entries.get(tag(original));
    const label = '卡标记 ' + pin.inputTag + ' ';
    const url = new URL('sims', BASE);
    url.searchParams.set('include', 'order,order.status');
    url.searchParams.set('filter[iccid]', original.slice(-8));
    url.searchParams.set('limit', '25'); url.searchParams.set('page', '1');
    const list = await get(url.href, label + '候选列表');
    ensure(Array.isArray(list.data) && list.data.length === 1 && list.meta?.total === 1
      && Number(list.meta.last_page) === 1, label + '候选不唯一或分页不完整；停止。');
    const listed = list.data[0];
    ensure(typeof listed?.iccid === 'string' && listed.iccid.length === pin.length && tag(listed.iccid) === pin.candidateTag,
      label + '实际候选与此前诊断标记不一致。');
    const positions = omissionPositions(original, listed.iccid);
    ensure(positions.length > 0, label + '并非仅漏一位且保留尾8位；不得自动修正。');
    source(listed, pin.sourceOrderId);
    ensure(listed.recycled !== true && !listed.recycled_at, label + '候选已回收。');
    const detailUrl = new URL('sims/' + encodeURIComponent(listed.iccid), BASE);
    detailUrl.searchParams.set('include', 'order,order.status');
    const detail = (await get(detailUrl.href, label + '完整号码详情')).data;
    ensure(detail && detail.iccid === listed.iccid && sourceId(detail.id) === sourceId(listed.id), label + '列表与详情身份不一致。');
    const order = source(detail, pin.sourceOrderId);
    ensure(detail.recycled !== true && !detail.recycled_at && order.code === source(listed, pin.sourceOrderId).code,
      label + '卡片回收状态或来源订单code不一致。');
    for (const key of ['lpa', 'matching_id', 'qrcode']) ensure(detail[key] === listed[key], label + '列表与详情安装资料不一致。');
    const metadata = Object.fromEntries(['id', ...SIM_FIELDS.filter(key => key !== 'airalo_id')].map(key => [key, detail[key] ?? null]));
    cleanSim(null, metadata, detail.iccid);
    const id = sourceId(order.id);
    if (!orders.has(id)) orders.set(id, { ...Object.fromEntries(['id', 'code', ...ORDER_COPY].map(key => [key, order[key] ?? null])), sims: [] });
    const grouped = orders.get(id);
    ensure(grouped.code === order.code && grouped.package_id === order.package_id, label + '同订单资料不一致。');
    grouped.sims.push(metadata); iccids.push(detail.iccid);
    summaries.push({ inputTag: pin.inputTag, resolvedTag: pin.candidateTag, inputLength: original.length,
      resolvedLength: detail.iccid.length, sourceOrderId: id, omittedDigit: listed.iccid[positions[0]],
      omissionPositionsOneBased: positions.map(i => i + 1) });
  }
  const output = { ...raw, iccids, provider: { source: 'airalo-order-export', exportedAt: new Date().toISOString(), orders: [...orders.values()] } };
  const normalized = normalizeInput(output);
  ensure(normalized.exports.size === 10, '完整来源资料数量不符；不生成输出。');
  return { output, summaries };
}
function privateOutputPath(output, input, candidateMap) {
  const filename = path.resolve(output); const parent = path.dirname(filename);
  ensure(filename !== path.resolve(input) && filename !== path.resolve(candidateMap), '禁止覆盖输入或候选映射。');
  ensure((path.basename(parent) === '.tools' || parent === path.resolve(__dirname)) && fs.existsSync(parent) && !fs.lstatSync(parent).isSymbolicLink(), '输出须在已有非符号链接的.tools目录或本工具所在scripts目录；含安装资料，勿公开或提交Git。');
  ensure(!fs.existsSync(filename), '输出文件已存在；不覆盖、不联网，请换新文件名。');
  return filename;
}
async function main(args = process.argv.slice(2)) {
  const options = parseArgs(args);
  if (options.help) {
    console.log('用法：node After-end/scripts/resolve-review-esims.cjs --input .tools/review-esims-10.json --candidate-map .tools/review-candidate-map-10.json --output .tools/review-esims-10-resolved.json --deps-dir After-end --airalo-config After-end/src/config/constant.js\n仅使用固定诊断证据，从API真实响应取完整ICCID，核验漏一位、尾8位、候选标记、原订单和详情。一次认证、只读GET，不连接DB、不下单、不激活、不导入。原JSON保留。所有10张验证成功才创建600权限的新JSON，含真实安装资料，勿公开或提交Git。');
    return;
  }
  ensure(Number(process.versions.node.split('.')[0]) >= 18, '需要Node.js 18+。');
  const input = readInput(options.input);
  const map = JSON.parse(fs.readFileSync(readableFile(options.candidateMap, 'CANDIDATE_MAP'), 'utf8').replace(/^\uFEFF/, ''));
  validateMap(input, map);
  const output = privateOutputPath(options.output, options.input, options.candidateMap);
  const env = providerAuthEnv(options, dependencyRequire(options.depsDir), {});
  const result = await resolve(input, map, env);
  // wx：不覆盖文件/符号链接；整批完成之前不创建任何含真实安装资料的文件。
  fs.writeFileSync(output, JSON.stringify(result.output, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  for (const summary of result.summaries) console.log(JSON.stringify(summary));
  console.log('真实完整号码及原订单核验通过：10张；新私有JSON：' + output + '；未连接数据库、未导入；原清单不变。');
}
module.exports = { parseArgs, validateMap, omissionPositions, privateOutputPath, resolve, main };
if (require.main === module) main().catch(error => {
  console.error(error instanceof ReviewError ? error.message : '修正资料生成失败；未输出凭证、完整卡号或安装资料。');
  process.exitCode = 1;
});
