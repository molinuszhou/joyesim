'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseArgs, validatePassword, getUser, resetPassword } = require('./admin-user-9.cjs');
const USER = { id: 9, username: 'offline-user', email: 'offline@example.invalid', status: 1 };
const PASSWORD = 'OFFLINE-ONLY-PASSWORD';
const HASH = '$2b$10$' + 'A'.repeat(53);
const bcrypt = { hash: async (p, rounds) => { assert.equal(p, PASSWORD); assert.equal(rounds, 10); return HASH; },
  compare: async (p, h) => p === PASSWORD && h === HASH };
class DB {
  constructor() { this.user = { ...USER }; this.password = 'OLD-FAKE-HASH'; this.calls = [];
    this.commits = 0; this.rollbacks = 0; this.snapshot = null; this.failUpdate = false; }
  async execute(sql, params) {
    this.calls.push({ sql, params });
    if (sql.startsWith('SELECT id')) return [[this.user].filter(Boolean)];
    if (sql.startsWith('SELECT password')) return [[{ password: this.password }]];
    assert.equal(sql, 'UPDATE users SET password = ? WHERE id = ?');
    assert.deepEqual(params, [HASH, '9']);
    if (this.failUpdate) throw Object.assign(new Error('PRIVATE_PASSWORD_DO_NOT_OUTPUT'), { code: 'ER_TEST' });
    this.password = params[0]; return [{ affectedRows: 1 }];
  }
  async beginTransaction() { this.snapshot = this.password; }
  async commit() { this.commits++; this.snapshot = null; }
  async rollback() { this.rollbacks++; if (this.snapshot !== null) this.password = this.snapshot; this.snapshot = null; }
}
test('默认只查询固定用户9，参数不接受新密码', async () => {
  assert.equal(parseArgs([]).reset, false); assert.equal(parseArgs(['--reset']).reset, true);
  assert.throws(() => parseArgs(['--password', PASSWORD])); assert.throws(() => parseArgs(['--reset', '--reset']));
  const db = new DB(); assert.deepEqual(await getUser(db), USER);
  assert.deepEqual(db.calls[0].params, ['9']); assert(!db.calls[0].sql.includes('password'));
  assert.equal(db.password, 'OLD-FAKE-HASH'); assert.equal(db.commits, 0);
});
test('新密码长度控制避免bcrypt的72字节截断', () => {
  validatePassword(PASSWORD); validatePassword('A'.repeat(72));
  for (const p of ['short', 'A'.repeat(73), '中'.repeat(25), 'A'.repeat(12) + '\n']) assert.throws(() => validatePassword(p));
});
test('仅更新用户9的bcrypt密码，事务内验证后提交', async () => {
  const db = new DB(); const user = await resetPassword(db, bcrypt, PASSWORD, USER);
  assert.deepEqual(user, USER); assert.equal(db.password, HASH); assert.equal(db.commits, 1); assert.equal(db.rollbacks, 0);
  assert.equal(db.calls.filter(c => c.sql.startsWith('UPDATE')).length, 1);
  assert(db.calls.some(c => c.sql.endsWith('FOR UPDATE')));
  assert(db.calls.every(c => !/orders|sims|username =|status =/.test(c.sql)));
});
test('账户身份变化或查无用户时不更新', async () => {
  const db = new DB(); db.user.username = 'changed';
  await assert.rejects(resetPassword(db, bcrypt, PASSWORD, USER), /账户信息发生变化/);
  assert.equal(db.password, 'OLD-FAKE-HASH'); assert.equal(db.rollbacks, 1);
  const missing = new DB(); missing.user = null; await assert.rejects(getUser(missing), /未找到/);
  await assert.rejects(resetPassword(new DB(), bcrypt, PASSWORD, { ...USER, id: 8 }), /只允许/);
});
test('写入异常和验证失败均回滚，提交异常不宣称成功', async () => {
  const db = new DB(); db.failUpdate = true;
  await assert.rejects(resetPassword(db, bcrypt, PASSWORD, USER), /PRIVATE_PASSWORD/);
  assert.equal(db.password, 'OLD-FAKE-HASH'); assert.equal(db.commits, 0); assert.equal(db.rollbacks, 1);
  const bad = new DB(); await assert.rejects(resetPassword(bad, { ...bcrypt, compare: async () => false }, PASSWORD, USER), /验证失败/);
  assert.equal(bad.password, 'OLD-FAKE-HASH'); assert.equal(bad.commits, 0);
  const uncertain = new DB(); uncertain.commit = async () => { throw new Error('PRIVATE_CONNECTION'); };
  await assert.rejects(resetPassword(uncertain, bcrypt, PASSWORD, USER), /提交结果不确定/);
});
