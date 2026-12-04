'use strict';
// 只读审计：按私有11卡清单查所有本地归属，不查密码/安装资料，不转移卡片。
const path = require('node:path');
const { normalizeInput, readInput, tag, dependencyRequire, loadDependency, readableFile,
  dbOptions, diagnosticMessage, reportWriter, ReviewError } = require('./assign-review-esims.cjs');
const ROOT = path.resolve(__dirname, '../..');
function check(ok, message) { if (!ok) throw new ReviewError(message); }
function parseArgs(args) {
  const options = { input: path.join(ROOT, '.tools/review-esims.json') };
  const valued = { '--input': 'input', '--env-file': 'envFile', '--deps-dir': 'depsDir', '--report': 'report' };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]; check(!seen.has(arg), '参数不能重复。'); seen.add(arg);
    if (arg === '--help') options.help = true;
    else if (valued[arg]) {
      check(args[i + 1] && !args[i + 1].startsWith('--'), arg + '缺少路径。');
      options[valued[arg]] = path.resolve(args[++i]);
    } else throw new ReviewError('只支持只读查询参数；不支持--apply、--reset、--fetch或转移操作。');
  }
  return options;
}
function stringId(value) { return value === null || value === undefined ? null : String(value); }
function buildReport(input, rows) {
  const buckets = new Map(input.iccids.map(iccid => [iccid, []]));
  for (const row of rows) {
    check(typeof row.iccid === 'string' && buckets.has(row.iccid), '数据库返回了清单外或非字符串的卡号；未输出原始数据。');
    buckets.get(row.iccid).push(row);
  }
  const cards = [], users = new Map();
  let found = 0, missing = 0, broken = 0, duplicate = 0;
  for (const [index, iccid] of input.iccids.entries()) {
    const matches = buckets.get(iccid);
    const card = { index: index + 1, cardTag: tag(iccid), iccidLast4: iccid.slice(-4), localRowCount: matches.length, records: [] };
    if (!matches.length) missing++;
    else found++;
    if (matches.length > 1) duplicate++;
    let brokenCard = false;
    for (const row of matches) {
      const result = row.joined_order_id == null ? 'missing-order' : row.user_id == null ? 'missing-user' : 'found';
      if (result !== 'found') brokenCard = true;
      card.records.push({ simId: stringId(row.sim_id), orderId: stringId(row.order_id),
        orderUserId: stringId(row.order_user_id), userId: stringId(row.user_id),
        username: row.username ?? null, loginEmail: row.email ?? null, userStatus: row.user_status ?? null,
        orderStatus: row.order_status ?? null, orderArchived: row.order_archived ?? null, result });
      if (result !== 'found') continue;
      const userId = stringId(row.user_id);
      if (!users.has(userId)) users.set(userId, { userId, username: row.username ?? null, loginEmail: row.email ?? null,
        userStatus: row.user_status ?? null, cardTags: new Set(), completedUnarchivedTags: new Set(), orderIds: new Set() });
      const user = users.get(userId); user.cardTags.add(card.cardTag); user.orderIds.add(stringId(row.order_id));
      if (row.order_status === 'completed' && row.order_archived != null && Number(row.order_archived) === 0) {
        user.completedUnarchivedTags.add(card.cardTag);
      }
    }
    if (brokenCard) broken++;
    cards.push(card);
  }
  const owners = [...users.values()].map(user => ({ userId: user.userId, username: user.username,
    loginEmail: user.loginEmail, userStatus: user.userStatus, cardCountInList: user.cardTags.size,
    completedUnarchivedCardCount: user.completedUnarchivedTags.size, cardTags: [...user.cardTags], orderIds: [...user.orderIds] }));
  return { version: 1, queriedAt: new Date().toISOString(), mode: 'read-only',
    statusEvidence: 'Not active仅为原截图声明；未查询供应商实时激活状态。',
    countScope: '只统计这' + input.expectedCount + '张白名单卡，不代表用户的全部卡数。',
    expectedCount: input.iccids.length, foundLocalCards: found, missingLocalCards: missing,
    brokenRelationCards: broken, duplicateLocalCards: duplicate,
    user9CardCountInList: owners.find(user => user.userId === '9')?.cardCountInList || 0,
    otherUserIds: owners.filter(user => user.userId !== '9').map(user => user.userId), cards, users: owners };
}
async function lookupOwners(conn, rawInput) {
  const input = normalizeInput(rawInput);
  let transaction = false;
  try {
    // 固定控制语句走query；不使用任何写入、排他锁或供应商请求。
    await conn.query('START TRANSACTION READ ONLY'); transaction = true;
    const [rows] = await conn.execute(`SELECT s.iccid, s.id AS sim_id, s.order_id,
      o.id AS joined_order_id, o.user_id AS order_user_id, o.status AS order_status, o.is_archived AS order_archived,
      u.id AS user_id, u.username, u.email, u.status AS user_status
      FROM sims s LEFT JOIN orders o ON o.id = s.order_id LEFT JOIN users u ON u.id = o.user_id
      WHERE s.iccid IN (${input.iccids.map(() => '?').join(', ')}) LIMIT 1001`, input.iccids);
    check(rows.length <= 1000, '白名单卡对应本地记录超过1000条；需要先审查重复数据，未输出部分结果。');
    return buildReport(input, rows);
  } finally {
    if (transaction) {
      try { await conn.rollback(); }
      catch { throw new ReviewError('只读事务结束确认失败；没有执行数据库写入，请检查连接后重新查询。'); }
    }
  }
}
function printReport(report) {
  const labels = { found: '找到用户', 'missing-order': '原订单缺失', 'missing-user': '用户记录缺失' };
  const cards = report.cards.flatMap(card => (card.records.length ? card.records : [{ result: 'missing-local' }]).map(row => ({
    序号: card.index, 卡标记: card.cardTag, 尾号: card.iccidLast4,
    SIM_ID: row.simId || '-', 订单_ID: row.orderId || '-', 订单用户_ID: row.orderUserId || '-',
    用户_ID: row.userId || '-', 用户名: row.username || '-', 登录邮箱: row.loginEmail || '-',
    用户状态: row.userStatus ?? '-', 订单状态: row.orderStatus ?? '-', 已归档: row.orderArchived ?? '-',
    结果: row.result === 'missing-local' ? '本地找不到' : labels[row.result], 本地记录数: card.localRowCount
  })));
  console.log('逐卡归属（本次清单' + report.expectedCount + '张；不显示完整ICCID或安装码）：'); console.table(cards);
  console.log('用户汇总（仅清单内卡数，不是用户全部卡数）：');
  console.table(report.users.map(user => ({ 用户_ID: user.userId, 用户名: user.username || '-', 登录邮箱: user.loginEmail || '-',
    用户状态: user.userStatus ?? '-', 清单内卡数: user.cardCountInList, 已完成且未归档卡数: user.completedUnarchivedCardCount,
    订单_ID: user.orderIds.join(',') })));
  console.log('用户9匹配卡数：' + report.user9CardCountInList + '；其他用户ID：' + (report.otherUserIds.join(', ') || '无已查明用户'));
  console.log('本地找到：' + report.foundLocalCards + '；本地缺失：' + report.missingLocalCards
    + '；订单/用户断链：' + report.brokenRelationCards + '；重复卡记录：' + report.duplicateLocalCards);
  console.log(report.statusEvidence); console.log('只读查询完成；未改密码、订单、SIM或账户归属。');
}
async function main(args = process.argv.slice(2)) {
  let conn, stage = 'ARGUMENTS';
  try {
    const options = parseArgs(args);
    if (options.help) {
      console.log('用法：node After-end/scripts/review-esim-owners.cjs --deps-dir After-end --input .tools/review-esims.json --env-file .tools/review-db.env [--report .tools/新报告.json]\n只读查询本次清单10或11张卡的本地用户归属；不修改密码、不转移卡、不查询实时激活状态。'); return;
    }
    stage = 'INPUT'; const input = readInput(options.input); normalizeInput(input);
    stage = 'DEPENDENCY'; const dependency = dependencyRequire(options.depsDir);
    if (options.envFile) {
      stage = 'ENV_FILE'; readableFile(options.envFile, 'ENV_FILE', 1024 * 1024);
      const result = loadDependency(dependency, 'dotenv').config({ path: options.envFile, quiet: true, override: false });
      check(!result.error, '环境文件加载失败；未输出其中内容。');
    }
    stage = 'DB_CONFIG'; const config = dbOptions(process.env);
    stage = 'REPORT_PATH'; const save = options.report ? reportWriter(options.report) : null;
    stage = 'DEPENDENCY'; const mysql = loadDependency(dependency, 'mysql2/promise');
    stage = 'DB_CONNECT'; conn = await mysql.createConnection(config);
    stage = 'OWNER_LOOKUP'; const report = await lookupOwners(conn, input);
    if (save) { stage = 'REPORT_WRITE'; await save(report); }
    stage = 'OUTPUT'; printReport(report);
    if (save) console.log('私有报告：' + options.report + '（含用户名与邮箱，请勿提交Git或公开分享）');
    return report;
  } catch (error) { throw new ReviewError(diagnosticMessage(error, stage)); }
  finally { if (conn) { try { await conn.end(); } catch { /* 保留主诊断。 */ } } }
}
module.exports = { parseArgs, buildReport, lookupOwners, printReport, main };
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
