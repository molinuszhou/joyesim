'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeInput, cleanSim, associate, parseArgs, dbOptions, validateValues,
  SIM_FIELDS, ORDER_COPY, REQUIRED, tag
} = require('./assign-review-esims.cjs');
// 所有编号/安装信息都是虚构测试数据；无mysql连接、HTTP、dotenv或业务模块导入。
const ICCIDS = Array.from({ length: 11 }, (_, i) => '9900000000000000' + String(i).padStart(2, '0'));
const clone = value => JSON.parse(JSON.stringify(value));
function input() {
  return { version: 1, targetUsername: 'molinus', expectedCount: 11,
    screenshotStatus: 'Not active', iccids: [...ICCIDS], approvedTransfers: [] };
}
function sim(index, orderId = 1) {
  const s = Object.fromEntries(SIM_FIELDS.map(k => [k, null]));
  Object.assign(s, { id: index + 1, order_id: orderId, airalo_id: 1000 + index,
    iccid: ICCIDS[index], lpa: 'fake.invalid', matching_id: 'FAKE-' + index,
    qrcode: 'LPA:1$fake.invalid$FAKE-' + index, is_roaming: 0, apn: '{"value":"fake"}' });
  return s;
}
function order(overrides = {}) {
  return { id: 1, user_id: 7, code: 'FAKE-ORDER', airalo_id: 222, quantity: 11,
    description: '虚构测试订单', status: 'completed', is_archived: 0, price: '5.00',
    package_id: 'fake-package', package: '虚构套餐', data: '1 GB', validity: 7,
    currency: 'USD', type: 'sim', created_at: '2026-01-01 00:00:00', ...overrides };
}
function providerInput() {
  const i = input();
  i.provider = { source: 'airalo-order-export', exportedAt: '2026-01-01T00:00:00Z', orders: [{
    ...order(), id: 222, sims: ICCIDS.map((_, n) => {
      const s = sim(n); s.id = s.airalo_id; delete s.airalo_id; delete s.order_id; return s;
    })
  }] };
  return i;
}
function schema() {
  const tables = new Map();
  const numeric = new Set(['id', 'user_id', 'order_id', 'airalo_id', 'quantity', 'validity',
    'status', 'is_archived', 'is_first_order', 'is_roaming']);
  for (const [t, required] of Object.entries(REQUIRED)) {
    const keys = new Set([...required, ...(t === 'orders' ? [...ORDER_COPY, 'is_first_order'] : [])]);
    const cols = new Map();
    for (const c of keys) {
      const type = c === 'price' || c === 'net_price' ? 'decimal' : numeric.has(c) && !(t !== 'users' && c === 'status') ? 'int' : 'varchar';
      cols.set(c, { t, c, type, fullType: type, nullable: c === 'id' ? 'NO' : 'YES',
        def: null, extra: c === 'id' ? 'auto_increment' : '', maxLen: type === 'varchar' ? 8192 : null,
        prec: type === 'decimal' ? 10 : null, scale: type === 'decimal' ? 2 : null });
    }
    tables.set(t, cols);
  }
  return { tables, fks: [{ t: 'sims', c: 'order_id', rt: 'orders', rc: 'id' },
    { t: 'orders', c: 'user_id', rt: 'users', rc: 'id' }] };
}
class MockConnection {
  constructor({ sims, orders, users, topups } = {}) {
    this.sims = sims === undefined ? ICCIDS.map((_, n) => sim(n)) : clone(sims);
    this.orders = orders === undefined ? [order()] : clone(orders);
    this.users = users === undefined ? [{ id: 7, username: 'molinus', email: 'fake@example.invalid', status: 1 }] : clone(users);
    this.topups = clone(topups || []);
    this.schema = schema(); this.calls = []; this.writes = 0; this.commits = 0; this.rollbacks = 0;
    this.snapshot = null; this.failureAtWrite = 0; this.extraRelated = []; this.triggers = [];
    this.locked = 1; this.engine = 'InnoDB'; this.uniqueIndex = true;
  }
  async beginTransaction() { await this.query('START TRANSACTION'); }
  async rollback() {
    this.rollbacks++;
    if (this.snapshot) { this.sims = this.snapshot.sims; this.orders = this.snapshot.orders; this.snapshot = null; }
  }
  async commit() { this.commits++; this.snapshot = null; }
  async query(sql, params) {
    assert.equal(params, undefined, '文本协议仅用于没有参数的固定事务控制语句');
    this.calls.push({ sql, params: [], protocol: 'text' });
    if (sql === 'SET TRANSACTION ISOLATION LEVEL SERIALIZABLE') return [[]];
    if (sql === 'START TRANSACTION' || sql === 'START TRANSACTION READ ONLY') {
      this.snapshot = clone({ sims: this.sims, orders: this.orders }); return [[]];
    }
    throw new Error('文本协议不允许业务查询或写入');
  }
  async execute(sql, params = []) {
    this.calls.push({ sql, params, protocol: 'prepared' });
    // 强制事务控制与参数化业务SQL走不同协议，旧版脚本在此复现ER_UNSUPPORTED_PS。
    if (/^(SET TRANSACTION|START TRANSACTION)/.test(sql)) {
      throw Object.assign(new Error('模拟不支持事务控制语句的预处理协议'), { code: 'ER_UNSUPPORTED_PS' });
    }
    if (sql.includes('GET_LOCK')) return [[{ acquired: this.locked }]];
    if (sql.includes('RELEASE_LOCK')) return [[{ released: 1 }]];
    if (sql.includes('information_schema.COLUMNS')) return [[...this.schema.tables.values()].flatMap(cols => [...cols.values()])];
    if (sql.includes('information_schema.TABLES')) return [[...this.schema.tables.keys()].map(t => ({ t, engine: this.engine }))];
    if (sql.includes('information_schema.TRIGGERS')) return [this.triggers];
    if (sql.includes('information_schema.KEY_COLUMN_USAGE')) return [this.schema.fks];
    if (sql.includes('information_schema.STATISTICS')) return [this.uniqueIndex
      ? [{ t: 'sims', n: 'uk_iccid', nonUnique: 0, c: 'iccid', prefixLen: null }] : []];
    if (sql.includes('FROM users WHERE username')) return [clone(this.users)];
    if (sql.includes('FROM sims WHERE iccid')) return [clone(this.sims.filter(s => s.iccid === params[0]))];
    if (sql.includes('FROM sims WHERE airalo_id')) return [this.sims.filter(s => String(s.airalo_id) === String(params[0]) && s.iccid !== params[1]).map(s => ({ id: s.id }))];
    if (sql.includes('FROM orders WHERE id')) return [clone(this.orders.filter(o => String(o.id) === String(params[0])))];
    if (sql.includes('FROM orders WHERE code')) return [clone(this.orders.filter(o => o.code === params[0]).map(o => ({ id: o.id })))];
    if (sql.includes('FROM sims WHERE order_id')) return [this.sims.filter(s => String(s.order_id) === String(params[0])).map(s => ({ id: s.id }))];
    if (sql.includes('FROM `sim_topups`')) return [clone(this.topups.filter(t => t.iccid === params[0]))];
    if (sql.includes('FROM `extra_records`')) return [clone(this.extraRelated)];
    if (sql.includes('FROM sims s JOIN orders o')) {
      return [this.sims.filter(s => s.iccid === params[0] && this.orders.some(o =>
        String(o.id) === String(s.order_id) && String(o.user_id) === String(params[1])
        && o.status === params[2] && o.is_archived === params[3])).map(s => ({ id: s.id }))];
    }
    if (/^(INSERT|UPDATE)/.test(sql)) {
      this.writes++;
      if (this.failureAtWrite === this.writes) throw Object.assign(new Error('包含秘密的数据库错误，不可输出'), { code: 'ER_TEST' });
      if (sql.startsWith('INSERT')) {
        const table = sql.includes('`orders`') ? 'orders' : 'sims';
        const cols = sql.slice(sql.indexOf('(') + 1, sql.indexOf(')')).split(',').map(k => k.trim().replace(/`/g, ''));
        const row = Object.fromEntries(cols.map((k, i) => [k, params[i]]));
        row.id = table === 'orders' ? this.orders.length + 500 : this.sims.length + 100;
        this[table].push(row); return [{ insertId: row.id, affectedRows: 1 }];
      }
      const keys = sql.slice(sql.indexOf('SET ') + 4, sql.indexOf(' WHERE')).split(',').map(s => s.trim().split(' ')[0].replace(/`/g, ''));
      const found = this.sims.find(s => String(s.id) === String(params.at(-2)) && String(s.order_id) === String(params.at(-1)));
      if (!found) return [{ affectedRows: 0 }];
      keys.forEach((k, i) => { found[k] = params[i]; }); return [{ affectedRows: 1 }];
    }
    throw new Error('未匹配模拟SQL: ' + sql);
  }
}

test('模块导入不加载mysql2、dotenv或业务数据库', () => {
  assert(!Object.keys(require.cache).some(p => /[\\/]config[\\/]database\.js$/.test(p)));
  assert(!Object.keys(require.cache).some(p => /[\\/]node_modules[\\/](mysql2|dotenv)[\\/]/.test(p)));
});
test('11项白名单、字符串长度、用户名、快照和重复严格验证', () => {
  assert.equal(normalizeInput(input()).iccids.length, 11);
  for (const change of [i => i.iccids.pop(), i => i.iccids.push(ICCIDS[0]), i => i.iccids[0] = Number(ICCIDS[0]),
    i => i.iccids[0] = '123', i => i.iccids[0] = '9'.repeat(23), i => i.iccids[1] = i.iccids[0],
    i => i.targetUsername = 'other', i => i.screenshotStatus = 'Active', i => i.extra = 'x']) {
    const i = input(); change(i); assert.throws(() => normalizeInput(i));
  }
});
test('CLI默认dry-run；未知/重复参数、fetch不会隐式开启', () => {
  assert.equal(parseArgs([]).apply, false); assert.equal(parseArgs([]).fetch, false);
  assert.throws(() => parseArgs(['--apply', '--apply'])); assert.throws(() => parseArgs(['--unknown']));
  assert.throws(() => parseArgs(['--input']));
});
test('连接参数必须显式指定且禁用多语句', () => {
  assert.throws(() => dbOptions({}));
  const env = { DB_HOST: 'fake.invalid', DB_PORT: '3306', DB_USER: 'fake', DB_PASSWORD: 'fake', DB_NAME: 'fake' };
  assert.equal(dbOptions(env).multipleStatements, false); assert.equal(dbOptions(env).bigNumberStrings, true);
  assert.throws(() => dbOptions({ ...env, DB_PORT: '0' }));
});
test('真实安装元数据必须完整、一致；无凭空二维码或覆盖冲突', () => {
  const s = sim(0); assert.equal(cleanSim(s, null, ICCIDS[0]).qrcode, s.qrcode);
  assert.throws(() => cleanSim({ ...s, qrcode: null }, null, ICCIDS[0]), /qrcode/);
  assert.throws(() => cleanSim({ ...s, qrcode: 'https://fake.invalid/qr' }, null, ICCIDS[0]), /LPA/);
  assert.throws(() => cleanSim({ ...s, lpa: 'different.invalid' }, null, ICCIDS[0]), /不一致/);
  assert.throws(() => cleanSim(s, { ...s, id: s.airalo_id, matching_id: 'OTHER' }, ICCIDS[0]), /冲突/);
  assert.throws(() => cleanSim({ ...s, apn: 'not-json' }, null, ICCIDS[0]), /JSON/);
});
test('导出严格数量、来源、重复、SIM长编号类型；其他卡不导入', () => {
  const i = providerInput(); i.provider.orders[0].sims.push({ id: 999, iccid: '990000000000001299' });
  assert.equal(normalizeInput(i).exports.size, 11);
  const duplicate = providerInput(); duplicate.provider.orders[0].sims.push(duplicate.provider.orders[0].sims[0]);
  assert.throws(() => normalizeInput(duplicate), /重复/);
  const numeric = providerInput(); numeric.provider.orders[0].sims[0].iccid = 123;
  assert.throws(() => normalizeInput(numeric), /字符串/);
  const wrong = providerInput(); wrong.provider.source = 'screenshot'; assert.throws(() => normalizeInput(wrong), /真实/);
});
test('供应商SIM ID在导出或数据库中对应不同ICCID时停止', async () => {
  const i = providerInput(); i.provider.orders[0].sims[1].id = i.provider.orders[0].sims[0].id;
  assert.throws(() => normalizeInput(i), /SIM id/);
  const db = new MockConnection(); db.sims[1].airalo_id = db.sims[0].airalo_id;
  await assert.rejects(associate(db, input(), { apply: true }), /其他ICCID/); assert.equal(db.writes, 0);
});
test('dry-run零写入、回滚、报告不含真实安装信息或邮箱', async () => {
  const db = new MockConnection(); const reports = [];
  const result = await associate(db, input(), {}, async r => reports.push(clone(r)));
  assert.equal(db.writes, 0); assert.equal(db.commits, 0); assert.equal(db.rollbacks, 1);
  assert.equal(result.state, 'dry-run-no-writes'); assert.equal(result.cards.length, 11);
  assert(db.calls.some(c => c.sql.includes('READ ONLY')));
  const text = JSON.stringify(reports);
  for (const forbidden of ['LPA:', 'FAKE-0', 'fake@example.invalid', ICCIDS[0]]) assert(!text.includes(forbidden));
});
test('dry-run事务控制用文本协议，业务查询仍参数化且没有FOR UPDATE', async () => {
  const db = new MockConnection();
  const result = await associate(db, input());
  assert.equal(result.state, 'dry-run-no-writes');
  assert.deepEqual(db.calls.filter(c => c.protocol === 'text').map(c => c.sql), [
    'SET TRANSACTION ISOLATION LEVEL SERIALIZABLE', 'START TRANSACTION READ ONLY'
  ]);
  assert(!db.calls.some(c => c.protocol === 'prepared' && /^(SET TRANSACTION|START TRANSACTION)/.test(c.sql)));
  assert(!db.calls.some(c => /FOR UPDATE/.test(c.sql)));
  const lookups = db.calls.filter(c => c.sql.includes('FROM sims WHERE iccid'));
  assert.equal(lookups.length, 11);
  assert(lookups.every(c => c.protocol === 'prepared' && c.sql.includes('iccid = ?') && !c.sql.includes(c.params[0])));
  assert.equal(db.writes, 0); assert.equal(db.commits, 0); assert.equal(db.rollbacks, 1);
});
test('apply事务辅助方法走文本协议，导入写入仍全部预处理并保留行锁', async () => {
  const db = new MockConnection({ sims: [], orders: [] });
  await associate(db, providerInput(), { apply: true });
  assert.deepEqual(db.calls.filter(c => c.protocol === 'text').map(c => c.sql), [
    'SET TRANSACTION ISOLATION LEVEL SERIALIZABLE', 'START TRANSACTION'
  ]);
  const writes = db.calls.filter(c => /^(INSERT|UPDATE)/.test(c.sql));
  assert.equal(writes.length, 22);
  assert(writes.every(c => c.protocol === 'prepared' && c.params.length > 0 && c.sql.includes('?')));
  assert(db.calls.some(c => c.protocol === 'prepared' && /FOR UPDATE/.test(c.sql)));
  assert.equal(db.commits, 1); assert.equal(db.rollbacks, 0);
});
test('设置隔离级别失败时不读写业务、不降级，保留去敏事务阶段并释放锁', async () => {
  const db = new MockConnection(); const query = db.query.bind(db);
  db.query = async sql => {
    if (sql.startsWith('SET TRANSACTION')) throw Object.assign(new Error('PRIVATE_CONNECTION_SECRET'), { code: 'ER_TEST' });
    return query(sql);
  };
  await assert.rejects(associate(db, input()), error => /TRANSACTION_BEGIN:ER_TEST/.test(error.message)
    && !error.message.includes('PRIVATE_CONNECTION_SECRET'));
  assert(!db.calls.some(c => c.sql.includes('FROM users WHERE username') || c.sql.startsWith('START TRANSACTION')));
  assert(db.calls.some(c => c.sql.includes('RELEASE_LOCK')));
  assert.equal(db.writes, 0); assert.equal(db.commits, 0); assert.equal(db.rollbacks, 0);
});
test('只读事务启动失败不得重试为读写事务或执行业务SQL', async () => {
  const db = new MockConnection(); const query = db.query.bind(db);
  db.query = async sql => {
    if (sql === 'START TRANSACTION READ ONLY') throw Object.assign(new Error('PRIVATE_SQL_SECRET'), { code: 'ER_UNSUPPORTED_PS' });
    return query(sql);
  };
  await assert.rejects(associate(db, input()), error => /TRANSACTION_BEGIN:ER_UNSUPPORTED_PS/.test(error.message)
    && !error.message.includes('PRIVATE_SQL_SECRET'));
  assert(!db.calls.some(c => c.sql.includes('FROM users WHERE username') || c.sql === 'START TRANSACTION'));
  assert(db.calls.some(c => c.sql.includes('RELEASE_LOCK')));
  assert.equal(db.writes, 0); assert.equal(db.commits, 0); assert.equal(db.rollbacks, 0);
});
test('目标账户缺失、停用、重名和大小写差异均无写入', async () => {
  for (const users of [[], [{ id: 7, username: 'molinus', email: 'f@example.invalid', status: 0 }],
    [{ id: 7, username: 'Molinus', email: 'f@example.invalid', status: 1 }],
    [{ id: 7, username: 'molinus', email: 'f@example.invalid', status: 1 }, { id: 8, username: 'molinus', email: 'f2@example.invalid', status: 1 }]]) {
    const db = new MockConnection({ users }); await assert.rejects(associate(db, input(), { apply: true }), /账户/); assert.equal(db.writes, 0);
  }
});
test('已有有效关联apply幂等，不创建订单或支付', async () => {
  const db = new MockConnection(); await associate(db, input(), { apply: true }); await associate(db, input(), { apply: true });
  assert.equal(db.writes, 0); assert.equal(db.commits, 2); assert.equal(db.orders.length, 1);
});
test('第11张卡缺失且无导出，之前十张不写入', async () => {
  const db = new MockConnection({ sims: ICCIDS.slice(0, 10).map((_, n) => sim(n)) });
  await assert.rejects(associate(db, input(), { apply: true }), /airalo_id/);
  assert.equal(db.writes, 0); assert.equal(db.commits, 0); assert.equal(db.rollbacks, 1);
});
test('重复本地SIM及孤立order_id安全拒绝', async () => {
  const duplicate = new MockConnection(); duplicate.sims.push(sim(0));
  await assert.rejects(associate(duplicate, input(), { apply: true }), /重复SIM/); assert.equal(duplicate.writes, 0);
  const orphan = new MockConnection(); orphan.sims[0].order_id = 999;
  await assert.rejects(associate(orphan, input(), { apply: true }), /孤立/); assert.equal(orphan.writes, 0);
});
test('他人SIM无旗标或无精确逐卡审批，拒绝', async () => {
  for (const opts of [{ apply: true }, { apply: true, allowTransfer: true }]) {
    const db = new MockConnection({ orders: [order({ user_id: 8 })] });
    await assert.rejects(associate(db, input(), opts), /归属他人/); assert.equal(db.writes, 0);
  }
  const i = input(); i.approvedTransfers = [{ iccid: ICCIDS[0], fromOrderId: '2', fromUserId: '8' }];
  const db = new MockConnection({ orders: [order({ user_id: 8 })] });
  await assert.rejects(associate(db, i, { apply: true, allowTransfer: true }), /归属他人/);
});
test('精确允许转移只拆白名单SIM，原订单/价款/其他SIM不动；重复执行幂等', async () => {
  const i = input(); i.approvedTransfers = ICCIDS.map(iccid => ({ iccid, fromOrderId: '1', fromUserId: '8' }));
  const old = order({ user_id: 8 }); const extra = { ...sim(0), id: 100, airalo_id: 9999, iccid: '990000000000001299' };
  const db = new MockConnection({ orders: [old], sims: [...ICCIDS.map((_, n) => sim(n)), extra] });
  await associate(db, i, { apply: true, allowTransfer: true });
  assert.deepEqual(db.orders[0], old); assert.deepEqual(db.sims.find(s => s.id === 100), extra);
  assert.equal(db.orders.length, 12);
  for (const o of db.orders.slice(1)) {
    assert.equal(o.price, 0); assert.equal(o.status, 'completed'); assert.equal(o.is_archived, 0);
    assert.equal(o.airalo_id, null); assert.equal(o.user_id, 7); assert.equal(o.quantity, 1);
    assert.equal(JSON.parse(o.description).complimentary, true);
  }
  const before = db.writes; await associate(db, i, { apply: true, allowTransfer: true }); assert.equal(db.writes, before);
  assert(!db.calls.some(c => /UPDATE orders|INSERT INTO `.*payment|UPDATE .*topup/i.test(c.sql)));
});
test('portal-only真实导出一次导入11张，一卡一个零收费订单；第二次不写入', async () => {
  const i = providerInput(); const db = new MockConnection({ sims: [], orders: [] });
  await associate(db, i, { apply: true }); assert.equal(db.orders.length, 11); assert.equal(db.sims.length, 11);
  assert(db.orders.every(o => o.price === 0 && o.airalo_id === null));
  const before = db.writes; await associate(db, i, { apply: true }); assert.equal(db.writes, before);
});
test('缺失真实套餐/来源订单不得伪造审核订单', async () => {
  const i = providerInput(); delete i.provider.orders[0].package_id;
  const db = new MockConnection({ sims: [], orders: [] });
  await assert.rejects(associate(db, i, { apply: true }), /package_id/); assert.equal(db.writes, 0);
  const missingSource = new MockConnection({ orders: [order({ is_archived: 1, airalo_id: null })] });
  await assert.rejects(associate(missingSource, input(), { apply: true }), /来源订单/); assert.equal(missingSource.writes, 0);
});
test('允许转移仍不迁移他人充值；同目标充值仅保留不改动', async () => {
  const other = new MockConnection({ topups: [{ id: 1, user_id: 8, iccid: ICCIDS[0], status: 'completed' }] });
  await assert.rejects(associate(other, input(), { apply: true, allowTransfer: true }), /他人充值/); assert.equal(other.writes, 0);
  const own = new MockConnection({ topups: [{ id: 1, user_id: 7, iccid: ICCIDS[0], status: 'completed' }] });
  const before = clone(own.topups); await associate(own, input(), { apply: true }); assert.deepEqual(own.topups, before);
});
test('未知直接SIM关联且涉及拆分，保守停止', async () => {
  const db = new MockConnection({ orders: [order({ is_archived: 1 })] });
  db.schema.tables.set('extra_records', new Map([['id', { t: 'extra_records', c: 'id' }], ['sim_id', { t: 'extra_records', c: 'sim_id' }]]));
  db.extraRelated = [{ id: 1, sim_id: 1 }];
  await assert.rejects(associate(db, input(), { apply: true }), /直接引用SIM/); assert.equal(db.writes, 0);
});
test('第11次写入异常使全部导入回滚，敏感数据库错误不外泄', async () => {
  const db = new MockConnection({ sims: [], orders: [] }); db.failureAtWrite = 11;
  await assert.rejects(associate(db, providerInput(), { apply: true }), e => e.message.includes('ER_TEST') && !e.message.includes('秘密'));
  assert.equal(db.orders.length, 0); assert.equal(db.sims.length, 0); assert.equal(db.commits, 0); assert.equal(db.rollbacks, 1);
});
test('安全预写报告失败不写DB，提交前报告失败全部回滚', async () => {
  const db = new MockConnection({ sims: [], orders: [] });
  await assert.rejects(associate(db, providerInput(), { apply: true }, async () => { throw new Error('secret'); }));
  assert.equal(db.writes, 0); assert.equal(db.commits, 0);
  const db2 = new MockConnection({ sims: [], orders: [] }); let calls = 0;
  await assert.rejects(associate(db2, providerInput(), { apply: true }, async () => { if (++calls === 2) throw new Error('secret'); }));
  assert.equal(db2.orders.length, 0); assert.equal(db2.sims.length, 0); assert.equal(db2.commits, 0);
});
test('提交阶段连接故障明确返回结果不确定而非成功或回滚断言', async () => {
  const db = new MockConnection(); const reports = [];
  db.commit = async () => { throw Object.assign(new Error('秘密连接信息'), { code: 'ECONNRESET' }); };
  await assert.rejects(associate(db, input(), { apply: true }, async r => reports.push(clone(r))), /提交结果不确定/);
  assert.equal(reports.at(-1).state, 'commit-outcome-unknown'); assert.equal(db.commits, 0);
});
test('schema缺列、数值ICCID、非InnoDB、触发器、缺唯一索引和外键均停止', async () => {
  for (const change of [db => db.schema.tables.get('orders').delete('description'),
    db => db.schema.tables.get('sims').get('iccid').type = 'bigint', db => db.engine = 'MyISAM',
    db => db.triggers = [{ t: 'sims' }], db => db.uniqueIndex = false, db => db.schema.fks = []]) {
    const db = new MockConnection(); change(db); await assert.rejects(associate(db, input(), { apply: true })); assert.equal(db.writes, 0);
  }
});
test('实际schema必填新字段、长度及数值精度阻止导入', async () => {
  const db = new MockConnection({ sims: [], orders: [] });
  db.schema.tables.get('orders').set('required_extra', { t: 'orders', c: 'required_extra', nullable: 'NO', def: null, extra: '' });
  await assert.rejects(associate(db, providerInput(), { apply: true }), /必填字段/); assert.equal(db.writes, 0);
  const s = schema(); s.tables.get('sims').get('matching_id').maxLen = 2;
  assert.throws(() => validateValues(s, 'sims', { matching_id: 'LONG' }), /列长度/);
  assert.throws(() => validateValues(s, 'orders', { price: '123456789.123' }), /精度/);
});
test('并发锁占用与fetch均禁止读写业务数据', async () => {
  const db = new MockConnection(); db.locked = 0;
  await assert.rejects(associate(db, input(), { apply: true }), /正在运行/); assert.equal(db.writes, 0);
  const fetched = new MockConnection(); await assert.rejects(associate(fetched, input(), { fetch: true }), /事务之前/);
  assert.equal(fetched.calls.length, 0);
});
test('逐卡审核标记稳定且不暴露ICCID', () => { assert.equal(tag(ICCIDS[0]).length, 12); assert.equal(tag(ICCIDS[0]), tag(ICCIDS[0])); });


test('字符列只需容纳本次白名单最长ICCID，不强迫已有18/20位列改为22位', async () => {
  const db = new MockConnection();
  db.schema.tables.get('sims').get('iccid').maxLen = 18;
  db.schema.tables.get('sim_topups').get('iccid').maxLen = 18;
  await associate(db, input());
  assert.equal(db.writes, 0);
});

test('已验证Airalo接口仅GET白名单11张，simable原订单聚合，不读取用户PII', async () => {
  const { fetchProviderInput } = require('./assign-review-esims.cjs');
  const calls = [];
  const enriched = await fetchProviderInput(input(), { AIRALO_ACCESS_TOKEN: 'offline-token' }, async (url, options) => {
    calls.push({ url, options });
    const iccid = decodeURIComponent(new URL(url).pathname.split('/').at(-1));
    const index = ICCIDS.indexOf(iccid);
    const s = sim(index); s.id = s.airalo_id;
    const original = { ...order(), id: 222, status: { slug: 'completed' }, user: { email: 'provider-secret@example.invalid' } };
    return { ok: true, status: 200, text: async () => JSON.stringify({ data: { ...s, recycled: false, recycled_at: null, order: null, simable: original } }) };
  });
  assert.equal(calls.length, 11);
  assert(calls.every(call => call.options.method === 'GET' && call.options.redirect === 'error'));
  assert(calls.every(call => call.url.startsWith('https://partners-api.airalo.com/v2/sims/')));
  assert.equal(enriched.provider.orders.length, 1);
  assert.equal(normalizeInput(enriched).exports.size, 11);
  assert(!JSON.stringify(enriched).includes('provider-secret'));
  const db = new MockConnection({ sims: [], orders: [] });
  await associate(db, enriched, { apply: true });
  assert.equal(db.sims.length, 11); assert.equal(db.orders.length, 11);
});

test('Airalo只读取卡拒绝缺Token、门户404、错误ICCID和已回收卡，不泄漏凭据', async () => {
  const { fetchProviderInput } = require('./assign-review-esims.cjs');
  let calls = 0;
  await assert.rejects(fetchProviderInput(input(), {}, async () => { calls++; }), /AIRALO_ACCESS_TOKEN/);
  assert.equal(calls, 0);
  await assert.rejects(fetchProviderInput(input(), { AIRALO_ACCESS_TOKEN: 'offline-token' }, async () => ({ ok: false, status: 404 })), /HTTP 404/);
  for (const data of [{ iccid: 'wrong' }, { iccid: ICCIDS[0], recycled: true }]) {
    await assert.rejects(fetchProviderInput(input(), { AIRALO_ACCESS_TOKEN: 'offline-token' }, async () => ({ ok: true, text: async () => JSON.stringify({data}) })), /ICCID|回收/);
  }
  await assert.rejects(fetchProviderInput(input(), { AIRALO_ACCESS_TOKEN: 'offline-token' }, async () => { throw new Error('offline-token secret detail'); }), error => !error.message.includes('secret detail') && !error.message.includes('offline-token'));
});

test('签名二维码URL变化可刷新，但真实LPA/激活ID不一致仍拒绝', () => {
  const original = { ...sim(0), qrcode_url: 'https://qr.example.invalid/old' };
  const exported = { ...original, id: original.airalo_id, qrcode_url: 'https://qr.example.invalid/new' };
  assert.equal(cleanSim(original, exported, ICCIDS[0]).qrcode_url, exported.qrcode_url);
  assert.throws(() => cleanSim(original, { ...exported, matching_id: 'wrong' }, ICCIDS[0]), /冲突/);
});


function startupFixture(t, mysqlSource = 'throw new Error("CHECK_ENV_MUST_NOT_LOAD_MYSQL");') {
  const fs = require('node:fs'), path = require('node:path');
  const privateRoot = path.resolve(__dirname, '../../.tools');
  fs.mkdirSync(privateRoot, { recursive: true });
  const root = fs.mkdtempSync(path.join(privateRoot, 'review-startup-test-'));
  const backend = path.join(root, 'After-end');
  fs.mkdirSync(path.join(backend, 'node_modules/mysql2'), { recursive: true });
  fs.mkdirSync(path.join(backend, 'node_modules/dotenv'), { recursive: true });
  fs.writeFileSync(path.join(backend, 'package.json'), '{"name":"offline-backend"}');
  fs.writeFileSync(path.join(backend, 'node_modules/mysql2/promise.js'), mysqlSource);
  fs.writeFileSync(path.join(backend, 'node_modules/dotenv/index.js'), 'exports.config=()=>({parsed:{}});');
  const json = path.join(root, 'review-esims.json'), env = path.join(root, 'review-db.env');
  fs.writeFileSync(json, JSON.stringify(input())); fs.writeFileSync(env, '# offline fixture only\n');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return { root, backend, json, env };
}
async function withStartupEnv(operation) {
  const fake = { DB_HOST: 'fake.invalid', DB_PORT: '3306', DB_USER: 'offline-user', DB_PASSWORD: 'OFFLINE_SECRET_PASSWORD', DB_NAME: 'offline-db', AIRALO_ACCESS_TOKEN: 'OFFLINE_SECRET_TOKEN' };
  const before = Object.fromEntries(Object.keys(fake).map(key => [key, process.env[key]]));
  Object.assign(process.env, fake);
  try { return await operation(); }
  finally { for (const [key, value] of Object.entries(before)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } }
}

test('输入缺失/错误JSON显示明确路径，不显示文件正文或卡号', t => {
  const { readInput } = require('./assign-review-esims.cjs');
  const fs = require('node:fs'), path = require('node:path');
  const f = startupFixture(t);
  assert.throws(() => readInput(path.join(f.root, 'missing.json')), /INPUT:ENOENT.*单独复制/);
  fs.writeFileSync(f.json, '{ "password": "DO_NOT_ECHO_ME" invalid');
  assert.throws(() => readInput(f.json), error => /INPUT:INVALID_JSON/.test(error.message) && !error.message.includes('DO_NOT_ECHO_ME'));
});

test('After-end节点依赖可由--deps-dir解析，无须在脚本副本目录重复安装', t => {
  const { dependencyRequire, dependencyPath } = require('./assign-review-esims.cjs');
  const path = require('node:path'), fs = require('node:fs');
  const f = startupFixture(t);
  const dep = dependencyRequire(f.backend);
  assert.equal(dependencyPath(dep, 'mysql2/promise'), path.join(f.backend, 'node_modules/mysql2/promise.js'));
  const empty = path.join(f.root, 'backend'); fs.mkdirSync(empty);
  assert.throws(() => dependencyPath(dependencyRequire(empty), 'mysql2/promise'), /DEPENDENCY:MODULE_NOT_FOUND.*After-end/);
});

test('环境文件缺失在依赖和数据库前报错，不显示凭据', async t => {
  const { main } = require('./assign-review-esims.cjs');
  const path = require('node:path'); const f = startupFixture(t);
  await assert.rejects(main(['--check-env','--input',f.json,'--env-file',path.join(f.root,'missing.env'),'--deps-dir',f.backend]), /ENV_FILE:ENOENT/);
});

test('--check-env只解析mysql模块，不加载驱动、不联网、不写报告，不显示变量值', async t => {
  const { main } = require('./assign-review-esims.cjs'); const f = startupFixture(t);
  const logs = [], oldLog = console.log;
  try {
    console.log = message => logs.push(message);
    await withStartupEnv(() => main(['--check-env','--fetch','--input',f.json,'--env-file',f.env,'--deps-dir',f.backend]));
  } finally { console.log = oldLog; }
  const output = logs.join('\n');
  assert(output.includes('启动预检通过')); assert(output.includes('After-end'));
  assert(!output.includes('OFFLINE_SECRET_PASSWORD') && !output.includes('OFFLINE_SECRET_TOKEN') && !output.includes(ICCIDS[0]));
  assert.throws(() => parseArgs(['--check-env','--apply']), /不得与--apply/);
});

test('数据库认证/网络诊断给出安全错误码及建议，不输出原始错误正文', () => {
  const { diagnosticMessage } = require('./assign-review-esims.cjs');
  for (const code of ['ER_ACCESS_DENIED_ERROR','ER_BAD_DB_ERROR','ECONNREFUSED','ETIMEDOUT','ENOTFOUND','MODULE_NOT_FOUND']) {
    const message = diagnosticMessage({ code, message: 'SECRET_PASSWORD mysql://secret-user@private-host' }, 'DB_CONNECT');
    assert(message.includes(code)); assert(!message.includes('SECRET_PASSWORD') && !message.includes('private-host'));
  }
});

test('真实CLI数据库连接失败保留DB_CONNECT阶段，不吞成通用错误', async t => {
  const { main } = require('./assign-review-esims.cjs');
  const f = startupFixture(t, 'exports.createConnection=async()=>{throw Object.assign(new Error("PRIVATE_PASSWORD"),{code:"ECONNREFUSED"});};');
  await withStartupEnv(async () => {
    await assert.rejects(main(['--input',f.json,'--env-file',f.env,'--deps-dir',f.backend]), error => /DB_CONNECT:ECONNREFUSED/.test(error.message) && !error.message.includes('PRIVATE_PASSWORD'));
  });
});

function tenInput(withProvider = false) {
  const i = withProvider ? providerInput() : input();
  i.iccids = i.iccids.slice(1); i.expectedCount = 10; return i;
}
test('支持显式10张清单，不允许只删ICCID而未同步expectedCount或其他卡数', () => {
  assert.equal(normalizeInput(tenInput()).iccids.length, 10);
  const wrong = input(); wrong.iccids.shift(); assert.throws(() => normalizeInput(wrong), /expectedCount/);
  for (const count of [0, 9, 12, '10', undefined]) {
    const i = tenInput(); i.expectedCount = count; assert.throws(() => normalizeInput(i));
  }
});
test('10张fetch只GET剩余白名单，不请求被排除的卡，不重新下单', async () => {
  const { fetchProviderInput } = require('./assign-review-esims.cjs'); const requested = [];
  const enriched = await fetchProviderInput(tenInput(), { AIRALO_ACCESS_TOKEN: 'offline-token' }, async (url, options) => {
    assert.equal(options.method, 'GET'); const iccid = decodeURIComponent(new URL(url).pathname.split('/').at(-1)); requested.push(iccid);
    const index = ICCIDS.indexOf(iccid), s = sim(index); s.id = s.airalo_id;
    return { ok: true, status: 200, text: async () => JSON.stringify({ data: { ...s, order: { ...order(), id: 222 } } }) };
  });
  assert.deepEqual(requested, ICCIDS.slice(1)); assert.equal(enriched.expectedCount, 10);
  assert.equal(normalizeInput(enriched).exports.size, 10); assert(!requested.includes(ICCIDS[0]));
});
test('10卡导入dry-run零写入，报告为10张，不查询或改变用户9原卡', async () => {
  const old = order({ user_id: 9 }), kept = sim(0), db = new MockConnection({ sims: [kept], orders: [old] });
  const result = await associate(db, tenInput(true));
  assert.equal(result.expectedCount, 10); assert.equal(result.cards.length, 10); assert.equal(db.writes, 0);
  assert.deepEqual(db.sims, [kept]); assert.deepEqual(db.orders, [old]);
  assert(!db.calls.some(c => c.params.includes(ICCIDS[0])));
  assert(result.cards.every(c => c.action === 'import-to-complimentary-review-order'));
});
test('10卡apply只导入剩余10张给molinus，用户9的卡和订单原样保留，重跑幂等', async () => {
  const old = order({ user_id: 9 }), kept = sim(0), db = new MockConnection({ sims: [kept], orders: [old] });
  const result = await associate(db, tenInput(true), { apply: true });
  assert.equal(result.expectedCount, 10); assert.equal(result.state, 'committed');
  assert.equal(db.sims.length, 11); assert.equal(db.orders.length, 11);
  assert.deepEqual(db.sims.find(s => s.iccid === ICCIDS[0]), kept); assert.deepEqual(db.orders[0], old);
  assert(db.orders.slice(1).every(o => o.user_id === 7 && o.price === 0 && o.quantity === 1 && o.airalo_id === null));
  assert(!db.calls.some(c => c.params.includes(ICCIDS[0])));
  const before = db.writes; await associate(db, tenInput(true), { apply: true }); assert.equal(db.writes, before);
});
test('10卡最后一张缺少真实导出或最后写入失败，不留下部分导入，也不碰用户9原卡', async () => {
  const old = order({ user_id: 9 }), kept = sim(0), i = tenInput(true); i.provider.orders[0].sims.pop();
  const db = new MockConnection({ sims: [kept], orders: [old] });
  await assert.rejects(associate(db, i, { apply: true }), /airalo_id/); assert.equal(db.writes, 0);
  const failed = new MockConnection({ sims: [kept], orders: [old] }); failed.failureAtWrite = 20;
  await assert.rejects(associate(failed, tenInput(true), { apply: true }), /ER_TEST/);
  assert.deepEqual(failed.sims, [kept]); assert.deepEqual(failed.orders, [old]); assert.equal(failed.commits, 0);
});

const FAKE_AUTH = { AIRALO_CLIENT_ID: 'offline-client-id', AIRALO_CLIENT_SECRET: 'offline-secret-&=+#' };
test('客户端凭据用官方URL编码POST换取Bearer Token，不把Client Secret当Token', async () => {
  const { requestAiraloToken } = require('./assign-review-esims.cjs'); let calls = 0;
  const token = await requestAiraloToken(FAKE_AUTH, async (url, options) => {
    calls++; assert.equal(url, 'https://partners-api.airalo.com/v2/token'); assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error'); assert.equal(options.headers['Content-Type'], 'application/x-www-form-urlencoded');
    const form = new URLSearchParams(options.body);
    assert.equal(form.get('client_id'), FAKE_AUTH.AIRALO_CLIENT_ID); assert.equal(form.get('client_secret'), FAKE_AUTH.AIRALO_CLIENT_SECRET);
    assert.equal(form.get('grant_type'), 'client_credentials'); assert(!options.headers.Authorization);
    return { ok: true, text: async () => JSON.stringify({ data: { access_token: 'offline-issued-token', token_type: 'Bearer', expires_in: 86400 } }) };
  });
  assert.equal(token, 'offline-issued-token'); assert.equal(calls, 1);
});
test('单个客户端凭据拒绝，不请求网络；无客户端凭据时仍可使用显式Token', async () => {
  const { requestAiraloToken } = require('./assign-review-esims.cjs'); let calls = 0;
  const fetch = async () => { calls++; throw new Error('MUST_NOT_FETCH'); };
  for (const env of [{ AIRALO_CLIENT_ID: 'only-id' }, { AIRALO_CLIENT_SECRET: 'only-secret' }]) {
    await assert.rejects(requestAiraloToken(env, fetch), /同时设置/);
  }
  assert.equal(await requestAiraloToken({ AIRALO_ACCESS_TOKEN: 'offline-manual-token' }, fetch), 'offline-manual-token');
  assert.equal(calls, 0);
});
test('认证401/422/429、网络错误或无效响应停止，错误不泄漏Client Secret或响应正文', async () => {
  const { requestAiraloToken, fetchProviderInput } = require('./assign-review-esims.cjs');
  for (const status of [401, 422, 429]) {
    await assert.rejects(requestAiraloToken(FAKE_AUTH, async () => ({ ok: false, status, text: async () => { throw new Error('MUST_NOT_READ_AUTH_ERROR'); } })),
      error => error.message.includes('HTTP_' + status) && !error.message.includes(FAKE_AUTH.AIRALO_CLIENT_SECRET));
  }
  await assert.rejects(requestAiraloToken(FAKE_AUTH, async () => { throw new Error(FAKE_AUTH.AIRALO_CLIENT_SECRET); }), /AIRALO_AUTH:NETWORK/);
  for (const payload of ['PRIVATE_INVALID_JSON', JSON.stringify({ data: { access_token: 'PRIVATE_TOKEN', token_type: 'wrong' } })]) {
    await assert.rejects(requestAiraloToken(FAKE_AUTH, async () => ({ ok: true, text: async () => payload })),
      error => /INVALID_RESPONSE/.test(error.message) && !error.message.includes('PRIVATE_'));
  }
  await assert.rejects(fetchProviderInput(tenInput(), { AIRALO_ACCESS_TOKEN: 'offline-token' }, async () => ({ ok: false, status: 401 })),
    error => error.message.includes('401不代表门户购卡') && !error.message.includes('门户卡可能需要真实导出'));
});
test('显式constant.js只取两个Airalo字段，不采用其中DB_CONFIG或修改原环境', t => {
  const { providerAuthEnv, dependencyRequire } = require('./assign-review-esims.cjs');
  const fs = require('node:fs'), path = require('node:path'), f = startupFixture(t);
  const config = path.join(f.root, 'constant.js');
  fs.writeFileSync(config, 'module.exports={AIRALO_CLIENT_ID:"offline-config-id",AIRALO_CLIENT_SECRET:"offline-config-secret",DB_CONFIG:{user:"DO_NOT_USE_DB_CONFIG"},AIRALO_ACCESS_TOKEN:"DO_NOT_USE_CONFIG_TOKEN"};');
  const env = { DB_USER: 'original-db-user', AIRALO_ACCESS_TOKEN: 'old-manual-token', AIRALO_CLIENT_ID: 'old-id', AIRALO_CLIENT_SECRET: 'old-secret' };
  const selected = providerAuthEnv({ airaloConfig: config }, dependencyRequire(f.backend), env);
  assert.equal(selected.AIRALO_CLIENT_ID, 'offline-config-id'); assert.equal(selected.AIRALO_CLIENT_SECRET, 'offline-config-secret');
  assert.equal(selected.DB_USER, 'original-db-user'); assert(!selected.DB_CONFIG); assert.equal(env.AIRALO_CLIENT_ID, 'old-id');
  assert.equal(parseArgs(['--fetch', '--airalo-config', config]).airaloConfig, config);
  assert.throws(() => parseArgs(['--airalo-config', config]), /仅用于--fetch/);
});
test('配置预检可读可信常量但不认证、不加载mysql驱动、不显示配置值', async t => {
  const { main } = require('./assign-review-esims.cjs'); const fs = require('node:fs'), path = require('node:path'), f = startupFixture(t);
  const config = path.join(f.root, 'constant.js'); fs.writeFileSync(config, 'module.exports={AIRALO_CLIENT_ID:"PRIVATE_CLIENT_ID",AIRALO_CLIENT_SECRET:"PRIVATE_CLIENT_SECRET"};');
  const log = console.log, fetch = globalThis.fetch, logs = [];
  try {
    console.log = message => logs.push(message); globalThis.fetch = async () => { throw new Error('CHECK_ENV_MUST_NOT_FETCH'); };
    await withStartupEnv(() => main(['--check-env', '--fetch', '--airalo-config', config, '--input', f.json, '--env-file', f.env, '--deps-dir', f.backend]));
  } finally { console.log = log; globalThis.fetch = fetch; }
  assert(logs.join('\n').includes('Client ID + Client Secret'));
  for (const secret of ['PRIVATE_CLIENT_ID', 'PRIVATE_CLIENT_SECRET', 'OFFLINE_SECRET_TOKEN']) assert(!logs.join('\n').includes(secret));
});
test('客户端模式一趟认证后10次GET复用Token，旧Token忽略且输出没有Token或Secret', async () => {
  const { fetchProviderInput } = require('./assign-review-esims.cjs'); let authCalls = 0, simCalls = 0;
  const enriched = await fetchProviderInput(tenInput(), { ...FAKE_AUTH, AIRALO_ACCESS_TOKEN: 'old-wrong-token' }, async (url, options) => {
    if (options.method === 'POST') { authCalls++; return { ok: true, text: async () => JSON.stringify({ data: { token_type: 'Bearer', access_token: 'offline-fresh-token' } }) }; }
    assert.equal(options.method, 'GET'); assert.equal(options.headers.Authorization, 'Bearer offline-fresh-token'); simCalls++;
    const iccid = decodeURIComponent(new URL(url).pathname.split('/').at(-1)); assert.notEqual(iccid, ICCIDS[0]);
    const s = sim(ICCIDS.indexOf(iccid)); s.id = s.airalo_id;
    return { ok: true, text: async () => JSON.stringify({ data: { ...s, order: { ...order(), id: 222 } } }) };
  });
  assert.equal(authCalls, 1); assert.equal(simCalls, 10); assert.equal(normalizeInput(enriched).exports.size, 10);
  const text = JSON.stringify(enriched);
  for (const secret of ['offline-fresh-token', 'old-wrong-token', FAKE_AUTH.AIRALO_CLIENT_SECRET]) assert(!text.includes(secret));
});
test('真实CLI令牌认证失败必须停在数据库连接之前', async t => {
  const { main } = require('./assign-review-esims.cjs'); const fs = require('node:fs'), path = require('node:path');
  const f = startupFixture(t, 'exports.createConnection=async()=>{throw new Error("DATABASE_MUST_NOT_CONNECT");};');
  const config = path.join(f.root, 'constant.js'); fs.writeFileSync(config, 'module.exports={AIRALO_CLIENT_ID:"offline-id",AIRALO_CLIENT_SECRET:"offline-secret"};');
  const fetch = globalThis.fetch; let calls = 0;
  try {
    globalThis.fetch = async (url, options) => { calls++; assert.equal(url, 'https://partners-api.airalo.com/v2/token'); assert.equal(options.method, 'POST'); return { ok: false, status: 401 }; };
    await withStartupEnv(() => assert.rejects(main(['--fetch', '--airalo-config', config, '--input', f.json, '--env-file', f.env, '--deps-dir', f.backend]),
      error => /AIRALO_AUTH:HTTP_401/.test(error.message) && !error.message.includes('DATABASE_MUST_NOT_CONNECT')));
  } finally { globalThis.fetch = fetch; }
  assert.equal(calls, 1);
});
