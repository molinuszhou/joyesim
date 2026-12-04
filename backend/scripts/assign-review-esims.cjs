'use strict';

// 独立运维脚本：不得导入业务 database.js / Airalo SDK，避免启动副作用。
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');
const ROOT = path.resolve(__dirname, '../..');
const COUNT = 11;
const TARGET = 'molinus';
const READ_ONLY_CONNECTIONS = new WeakSet();
const MAX_INPUT_BYTES = 4 * 1024 * 1024;
const SIM_FIELDS = ['airalo_id', 'iccid', 'lpa', 'imsis', 'matching_id', 'qrcode',
  'qrcode_url', 'airalo_code', 'apn_type', 'apn_value', 'is_roaming',
  'confirmation_code', 'apn', 'msisdn', 'direct_apple_installation_url'];
const REFRESHABLE_URLS = ['qrcode_url', 'direct_apple_installation_url'];
const ORDER_COPY = ['package_id', 'currency', 'type', 'esim_type', 'validity',
  'package', 'data', 'manual_installation', 'qrcode_installation',
  'installation_guides', 'text', 'voice', 'net_price', 'brand_settings_name',
  'operator_title_snapshot', 'operator_image_snapshot'];
const REQUIRED = {
  users: ['id', 'username', 'email', 'status'],
  orders: ['id', 'user_id', 'code', 'airalo_id', 'quantity', 'description',
    'status', 'is_archived', 'price', 'package_id', 'package', 'data',
    'validity', 'currency', 'type', 'created_at'],
  sims: ['id', 'order_id', ...SIM_FIELDS],
  sim_topups: ['id', 'user_id', 'iccid', 'status']
};
const SAFE_IDENTIFIER = /^[a-zA-Z0-9_]+$/;
class ReviewError extends Error {}
function fail(message) { throw new ReviewError(message); }
function assert(ok, message) { if (!ok) fail(message); }
function tag(iccid) { return crypto.createHash('sha256').update(iccid).digest('hex').slice(0, 12); }
function ident(value) {
  assert(SAFE_IDENTIFIER.test(value), '发现无法安全处理的表/字段名，请由DBA审查。');
  return '`' + value + '`';
}
function plain(value) { return value && typeof value === 'object' && !Array.isArray(value); }
function exactKeys(value, allowed, label) {
  assert(plain(value), label + ' 必须为JSON对象。');
  assert(Object.keys(value).every(key => allowed.includes(key)), label + ' 含未支持的字段。');
}
function string(value, label, max = 1024, required = true) {
  if (!required && (value === null || value === undefined)) return null;
  assert(typeof value === 'string' && value.length <= max && (!required || value.length > 0)
    && !value.includes('\0'), label + ' 必须为有效字符串；不得把长编号作为JSON数字。');
  return value;
}
function id(value, label) {
  assert((typeof value === 'string' && /^[1-9]\d{0,19}$/.test(value))
    || (Number.isSafeInteger(value) && value > 0), label + ' 必须为安全正整数或十进制字符串。');
  return String(value);
}
function sameId(a, b) { return String(a) === String(b); }
function date(value, label) {
  string(value, label, 64);
  assert(/^\d{4}-\d\d-\d\dT/.test(value) && Number.isFinite(Date.parse(value))
    && Date.parse(value) <= Date.now() + 60000, label + ' 必须为非未来的ISO时间。');
}
function normalizeInput(input) {
  exactKeys(input, ['version', 'targetUsername', 'expectedCount', 'screenshotStatus',
    'iccids', 'approvedTransfers', 'provider'], '输入');
  assert(input.version === 1 && [COUNT - 1, COUNT].includes(input.expectedCount) && input.targetUsername === TARGET,
    '仅支持version=1、expectedCount=10或11、targetUsername=molinus。');
  assert(input.screenshotStatus === 'Not active', '必须保留截图状态声明 Not active（不是实时证明）。');
  assert(Array.isArray(input.iccids) && input.iccids.length === input.expectedCount,
    'ICCID白名单数量须与expectedCount严格相同；排除1张后须同时将expectedCount改为10。');
  const seen = new Set();
  for (const value of input.iccids) {
    assert(typeof value === 'string' && /^\d{18,22}$/.test(value), 'ICCID必须为18至22位数字字符串。');
    assert(!seen.has(value), 'ICCID白名单不能重复。');
    seen.add(value);
  }
  const approvals = new Map();
  assert(input.approvedTransfers === undefined || Array.isArray(input.approvedTransfers), 'approvedTransfers必须为数组。');
  for (const approval of input.approvedTransfers || []) {
    exactKeys(approval, ['iccid', 'fromOrderId', 'fromUserId'], '逐卡转移批准');
    assert(seen.has(approval.iccid) && !approvals.has(approval.iccid), '转移批准必须为不重复的白名单ICCID。');
    approvals.set(approval.iccid, { fromOrderId: id(approval.fromOrderId, 'fromOrderId'),
      fromUserId: id(approval.fromUserId, 'fromUserId') });
  }
  const exports = new Map();
  const providerSimIds = new Set();
  let provenance = null;
  if (input.provider !== undefined) {
    exactKeys(input.provider, ['source', 'exportedAt', 'orders'], 'provider');
    assert(input.provider.source === 'airalo-order-export', '只接受真实Airalo订单原始响应导出。');
    date(input.provider.exportedAt, 'provider.exportedAt');
    assert(Array.isArray(input.provider.orders) && input.provider.orders.length <= COUNT, '订单导出最多11项。');
    provenance = { source: input.provider.source, exportedAt: input.provider.exportedAt };
    const orderIds = new Set();
    for (const order of input.provider.orders) {
      assert(plain(order), '导出订单必须为对象。');
      const orderId = id(order.id, 'Airalo订单id');
      assert(!orderIds.has(orderId), 'Airalo导出订单id不能重复。');
      orderIds.add(orderId);
      string(order.code, 'Airalo订单code', 255);
      assert(Array.isArray(order.sims) && order.sims.length > 0 && order.sims.length <= 100,
        '导出订单必须含原始sims数组（最多100张）；不要只导出套餐历史。');
      for (const sim of order.sims) {
        assert(plain(sim) && typeof sim.iccid === 'string', '导出SIM.iccid必须为字符串。');
        if (!seen.has(sim.iccid)) continue; // 同订单其他卡不写入、不搬移。
        assert(!exports.has(sim.iccid), '同一ICCID在导出中重复。');
        const simId = id(sim.id, 'Airalo SIM id');
        assert(!providerSimIds.has(simId), 'Airalo SIM id在不同ICCID间重复，需核验导出。');
        providerSimIds.add(simId);
        exports.set(sim.iccid, { order, sim, provenance });
      }
    }
  }
  return { ...input, approvals, exports, provenance };
}
function jsonValue(value, label) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    try { JSON.parse(value); } catch { fail(label + ' 必须为有效JSON；否则客户端JSON.parse会失败。'); }
    return value;
  }
  assert(typeof value === 'object', label + ' 必须为JSON对象/数组或JSON字符串。');
  return JSON.stringify(value);
}
function cleanSim(row, exported, iccid) {
  assert(row || exported, '卡标记 ' + tag(iccid) + ' 本地不存在，缺少真实airalo_id及安装资料；请提供Airalo SIM+订单导出。');
  const result = {};
  for (const key of SIM_FIELDS) {
    let stored = row ? row[key] : null;
    let supplied = exported ? exported[key === 'airalo_id' ? 'id' : key] : null;
    if (key === 'apn') {
      stored = jsonValue(stored, 'sims.apn'); supplied = jsonValue(supplied, '导出apn');
    }
    if (key === 'imsis' && Array.isArray(supplied)) supplied = JSON.stringify(supplied);
    if (key === 'is_roaming') {
      for (const v of [stored, supplied]) assert(v == null || [0, 1, false, true].includes(v), 'is_roaming必须为布尔值或0/1。');
      if (stored != null) stored = Number(stored);
      if (supplied != null) supplied = Number(supplied);
    }
    if (REFRESHABLE_URLS.includes(key) && supplied) {
      assert(typeof supplied === 'string' && /^https:\/\//i.test(supplied), '供应商安装URL须为HTTPS。');
      result[key] = supplied; // 签名URL可随时间更新；真实ICCID/LPA/matching_id仍必须全部匹配。
      continue;
    }
    if (stored !== null && stored !== undefined && stored !== '' && supplied != null && supplied !== '') {
      let equal = String(stored) === String(supplied);
      if (key === 'apn') equal = canonicalJson(stored) === canonicalJson(supplied);
      assert(equal, '卡标记 ' + tag(iccid) + ' 的导出与本地 ' + key + ' 冲突，请核验来源，未覆盖。');
    }
    result[key] = stored !== null && stored !== undefined && stored !== '' ? stored : (supplied ?? null);
  }
  assert(result.iccid === iccid, 'ICCID来源不一致。');
  id(result.airalo_id, '卡标记 ' + tag(iccid) + ' 缺少真实airalo_id；请提供Airalo SIM+订单导出');
  for (const key of ['lpa', 'matching_id', 'qrcode']) {
    string(result[key], '卡标记 ' + tag(iccid) + ' 缺少真实 ' + key + '；请提供完整Airalo SIM导出', 16384);
  }
  assert(/^LPA:1\$[^$\s]+\$[^$\s]+(?:\$[^$]*)?$/i.test(result.qrcode),
    '卡标记 ' + tag(iccid) + ' qrcode不是有效LPA安装字符串；不可生成或猜测。');
  const qr = result.qrcode.split('$');
  assert(qr[1] === result.lpa && qr[2] === result.matching_id,
    '卡标记 ' + tag(iccid) + ' 的二维码、LPA和matching_id不一致。');
  return result;
}
function canonicalJson(value) {
  const sort = v => Array.isArray(v) ? v.map(sort) : plain(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v;
  return JSON.stringify(sort(JSON.parse(value)));
}
function copyOrder(source, iccid) {
  assert(source, '卡标记 ' + tag(iccid) + ' 本地不存在且缺少真实Airalo订单导出。');
  const result = {};
  for (const key of ORDER_COPY) {
    result[key] = source[key] ?? null;
    if (key === 'installation_guides') result[key] = jsonValue(result[key], key);
    if (['text', 'voice'].includes(key) && result[key] != null) result[key] = String(result[key]);
  }
  for (const key of ['package_id', 'package', 'data', 'currency', 'type']) {
    string(result[key], '卡标记 ' + tag(iccid) + ' 缺少真实订单 ' + key, 4096);
  }
  assert(result.type === 'sim', '只能关联真实SIM订单，不接受topup订单。');
  assert(/^[A-Z]{3}$/.test(result.currency), '真实订单currency必须为三位大写货币码。');
  assert((Number.isSafeInteger(result.validity) && result.validity >= 0)
    || (typeof result.validity === 'string' && /^\d{1,5}$/.test(result.validity)), '真实订单validity必须为非负整数天数。');
  return result;
}
async function rows(conn, sql, params = []) {
  // MySQL只读事务不能使用排他锁；dry-run仍使用SERIALIZABLE一致性快照。
  if (READ_ONLY_CONNECTIONS.has(conn)) sql = sql.replace(/\s+FOR UPDATE\b/gi, '');
  const [result] = await conn.execute(sql, params); return result;
}
async function preflight(conn, maxIccidLength = 22) {
  const columns = await rows(conn, `SELECT TABLE_NAME AS t, COLUMN_NAME AS c, DATA_TYPE AS type,
    COLUMN_TYPE AS fullType, IS_NULLABLE AS nullable, COLUMN_DEFAULT AS def,
    EXTRA AS extra, CHARACTER_MAXIMUM_LENGTH AS maxLen, NUMERIC_PRECISION AS prec,
    NUMERIC_SCALE AS scale FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()`);
  const tables = new Map();
  for (const column of columns) {
    ident(column.t); ident(column.c);
    if (!tables.has(column.t)) tables.set(column.t, new Map());
    tables.get(column.t).set(column.c, column);
  }
  for (const [table, required] of Object.entries(REQUIRED)) {
    assert(tables.has(table), 'schema预检缺表 ' + table + '；请DBA核对实际迁移，脚本不会创建表。');
    for (const column of required) assert(tables.get(table).has(column), 'schema预检缺字段 ' + table + '.' + column);
  }
  for (const table of ['sims', 'sim_topups']) {
    const col = tables.get(table).get('iccid');
    assert(['varchar', 'char'].includes(col.type) && Number(col.maxLen) >= maxIccidLength,
      table + '.iccid须为可保存白名单最长卡号（' + maxIccidLength + '位）的字符字段，不接受数值列。');
  }
  const engines = await rows(conn, `SELECT TABLE_NAME AS t, ENGINE AS engine FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE()`);
  const relevant = new Set(Object.keys(REQUIRED));
  for (const [table, cols] of tables) {
    if (['order_id', 'sim_id', 'iccid', 'sim_iccid', 'topup_id'].some(c => cols.has(c))) relevant.add(table);
  }
  for (const table of relevant) assert(engines.some(e => e.t === table && e.engine === 'InnoDB'),
    '相关表 ' + table + ' 非InnoDB；不能保证事务与锁安全。');
  const triggers = await rows(conn, `SELECT EVENT_OBJECT_TABLE AS t FROM information_schema.TRIGGERS
    WHERE TRIGGER_SCHEMA = DATABASE() AND EVENT_OBJECT_TABLE IN ('orders', 'sims')`);
  assert(triggers.length === 0, 'orders/sims存在触发器，请DBA确认没有支付/归属副作用后另行适配。');
  const fks = await rows(conn, `SELECT TABLE_NAME AS t, COLUMN_NAME AS c, REFERENCED_TABLE_NAME AS rt,
    REFERENCED_COLUMN_NAME AS rc FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL`);
  for (const fk of fks) {
    if (['sims', 'orders', 'sim_topups'].includes(fk.rt)) {
      assert(tables.has(fk.t) && tables.get(fk.t).has(fk.c), '无法核验关联外键。');
      assert(engines.some(e => e.t === fk.t && e.engine === 'InnoDB'), '外键关联表 ' + fk.t + ' 非InnoDB。');
    }
  }
  assert(fks.some(f => f.t === 'sims' && f.c === 'order_id' && f.rt === 'orders' && f.rc === 'id')
    && fks.some(f => f.t === 'orders' && f.c === 'user_id' && f.rt === 'users' && f.rc === 'id'),
    '必须存在sims.order_id→orders.id→users.id外键；缺失时请DBA审查迁移后再运行。');
  const indexes = await rows(conn, `SELECT TABLE_NAME AS t, INDEX_NAME AS n, NON_UNIQUE AS nonUnique,
    COLUMN_NAME AS c, SUB_PART AS prefixLen FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sims'`);
  const unique = new Map();
  for (const i of indexes.filter(i => Number(i.nonUnique) === 0)) {
    if (!unique.has(i.n)) unique.set(i.n, []);
    unique.get(i.n).push(i);
  }
  assert([...unique.values()].some(i => i.length === 1 && i[0].c === 'iccid' && i[0].prefixLen == null),
    'sims.iccid需要完整唯一索引以防并发重复；脚本不会执行DDL，请DBA先排查重复并迁移。');
  return { tables, fks };
}
function validateValues(schema, table, values, insert = false) {
  const columns = schema.tables.get(table);
  for (const [key, value] of Object.entries(values)) {
    assert(columns.has(key), 'schema缺少写入字段 ' + table + '.' + key);
    const col = columns.get(key);
    if (value === null || value === undefined) {
      assert(col.nullable === 'YES', table + '.' + key + ' 不可空；需真实源数据或DBA适配。');
      continue;
    }
    if (['char', 'varchar', 'text', 'mediumtext', 'longtext', 'tinytext', 'json', 'enum'].includes(col.type)) {
      assert(typeof value === 'string' && !value.includes('\0'), table + '.' + key + ' 必须为字符串。');
      if (col.maxLen != null) assert([...value].length <= Number(col.maxLen), table + '.' + key + ' 超过实际列长度。');
      if (col.type === 'json') jsonValue(value, table + '.' + key);
      if (col.type === 'enum') assert(col.fullType.includes("'" + value.replace(/'/g, "''") + "'"), table + '.' + key + ' 不在枚举中。');
    } else if (['tinyint', 'smallint', 'mediumint', 'int', 'bigint', 'decimal', 'float', 'double'].includes(col.type)) {
      assert((typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value)),
        table + '.' + key + ' 必须为数值（长编号须字符串）。');
      if (col.fullType.includes('unsigned')) assert(!String(value).startsWith('-'), table + '.' + key + ' 不允许负数。');
      const integerBits = { tinyint: 8n, smallint: 16n, mediumint: 24n, int: 32n, bigint: 64n };
      if (integerBits[col.type]) {
        assert(/^-?\d+$/.test(String(value)) && (typeof value !== 'number' || Number.isSafeInteger(value)), table + '.' + key + ' 必须为安全整数。');
        const bits = integerBits[col.type], unsigned = col.fullType.includes('unsigned');
        const low = unsigned ? 0n : -(1n << (bits - 1n));
        const high = unsigned ? (1n << bits) - 1n : (1n << (bits - 1n)) - 1n;
        assert(BigInt(value) >= low && BigInt(value) <= high, table + '.' + key + ' 超过实际整数列范围。');
      }
      if (col.prec != null) {
        const parts = String(value).replace(/^-/, '').split('.');
        assert(parts[0].replace(/^0+/, '').length <= Number(col.prec) - Number(col.scale || 0)
          && (parts[1] || '').length <= Number(col.scale || 0), table + '.' + key + ' 超过数值列精度。');
      }
    } else fail('不支持写入列类型 ' + table + '.' + key + '，请DBA适配。');
  }
  if (insert) {
    for (const [key, col] of columns) {
      if (col.nullable === 'NO' && col.def === null && !/auto_increment|GENERATED/i.test(col.extra || '')) {
        assert(Object.hasOwn(values, key), 'schema存在未提供且无默认值的必填字段 ' + table + '.' + key);
      }
    }
  }
}
function nonEmpty(row, key) { return row && row[key] !== null && row[key] !== undefined && row[key] !== ''; }
async function auditRelations(conn, schema, iccid, sim, source, targetId, splitting) {
  const summary = [];
  for (const [table, cols] of schema.tables) {
    if (['users', 'orders', 'sims'].includes(table)) continue;
    const clauses = [], params = [];
    for (const key of ['iccid', 'sim_iccid']) if (cols.has(key)) { clauses.push(ident(key) + ' = ?'); params.push(iccid); }
    if (source && cols.has('order_id')) { clauses.push('`order_id` = ?'); params.push(source.id); }
    if (sim && cols.has('sim_id')) { clauses.push('`sim_id` = ?'); params.push(sim.id); }
    for (const fk of schema.fks.filter(f => f.t === table && f.rt === 'sims')) {
      assert(fk.rc === 'id' || fk.rc === 'iccid', '发现未支持的SIM外键，请DBA人工核验。');
      if (sim && !['sim_id', 'iccid', 'sim_iccid'].includes(fk.c)) {
        clauses.push(ident(fk.c) + ' = ?'); params.push(sim[fk.rc]);
      }
    }
    for (const fk of schema.fks.filter(f => f.t === table && f.rt === 'orders')) {
      assert(fk.rc === 'id', '发现未支持的订单外键，请DBA人工核验。');
      if (source && fk.c !== 'order_id') { clauses.push(ident(fk.c) + ' = ?'); params.push(source.id); }
    }
    if (!clauses.length) continue;
    const selected = ['id', 'user_id', 'order_id', 'sim_id', 'status', 'iccid', 'sim_iccid'].filter(k => cols.has(k));
    // 不读取收据、密码、令牌、二维码或任意支付凭证。
    const related = await rows(conn, `SELECT ${selected.length ? selected.map(ident).join(', ') : '1 AS present'}
      FROM ${ident(table)} WHERE ${clauses.join(' OR ')} LIMIT 1001 FOR UPDATE`, params);
    assert(related.length <= 1000, '关联记录过多，需DBA离线审查 ' + table);
    if (related.length) summary.push({ table, count: related.length });
    for (const record of related) {
      const direct = record.iccid === iccid || record.sim_iccid === iccid
        || (sim && record.sim_id != null && sameId(record.sim_id, sim.id));
      if (table === 'sim_topups') {
        assert(record.user_id != null && sameId(record.user_id, targetId),
          '卡标记 ' + tag(iccid) + ' 有他人充值记录；即使--allow-transfer也不转移，需先审查支付与归属。');
      } else if (direct || schema.fks.some(f => f.t === table && f.rt === 'sims')) {
        assert(!cols.has('user_id') || (record.user_id != null && sameId(record.user_id, targetId)),
          '卡标记 ' + tag(iccid) + ' 关联表 ' + table + ' 有其他归属，需人工核验。');
        assert(!splitting || table === 'package_history',
          '卡标记 ' + tag(iccid) + ' 关联表 ' + table + ' 直接引用SIM；拆分可能影响支付，已停止。');
      }
      // order_id关联的旧支付/订单审计仅统计并保留，绝不迁移或伪造。
    }
  }
  return summary;
}
function makeOrderValues(schema, targetId, iccid, source, provider) {
  const copy = copyOrder(provider ? provider.order : source, iccid);
  const marker = {
    kind: 'joyesim-google-review-v1', complimentary: true, chargedPrice: 0,
    sourceLocalOrderId: source ? String(source.id) : null,
    sourceLocalUserId: source ? String(source.user_id) : null,
    sourceAiraloOrderId: provider ? String(provider.order.id) : (source.airalo_id == null ? null : String(source.airalo_id)),
    sourceAiraloOrderCode: provider ? provider.order.code : source.code,
    exportTime: provider ? provider.provenance.exportedAt : null
  };
  assert(marker.sourceAiraloOrderId && marker.sourceAiraloOrderCode,
    '卡标记 ' + tag(iccid) + ' 缺少真实来源订单id/code；不能凭空创建审核订单。');
  const values = Object.fromEntries(Object.entries(copy).filter(([key, value]) =>
    schema.tables.get('orders').has(key) && (value !== null || schema.tables.get('orders').get(key).nullable === 'YES')));
  Object.assign(values, { user_id: targetId, quantity: 1, code: 'JR-' + crypto.createHash('sha256')
    .update('v1:' + targetId + ':' + iccid).digest('hex').slice(0, 24), airalo_id: null,
    description: JSON.stringify(marker), status: 'completed', is_archived: 0, price: 0 });
  if (schema.tables.get('orders').has('is_first_order')) values.is_first_order = 0;
  validateValues(schema, 'orders', values, true);
  return values;
}
async function insert(conn, table, values) {
  const keys = Object.keys(values);
  return rows(conn, `INSERT INTO ${ident(table)} (${keys.map(ident).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, Object.values(values));
}
async function updateSim(conn, simId, oldOrderId, values) {
  const keys = Object.keys(values);
  const result = await rows(conn, `UPDATE sims SET ${keys.map(k => ident(k) + ' = ?').join(', ')} WHERE id = ? AND order_id = ?`,
    [...Object.values(values), simId, oldOrderId]);
  assert(result.affectedRows === 1, 'SIM并发变更或写入失败，整个事务已停止。');
}
async function associate(conn, rawInput, options = {}, saveReport = async () => {}) {
  const input = normalizeInput(rawInput);
  assert(!options.fetch, '--fetch必须在连接数据库/开始事务之前完成，禁止在关联事务内发起供应商请求。');
  let locked = false, transaction = false, committed = false, commitAttempted = false;
  let phase = 'LOCK';
  const report = { version: 1, timestamp: new Date().toISOString(), mode: options.apply ? 'apply' : 'dry-run',
    state: 'preflight', targetUsername: TARGET, expectedCount: input.expectedCount, cards: [],
    warnings: ['Not active仅为截图快照，未查询实时状态。', '不激活、不下单、不充值、不迁移供应商账号、不创建支付。',
      '本报告不含安装码；它不是完整数据库备份。执行前需DBA做受保护备份。'] };
  try {
    const lock = await rows(conn, 'SELECT GET_LOCK(?, 0) AS acquired', ['joyesim-review-esims-v1']);
    assert(Number(lock[0].acquired) === 1, '另一审核关联任务正在运行，请稍后再试。');
    locked = true;
    phase = 'SCHEMA_CHECK';
    const schema = await preflight(conn, Math.max(...input.iccids.map(value => value.length)));
    phase = 'TRANSACTION_BEGIN';
    // 固定事务控制语句走文本协议；START TRANSACTION不能通过预处理协议执行。
    // 不做execute失败后的通用降级，卡号查询及DML仍统一使用参数化execute。
    await conn.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
    if (options.apply) await conn.beginTransaction();
    else await conn.query('START TRANSACTION READ ONLY');
    if (!options.apply) READ_ONLY_CONNECTIONS.add(conn);
    transaction = true;
    phase = 'ASSOCIATION_VALIDATE';
    // 精确用户名及所有同名行（包括停用行）一起检查；不读取用户密码/token。
    const users = await rows(conn, 'SELECT id, username, email, status FROM users WHERE username = ? FOR UPDATE', [TARGET]);
    assert(users.length === 1 && users[0].username === TARGET && Number(users[0].status) === 1,
      '必须先注册且仅存在一个精确用户名molinus的active账户；停用、重名或大小写不同均停止。');
    const target = users[0];
    assert(typeof target.email === 'string' && target.email.includes('@'), '目标账户须有有效注册邮箱；审核登录为邮箱+密码。');
    report.targetUserId = String(target.id);
    const plans = [];
    for (const iccid of input.iccids) {
      const existing = await rows(conn, 'SELECT ' + ['id', 'order_id', ...SIM_FIELDS].map(ident).join(', ') + ' FROM sims WHERE iccid = ? FOR UPDATE', [iccid]);
      assert(existing.length <= 1, '卡标记 ' + tag(iccid) + ' 本地存在重复SIM行，全部停止。');
      const sim = existing[0] || null;
      const exported = input.exports.get(iccid) || null;
      let source = null;
      if (sim) {
        const sourceColumns = [...new Set([...REQUIRED.orders, ...ORDER_COPY])].filter(k => schema.tables.get('orders').has(k));
        const orders = await rows(conn, 'SELECT ' + sourceColumns.map(ident).join(', ') + ' FROM orders WHERE id = ? FOR UPDATE', [sim.order_id]);
        assert(orders.length === 1 && orders[0].user_id != null, '卡标记 ' + tag(iccid) + ' 存在孤立订单，需DBA修复。');
        source = orders[0];
        if (exported && source.airalo_id != null) assert(sameId(source.airalo_id, exported.order.id), '卡标记 ' + tag(iccid) + ' 来源订单与导出不一致。');
        if (!sameId(source.user_id, target.id)) {
          const approval = input.approvals.get(iccid);
          assert(options.allowTransfer && approval && sameId(approval.fromOrderId, source.id)
            && sameId(approval.fromUserId, source.user_id),
          '卡标记 ' + tag(iccid) + ' 归属他人（fromOrderId=' + source.id + ', fromUserId=' + source.user_id + '），默认拒绝。经授权后须--allow-transfer及匹配原订单/用户的逐卡approvedTransfers。');
        }
        // 锁住原订单卡集合，但不修改订单或任意未入白名单的SIM。
        const siblings = await rows(conn, 'SELECT id FROM sims WHERE order_id = ? LIMIT 1001 FOR UPDATE', [source.id]);
        assert(siblings.length <= 1000, '原订单SIM过多，需人工审查。');
      }
      const metadata = cleanSim(sim, exported ? exported.sim : null, iccid);
      validateValues(schema, 'sims', metadata);
      const providerIdCollisions = await rows(conn, 'SELECT id FROM sims WHERE airalo_id = ? AND iccid <> ? LIMIT 2 FOR UPDATE',
        [metadata.airalo_id, iccid]);
      assert(providerIdCollisions.length === 0, '卡标记 ' + tag(iccid) + ' 的Airalo SIM id已属于其他ICCID，需核验数据来源。');
      const splitting = !source || !sameId(source.user_id, target.id) || source.status !== 'completed' || Number(source.is_archived) !== 0;
      const relations = await auditRelations(conn, schema, iccid, sim, source, target.id, splitting);
      const orderValues = splitting ? makeOrderValues(schema, target.id, iccid, source, exported) : null;
      if (orderValues) {
        const collisions = await rows(conn, 'SELECT id FROM orders WHERE code = ? FOR UPDATE', [orderValues.code]);
        assert(collisions.length === 0, '审核订单标记已存在但SIM未正确关联，需DBA审查；不复用未知订单。');
        validateValues(schema, 'sims', { order_id: '1', ...metadata }, true);
      }
      const changed = sim ? Object.fromEntries(Object.entries(metadata).filter(([key, value]) =>
        value !== null && (!nonEmpty(sim, key) || (REFRESHABLE_URLS.includes(key) && value !== sim[key])))) : metadata;
      plans.push({ iccid, sim, source, metadata, changed, orderValues });
      report.cards.push({ cardTag: tag(iccid), simId: sim ? String(sim.id) : null,
        beforeOrderId: source ? String(source.id) : null, beforeUserId: source ? String(source.user_id) : null,
        beforeStatus: source ? source.status : null, beforeArchived: source ? source.is_archived : null,
        action: splitting ? (sim ? 'split-to-complimentary-review-order' : 'import-to-complimentary-review-order')
          : (Object.keys(changed).length ? 'enrich-existing-sim' : 'already-associated'),
        relatedRecords: relations, afterOrderId: source && !splitting ? String(source.id) : null });
    }
    assert(plans.length === input.expectedCount, '计划必须覆盖本次清单的全部' + input.expectedCount + '张卡。');
    report.state = 'validated-before-write';
    await saveReport(report); // 任何写入前，安全结构快照必须成功保存。
    if (!options.apply) {
      await conn.rollback(); transaction = false; report.state = 'dry-run-no-writes';
      await saveReport(report); return report;
    }
    phase = 'ASSOCIATION_WRITE';
    for (let index = 0; index < plans.length; index++) {
      const plan = plans[index];
      let orderId = plan.source ? plan.source.id : null;
      if (plan.orderValues) {
        const created = await insert(conn, 'orders', plan.orderValues);
        orderId = id(created.insertId, '新审核订单ID');
      }
      if (!plan.sim) await insert(conn, 'sims', { order_id: orderId, ...plan.metadata });
      else if (plan.orderValues || Object.keys(plan.changed).length) {
        const values = { ...plan.changed };
        if (plan.orderValues) values.order_id = orderId;
        validateValues(schema, 'sims', values);
        await updateSim(conn, plan.sim.id, plan.sim.order_id, values);
      }
      report.cards[index].afterOrderId = String(orderId);
    }
    phase = 'ASSOCIATION_VERIFY';
    for (const iccid of input.iccids) {
      const verified = await rows(conn, `SELECT s.id FROM sims s JOIN orders o ON o.id = s.order_id
        WHERE s.iccid = ? AND o.user_id = ? AND o.status = ? AND o.is_archived = ? FOR UPDATE`,
      [iccid, target.id, 'completed', 0]);
      assert(verified.length === 1, '写入后验证失败；本次清单全部卡片事务回滚。');
    }
    report.state = 'validated-before-commit'; await saveReport(report);
    phase = 'ASSOCIATION_COMMIT';
    commitAttempted = true;
    await conn.commit(); transaction = false; committed = true;
    report.state = 'committed';
    try { await saveReport(report); } catch { fail('数据库已提交，但最终报告写入失败；请使用提交前报告由DBA核验，勿盲目重试。'); }
    return report;
  } catch (error) {
    if (transaction) { try { await conn.rollback(); } catch { fail('回滚确认失败，请DBA立即检查连接/事务；不要假定回滚成功。'); } }
    if (!committed) {
      report.state = commitAttempted ? 'commit-outcome-unknown' : 'rolled-back-or-no-writes';
      try { await saveReport(report); } catch { /* 原错误优先，不输出敏感内容。 */ }
    }
    if (commitAttempted && !committed) fail('提交阶段异常，提交结果不确定；必须由DBA依据提交前报告核验，不能假定已回滚或盲目重试。');
    if (error instanceof ReviewError) throw error;
    const code = typeof error.code === 'string' && /^[A-Z0-9_]{1,64}$/.test(error.code) ? error.code : 'UNKNOWN';
    fail('[' + phase + ':' + code + '] 操作失败，未输出SQL/供应商响应/凭证；请检查该阶段的脚本兼容性、schema与连接。');
  } finally {
    READ_ONLY_CONNECTIONS.delete(conn);
    if (locked) { try { await rows(conn, 'SELECT RELEASE_LOCK(?)', ['joyesim-review-esims-v1']); } catch { /* 连接关闭后自动释放。 */ } }
  }
}
function parseArgs(args) {
  const options = { input: path.join(ROOT, '.tools/review-esims.json'), apply: false, allowTransfer: false, fetch: false };
  const valued = { '--input': 'input', '--report': 'report', '--env-file': 'envFile', '--deps-dir': 'depsDir', '--airalo-config': 'airaloConfig' };
  const flags = { '--apply': 'apply', '--allow-transfer': 'allowTransfer', '--fetch': 'fetch', '--help': 'help', '--check-env': 'checkEnv' };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    assert(!seen.has(arg), '命令行参数不可重复。'); seen.add(arg);
    if (flags[arg]) options[flags[arg]] = true;
    else if (valued[arg]) { assert(args[i + 1] && !args[i + 1].startsWith('--'), arg + '缺少文件路径。'); options[valued[arg]] = path.resolve(args[++i]); }
    else fail('未知参数；请使用--help。');
  }
  assert(!(options.checkEnv && options.apply), '--check-env不得与--apply同时使用；预检不执行数据库操作。');
  assert(!options.airaloConfig || options.fetch, '--airalo-config仅用于--fetch认证；不用于数据库配置。');
  return options;
}
function readableFile(filename, role, maxBytes = MAX_INPUT_BYTES) {
  const resolved = path.resolve(filename);
  try {
    const stat = fs.statSync(resolved);
    assert(stat.isFile() && stat.size <= maxBytes, role + '必须是大小不超过' + maxBytes + '字节的普通文件：' + resolved);
    fs.accessSync(resolved, fs.constants.R_OK);
    return resolved;
  } catch (error) {
    if (error instanceof ReviewError) throw error;
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') fail('[' + role + ':ENOENT] 找不到文件：' + resolved
      + (role === 'INPUT' ? '。真实卡号清单未提交Git，必须从本机单独复制；更换脚本目录不会创建该清单。' : '。请单独创建/复制私有环境文件，不要输出其中密码。'));
    if (['EACCES', 'EPERM'].includes(error.code)) fail('[' + role + ':EACCES] 当前用户无权读取文件：' + resolved + '；请检查文件与父目录权限。');
    fail('[' + role + ':FILE_ERROR] 无法读取文件：' + resolved + '；未输出文件内容。');
  }
}
function readInput(filename) {
  const resolved = readableFile(filename, 'INPUT');
  let content;
  try { content = fs.readFileSync(resolved, 'utf8'); }
  catch (_) { fail('[INPUT:READ_FAILED] 清单读取失败：' + resolved + '；请检查权限，未输出文件内容。'); }
  try { return JSON.parse(content.replace(/^\uFEFF/, '')); }
  catch { fail('[INPUT:INVALID_JSON] 输入不是有效JSON：' + resolved + '；未输出卡号或安装码。'); }
}
function dependencyRequire(directory = path.resolve(__dirname, '..')) {
  const resolved = path.resolve(directory);
  try { assert(fs.statSync(resolved).isDirectory(), '依赖目录不是目录：' + resolved); }
  catch (error) {
    if (error instanceof ReviewError) throw error;
    fail('[DEPENDENCY:DIR_MISSING] 找不到依赖目录：' + resolved + '；--deps-dir应指向实际后端目录，例如After-end。');
  }
  return { directory: resolved, loader: createRequire(path.join(resolved, 'package.json')) };
}
function dependencyPath(dependency, name) {
  try { return dependency.loader.resolve(name); }
  catch (_) { fail('[DEPENDENCY:MODULE_NOT_FOUND] 从 ' + dependency.directory + ' 无法解析 ' + name
    + '。请确认该后端已有node_modules，或用--deps-dir指定真实后端（如After-end），不要只把脚本复制到空backend目录。'); }
}
function loadDependency(dependency, name) {
  const resolved = dependencyPath(dependency, name);
  try { return dependency.loader(resolved); }
  catch (_) { fail('[DEPENDENCY:LOAD_FAILED] ' + name + '已找到但加载失败；请核对Node版本及该后端依赖是否完整。'); }
}
function diagnosticMessage(error, stage = 'STARTUP') {
  if (error instanceof ReviewError) return error.message.startsWith('[') ? error.message : '[' + stage + '] ' + error.message;
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]{1,64}$/.test(error.code) ? error.code : 'UNKNOWN';
  const hints = {
    MODULE_NOT_FOUND: '缺少Node依赖；请用--deps-dir指向安装了mysql2/dotenv的真实后端目录。',
    ER_ACCESS_DENIED_ERROR: '数据库拒绝认证；检查DB_USER、DB_PASSWORD和该账号允许连接的来源主机。',
    ER_DBACCESS_DENIED_ERROR: '数据库账号无权访问指定数据库；请检查授权。',
    ER_BAD_DB_ERROR: '指定数据库不存在；检查DB_NAME。',
    ECONNREFUSED: '数据库端口拒绝连接；检查服务是否运行、DB_HOST/DB_PORT及安全组或防火墙。',
    ETIMEDOUT: '连接数据库超时；检查路由、安全组、防火墙和数据库监听地址。',
    ENOTFOUND: '数据库主机名无法解析；检查DB_HOST及DNS。',
    EAI_AGAIN: '数据库主机名解析暂时失败；检查DNS后重试。',
    ENOENT: '所需文件不存在；检查命令的工作目录及清单/环境文件绝对路径。',
    EACCES: '当前用户权限不足；检查文件及父目录权限。',
    CERT_HAS_EXPIRED: '数据库TLS证书过期；请更新证书，不要关闭校验。',
    SELF_SIGNED_CERT_IN_CHAIN: '数据库TLS证书链未受信任；请配置正确的CA信任链。',
    ERR_TLS_CERT_ALTNAME_INVALID: '数据库TLS证书与连接主机名不匹配。'
  };
  return '[' + stage + ':' + code + '] ' + (hints[code] || '该阶段失败，请核对文件、Node依赖或数据库配置。')
    + ' 未输出密码、连接字符串、原始错误正文或SQL。';
}
function reportWriter(filename) {
  const privateDir = path.join(ROOT, '.tools');
  const relative = path.relative(privateDir, path.resolve(filename));
  assert(relative && !relative.startsWith('..') && !path.isAbsolute(relative), '安全报告必须保存至已忽略的项目.tools目录。');
  assert(path.dirname(path.resolve(filename)) === privateDir, '安全报告须直接位于.tools，不允许嵌套目录或链接路径。');
  const parent = path.dirname(filename);
  assert(fs.existsSync(parent) && !fs.lstatSync(parent).isSymbolicLink(), '报告父目录必须已存在且非符号链接。');
  let first = true;
  return async report => {
    const text = JSON.stringify(report, null, 2) + '\n';
    if (first) { fs.writeFileSync(filename, text, { flag: 'wx', mode: 0o600 }); first = false; }
    else {
      assert(!fs.lstatSync(filename).isSymbolicLink(), '报告不可为符号链接。');
      fs.writeFileSync(filename, text, { mode: 0o600 });
    }
  };
}
function dbOptions(env) {
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'])
    assert(typeof env[key] === 'string' && env[key].length > 0, '须显式设置环境变量 ' + key + '；没有连接默认值。');
  assert(/^\d+$/.test(env.DB_PORT) && Number(env.DB_PORT) > 0 && Number(env.DB_PORT) <= 65535, 'DB_PORT无效。');
  const options = { host: env.DB_HOST, port: Number(env.DB_PORT), user: env.DB_USER,
    password: env.DB_PASSWORD, database: env.DB_NAME, connectTimeout: 10000,
    supportBigNumbers: true, bigNumberStrings: true, multipleStatements: false, charset: 'utf8mb4' };
  if (env.DB_SSL === 'true') options.ssl = { rejectUnauthorized: true };
  return options;
}
function airaloAuthOptions(env) {
  const valid = value => typeof value === 'string' && value.length > 0 && value.length <= 4096 && !/[\r\n\0]/.test(value);
  if (env.AIRALO_CLIENT_ID !== undefined || env.AIRALO_CLIENT_SECRET !== undefined) {
    assert(valid(env.AIRALO_CLIENT_ID) && valid(env.AIRALO_CLIENT_SECRET),
      '[AIRALO_AUTH_CONFIG] AIRALO_CLIENT_ID和AIRALO_CLIENT_SECRET须同时设置；不能只提供其中一个。');
    return { clientId: env.AIRALO_CLIENT_ID, clientSecret: env.AIRALO_CLIENT_SECRET };
  }
  assert(valid(env.AIRALO_ACCESS_TOKEN),
    '[AIRALO_AUTH_CONFIG] --fetch需要AIRALO_CLIENT_ID+AIRALO_CLIENT_SECRET、--airalo-config constant.js，或有效AIRALO_ACCESS_TOKEN；Client Secret不是Access Token。');
  return { token: env.AIRALO_ACCESS_TOKEN };
}
function providerAuthEnv(options, dependency, env = process.env) {
  if (!options.airaloConfig) { airaloAuthOptions(env); return env; }
  const filename = readableFile(options.airaloConfig, 'AIRALO_AUTH_CONFIG', 1024 * 1024);
  let config;
  // 仅显式指定的可信纯常量模块，不导入airalo.js/SDK/database.js，DB配置仍来自原环境。
  try { config = dependency.loader(filename); }
  catch (_) { fail('[AIRALO_AUTH_CONFIG:LOAD_FAILED] 指定常量模块加载失败；须为可信纯配置模块，未输出原始错误或密钥。'); }
  const selected = { ...env, AIRALO_CLIENT_ID: config?.AIRALO_CLIENT_ID, AIRALO_CLIENT_SECRET: config?.AIRALO_CLIENT_SECRET };
  assert(typeof selected.AIRALO_CLIENT_ID === 'string' && typeof selected.AIRALO_CLIENT_SECRET === 'string',
    '[AIRALO_AUTH_CONFIG] 常量模块须导出AIRALO_CLIENT_ID和AIRALO_CLIENT_SECRET。');
  airaloAuthOptions(selected); return selected;
}
async function requestAiraloToken(env, fetchImpl = globalThis.fetch) {
  const auth = airaloAuthOptions(env);
  assert(typeof fetchImpl === 'function', '--fetch需要Node.js 18+的fetch能力。');
  if (auth.token) return auth.token;
  const body = new URLSearchParams({ client_id: auth.clientId, client_secret: auth.clientSecret, grant_type: 'client_credentials' });
  let response;
  try {
    response = await fetchImpl('https://partners-api.airalo.com/v2/token', { method: 'POST', redirect: 'error',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(), signal: AbortSignal.timeout(20000) });
  } catch (_) { fail('[AIRALO_AUTH:NETWORK] 令牌认证请求失败或超时，未连接数据库；未输出客户端密钥或原始错误。'); }
  if (!response?.ok) {
    const status = response?.status || '未知';
    const hint = status === 429 ? '认证接口限流，请稍后再试，不要连续重跑。' : '请核对生产环境Client ID和Client Secret是否匹配且有效。';
    fail('[AIRALO_AUTH:HTTP_' + status + '] Airalo令牌认证失败；' + hint + '未连接数据库，未输出响应或密钥。');
  }
  let payload;
  try {
    const text = await response.text(); assert(Buffer.byteLength(text, 'utf8') <= MAX_INPUT_BYTES, '令牌响应过大。');
    payload = JSON.parse(text);
  } catch (_) { fail('[AIRALO_AUTH:INVALID_RESPONSE] 令牌响应不是有效JSON；未连接数据库，未输出响应正文。'); }
  const data = payload?.data;
  assert(plain(data) && typeof data.access_token === 'string' && data.access_token.length > 0 && data.access_token.length <= 4096
    && !/[\r\n\0]/.test(data.access_token) && typeof data.token_type === 'string' && data.token_type.toLowerCase() === 'bearer',
    '[AIRALO_AUTH:INVALID_RESPONSE] 缺少有效Bearer access_token；未连接数据库，未输出令牌。');
  // 本次运行内存中复用一个Token，不写文件、不放入进程环境、JSON或报告。
  return data.access_token;
}
// 官方 GET /v2/sims/{sim_iccid}?include=order,order.status；只支持通过API购买的卡。
// 先用客户端凭据认证或使用明确提供的Token；不导入业务SDK，不下单、不激活。
async function fetchProviderInput(rawInput, env = process.env, fetchImpl = globalThis.fetch) {
  const normalized = normalizeInput(rawInput);
  assert(!rawInput.provider || rawInput.provider.orders.length === 0, '--fetch与手工provider.orders导出请二选一。');
  const token = await requestAiraloToken(env, fetchImpl);
  const orders = new Map();
  for (const iccid of normalized.iccids) {
    const url = 'https://partners-api.airalo.com/v2/sims/' + encodeURIComponent(iccid) + '?include=order%2Corder.status';
    let response;
    try {
      response = await fetchImpl(url, { method: 'GET', redirect: 'error',
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(20000) });
    } catch (_) { fail('卡标记 ' + tag(iccid) + ' 的Airalo只读查询失败或超时，未连接数据库；请核对网络/Token或提供真实导出。'); }
    if (!response?.ok) {
      const status = response?.status || '未知';
      const hint = status === 401 ? '认证被拒绝：Token可能过期或错误，Client Secret不能当作Token；401不代表门户购卡。'
        : status === 404 ? '当前凭据和详情接口未找到完整ICCID；请用diagnose-review-airalo.cjs交叉核对SIM/订单列表及真实原订单，不要猜补卡号。'
        : status === 403 ? '访问权限被拒绝，请核对供应商账户权限。'
        : status === 429 ? '取卡接口限流，请稍后再试。' : '请核对供应商账户、接口与卡片来源。';
      fail('卡标记 ' + tag(iccid) + ' 的Airalo只读查询返回HTTP ' + status + '；' + hint + '未连接数据库，未输出响应或凭据。');
    }
    let payload;
    try {
      const body = await response.text();
      assert(Buffer.byteLength(body, 'utf8') <= MAX_INPUT_BYTES, '供应商响应超过大小限制。');
      payload = JSON.parse(body);
    } catch (_) { fail('卡标记 ' + tag(iccid) + ' 的Airalo响应无效，未输出安装码或响应正文。'); }
    const sim = payload?.data;
    assert(plain(sim) && sim.iccid === iccid, 'Airalo响应ICCID与白名单不一致，全部停止。');
    assert(sim.recycled !== true && !sim.recycled_at, '卡标记 ' + tag(iccid) + ' 已回收，不可作为审核卡导入。');
    const source = plain(sim.order) ? sim.order : (plain(sim.simable) ? sim.simable : null);
    assert(source && source.type === 'sim', '卡标记 ' + tag(iccid) + ' 未返回真实SIM原订单；请提供供应商真实导出。');
    if (plain(sim.order) && plain(sim.simable)) assert(sameId(sim.order.id, sim.simable.id), '响应中两份来源订单不一致。');
    const sourceId = id(source.id, '真实供应商订单id');
    string(source.code, '真实供应商订单code', 255);
    const status = plain(source.status) ? source.status.slug : source.status;
    assert(!status || status === 'completed', '真实供应商订单尚未履约完成，禁止当作已交付审核卡。');
    const metadata = Object.fromEntries(['id', ...SIM_FIELDS.filter(key => key !== 'airalo_id')]
      .map(key => [key, sim[key] ?? null]));
    cleanSim(null, metadata, iccid);
    if (!orders.has(sourceId)) {
      const order = Object.fromEntries(['id', 'code', ...ORDER_COPY].map(key => [key, source[key] ?? null]));
      copyOrder(order, iccid);
      orders.set(sourceId, { ...order, sims: [] });
    }
    const order = orders.get(sourceId);
    assert(order.code === source.code && order.package_id === source.package_id, '同一来源订单的套餐/编号不一致。');
    order.sims.push(metadata);
  }
  const input = { ...rawInput, provider: { source: 'airalo-order-export', exportedAt: new Date().toISOString(), orders: [...orders.values()] } };
  normalizeInput(input);
  return input;
}
async function main(args = process.argv.slice(2)) {
  let stage = 'ARGUMENTS';
  try {
  const options = parseArgs(args);
  if (options.help) {
    console.log('用法：node backend/scripts/assign-review-esims.cjs [--input 私有JSON] [--env-file 私有环境文件] [--deps-dir 实际后端目录] [--airalo-config 可信constant.js] [--report .tools/新报告.json] [--check-env] [--fetch] [--apply] [--allow-transfer]\n默认dry-run，仍须连接您明确指定的数据库；本脚本交付不代表生产已执行。\n清单支持10或11张，expectedCount须与iccids实际数量严格一致；删除清单项不会删除数据库卡片。\n--check-env只检查配置，不连接数据库、不认证Airalo、不生成报告。\n--deps-dir可指向After-end以复用已有node_modules。\n--airalo-config显式读取可信纯常量模块的AIRALO_CLIENT_ID和AIRALO_CLIENT_SECRET，不使用其DB_CONFIG。\n--fetch先POST /v2/token获取访问令牌（客户端凭据模式），然后仅GET本次白名单卡；Token只在本次内存复用，不下单。没有客户端凭据时仍支持有效AIRALO_ACCESS_TOKEN。\n401是认证失败，不证明门户购卡；404需核对账户和购卡来源。\n--allow-transfer仍须逐卡approvedTransfers，不修改旧订单、支付或充值归属。');
    return;
  }
  stage = 'NODE_VERSION';
  assert(Number(process.versions.node.split('.')[0]) >= 18, '需要Node.js 18或更高版本；当前为' + process.version);
  stage = 'INPUT';
  let input = readInput(options.input); normalizeInput(input);
  stage = 'ENV_FILE';
  if (options.envFile) readableFile(options.envFile, 'ENV_FILE', 1024 * 1024);
  stage = 'DEPENDENCY';
  const dependency = dependencyRequire(options.depsDir);
  const mysqlPath = dependencyPath(dependency, 'mysql2/promise');
  const dotenvPath = options.envFile ? dependencyPath(dependency, 'dotenv') : null;
  if (options.envFile) {
    // 仅显式指定的dotenv文件；不自动读取仓库.env，不加载业务配置。
    stage = 'ENV_FILE';
    const dotenv = loadDependency(dependency, 'dotenv');
    const result = dotenv.config({ path: options.envFile, quiet: true, override: false });
    assert(!result.error, '指定的环境文件读取失败；未输出文件内容。');
  }
  stage = 'DB_CONFIG';
  const connectionOptions = dbOptions(process.env);
  let authEnv = process.env;
  if (options.fetch) { stage = 'AIRALO_AUTH_CONFIG'; authEnv = providerAuthEnv(options, dependency); }
  if (options.checkEnv) {
    console.log('启动预检通过：没有连接数据库、请求Airalo或执行关联。');
    console.log('工作目录：' + process.cwd());
    console.log('输入文件：' + path.resolve(options.input) + '（' + input.expectedCount + '张字符串ICCID，未显示卡号）');
    console.log('环境文件：' + (options.envFile || '仅当前进程环境') + '（未显示任何变量值）');
    console.log('依赖目录：' + dependency.directory);
    console.log('mysql2：' + mysqlPath);
    if (dotenvPath) console.log('dotenv：' + dotenvPath);
    console.log('DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME：已设置（未显示值）');
    if (options.fetch) console.log('Airalo认证：' + (airaloAuthOptions(authEnv).clientId ? 'Client ID + Client Secret（运行时换取Token）' : '显式Access Token') + '；未显示凭据值。');
    return;
  }
  stage = 'REPORT_PATH';
  const filename = options.report || path.join(ROOT, '.tools', 'review-esims-report-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex') + '.json');
  const save = reportWriter(filename);
  stage = 'DEPENDENCY';
  const mysql = loadDependency(dependency, 'mysql2/promise');
  stage = 'AIRALO_FETCH';
  if (options.fetch) input = await fetchProviderInput(input, authEnv);
  let conn;
  try {
    stage = 'DB_CONNECT';
    conn = await mysql.createConnection(connectionOptions);
    stage = 'ASSOCIATION';
    const result = await associate(conn, input, { ...options, fetch: false }, save);
    console.log((options.apply ? '已提交本地数据库关联事务' : 'dry-run完成：零数据库写入') + '；' + result.expectedCount + '张卡；报告：' + filename + '；状态：' + result.state);
  } finally { if (conn) { try { await conn.end(); } catch (_) { /* 不让关闭连接的错误掩盖原诊断或已提交结果。 */ } } }
  } catch (error) { throw new ReviewError(diagnosticMessage(error, stage)); }
}
module.exports = { normalizeInput, cleanSim, copyOrder, preflight, validateValues, associate, parseArgs,
  readInput, reportWriter, dbOptions, fetchProviderInput, main, readableFile, dependencyRequire, dependencyPath, loadDependency,
  diagnosticMessage, airaloAuthOptions, providerAuthEnv, requestAiraloToken, ReviewError, SIM_FIELDS, ORDER_COPY, REQUIRED, tag };
if (require.main === module) main().catch(error => {
  console.error(error instanceof ReviewError ? error.message : diagnosticMessage(error));
  process.exitCode = 1;
});
