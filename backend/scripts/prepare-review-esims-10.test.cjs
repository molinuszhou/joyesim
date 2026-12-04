'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { subset, main } = require('./prepare-review-esims-10.cjs');
const { tag } = require('./assign-review-esims.cjs');
function input() { return { version: 1, targetUsername: 'molinus', expectedCount: 11, screenshotStatus: 'Not active',
  iccids: Array.from({ length: 11 }, (_, i) => '9900000000000000' + String(i).padStart(2, '0')), approvedTransfers: [] }; }
test('指定卡标记只排除1张，expectedCount变10且不修改原对象', () => {
  const original = input(), snapshot = JSON.stringify(original);
  original.approvedTransfers.push({ iccid: original.iccids[0], fromOrderId: '2', fromUserId: '9' });
  const before = JSON.stringify(original), out = subset(original, tag(original.iccids[0]));
  assert.equal(out.expectedCount, 10); assert.equal(out.iccids.length, 10); assert(!out.iccids.includes(original.iccids[0]));
  assert.equal(out.approvedTransfers.length, 0); assert.equal(JSON.stringify(original), before); assert(snapshot.length > 0);
});
test('未知标记或已经10张的文件拒绝，不猜测需要排除哪张', () => {
  const original = input(); assert.throws(() => subset(original, 'ffffffffffff'), /唯一匹配/);
  const ten = subset(original, tag(original.iccids[0])); assert.throws(() => subset(ten, tag(ten.iccids[0])), /原11张/);
});
test('CLI仅创建新私有JSON，不覆盖原文件或同名文件，不输出完整卡号', t => {
  const fs = require('node:fs'), path = require('node:path');
  const dir = path.resolve(__dirname, '../../.tools'); fs.mkdirSync(dir, { recursive: true });
  const suffix = require('node:crypto').randomBytes(8).toString('hex');
  const source = path.join(dir, 'prepare-source-' + suffix + '.json'), target = path.join(dir, 'prepare-target-' + suffix + '.json');
  const original = input(), text = JSON.stringify(original); fs.writeFileSync(source, text);
  t.after(() => { fs.rmSync(source, { force: true }); fs.rmSync(target, { force: true }); });
  const logs = [], log = console.log;
  try { console.log = value => logs.push(value); main(['--input', source, '--output', target, '--exclude-card-tag', tag(original.iccids[0])]); }
  finally { console.log = log; }
  assert.equal(fs.readFileSync(source, 'utf8'), text); assert.equal(JSON.parse(fs.readFileSync(target, 'utf8')).expectedCount, 10);
  assert.throws(() => main(['--input', source, '--output', target, '--exclude-card-tag', tag(original.iccids[0])]), error => error.code === 'EEXIST');
  assert.throws(() => main(['--input', source, '--output', source, '--exclude-card-tag', tag(original.iccids[0])]), /不能覆盖/);
  for (const iccid of original.iccids) assert(!logs.join('\n').includes(iccid));
});
