'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseArgs, buildReport, lookupOwners } = require('./review-esim-owners.cjs');
const { normalizeInput, diagnosticMessage } = require('./assign-review-esims.cjs');
const ICCIDS = Array.from({ length: 11 }, (_, i) => '9900000000000000' + String(i).padStart(2, '0'));
function input() { return { version: 1, expectedCount: 11, targetUsername: 'molinus', screenshotStatus: 'Not active', iccids: [...ICCIDS] }; }
function row(i, userId = '9', overrides = {}) {
  return { iccid: ICCIDS[i], sim_id: String(i + 1), order_id: String(i + 101), joined_order_id: String(i + 101),
    order_user_id: userId, user_id: userId, username: 'offline-' + userId, email: 'offline-' + userId + '@example.invalid',
    user_status: 1, order_status: 'completed', order_archived: 0, ...overrides };
}
class DB {
  constructor(rows = []) { this.rows = rows; this.calls = []; this.rollbacks = 0; this.failQuery = false; this.failStart = false; }
  async query(sql) { this.calls.push({ sql, protocol: 'text' }); assert.equal(sql, 'START TRANSACTION READ ONLY');
    if (this.failStart) throw Object.assign(new Error('PRIVATE_SQL'), { code: 'ER_UNSUPPORTED_PS' }); return [[]]; }
  async execute(sql, params) {
    this.calls.push({ sql, params, protocol: 'prepared' }); assert(sql.startsWith('SELECT '));
    assert(!/FOR UPDATE|password|qrcode|matching_id|token|INSERT|UPDATE|DELETE/i.test(sql));
    if (this.failQuery) throw Object.assign(new Error('PRIVATE_CONNECTION_PASSWORD'), { code: 'ER_TEST' });
    return [this.rows];
  }
  async rollback() { this.rollbacks++; }
}
test('参数默认仅查询，不接受写入或供应商请求选项', () => {
  assert(parseArgs([]).input.endsWith('review-esims.json'));
  for (const flag of ['--apply', '--reset', '--fetch', '--allow-transfer']) assert.throws(() => parseArgs([flag]), /只读/);
  assert.throws(() => parseArgs(['--input'])); assert.throws(() => parseArgs(['--help', '--help']));
});
test('一次参数化查询覆盖11卡，只读事务使用文本协议，正常结束回滚', async () => {
  const db = new DB(ICCIDS.map((_, i) => row(i, i === 0 ? '9' : '10')));
  const report = await lookupOwners(db, input());
  assert.equal(db.calls.length, 2); assert.equal(db.calls[0].protocol, 'text');
  assert.equal(db.calls[1].protocol, 'prepared'); assert.deepEqual(db.calls[1].params, ICCIDS);
  assert.equal((db.calls[1].sql.match(/\?/g) || []).length, 11);
  assert(db.calls[1].sql.includes('LEFT JOIN users')); assert.equal(db.rollbacks, 1);
  assert.equal(report.foundLocalCards, 11); assert.equal(report.user9CardCountInList, 1); assert.deepEqual(report.otherUserIds, ['10']);
  assert.equal(report.users.find(u => u.userId === '10').cardCountInList, 10);
});
test('缺卡仍返回全部11个位置，按用户汇总且没有完整卡号或安装凭据', () => {
  const report = buildReport(normalizeInput(input()), [row(0), row(1, '10', { qrcode: 'PRIVATE_INSTALL_CODE', password: 'PRIVATE_HASH', token: 'PRIVATE_TOKEN' })]);
  assert.equal(report.cards.length, 11); assert.equal(report.missingLocalCards, 9); assert.equal(report.cards[2].records.length, 0);
  assert.equal(report.cards[1].records[0].username, 'offline-10');
  const text = JSON.stringify(report);
  for (const forbidden of [...ICCIDS, 'PRIVATE_INSTALL_CODE', 'PRIVATE_HASH', 'PRIVATE_TOKEN']) assert(!text.includes(forbidden));
  assert(text.includes('未查询供应商实时激活状态'));
});
test('原订单或用户缺失分别标记，重复卡不丢弃，不重复统计同用户卡数', () => {
  const report = buildReport(normalizeInput(input()), [row(0), row(0),
    row(1, '10', { joined_order_id: null, user_id: null }), row(2, '11', { user_id: null })]);
  assert.equal(report.cards[0].records.length, 2); assert.equal(report.duplicateLocalCards, 1);
  assert.equal(report.brokenRelationCards, 2); assert.equal(report.cards[1].records[0].result, 'missing-order');
  assert.equal(report.cards[2].records[0].result, 'missing-user');
  assert.equal(report.cards[2].records[0].orderUserId, '11'); assert.equal(report.user9CardCountInList, 1);
});
test('订单归档与状态分开统计，超长用户ID保持字符串，不混成App可见数', () => {
  const largeId = '9007199254740993';
  const report = buildReport(normalizeInput(input()), [row(0, largeId), row(1, largeId, { order_archived: 1 }),
    row(2, largeId, { order_status: 'pending' })]);
  assert.equal(report.users[0].userId, largeId); assert.equal(report.users[0].cardCountInList, 3);
  assert.equal(report.users[0].completedUnarchivedCardCount, 1);
});
test('失败时结束只读事务，启动失败不继续查，不输出原始错误，清单外或超量结果拒绝', async () => {
  const db = new DB(); db.failQuery = true;
  await assert.rejects(lookupOwners(db, input()), error => {
    const safe = diagnosticMessage(error, 'OWNER_LOOKUP'); return safe.includes('ER_TEST') && !safe.includes('PRIVATE_CONNECTION_PASSWORD');
  });
  assert.equal(db.rollbacks, 1);
  const start = new DB(); start.failStart = true; await assert.rejects(lookupOwners(start, input()));
  assert.equal(start.calls.length, 1); assert.equal(start.rollbacks, 0);
  await assert.rejects(lookupOwners(new DB(Array.from({ length: 1001 }, () => row(0))), input()), /超过1000/);
  assert.throws(() => buildReport(normalizeInput(input()), [row(0, '9', { iccid: 'unlisted' })]), /清单外/);
});
