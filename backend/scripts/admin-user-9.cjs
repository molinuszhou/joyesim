'use strict';
// 独立运维工具：仅用户ID 9，不导入业务database.js、不调用公开重置接口。
const path = require('node:path');
const readline = require('node:readline');
const { Writable } = require('node:stream');
const {
  dependencyRequire, loadDependency, readableFile, dbOptions, diagnosticMessage, ReviewError
} = require('./assign-review-esims.cjs');
const USER_ID = '9';
function check(ok, message) { if (!ok) throw new ReviewError(message); }
function parseArgs(args) {
  const options = { reset: false };
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    check(!seen.has(arg), '参数不能重复。'); seen.add(arg);
    if (arg === '--reset') options.reset = true;
    else if (arg === '--help') options.help = true;
    else if (arg === '--env-file' || arg === '--deps-dir') {
      check(args[i + 1] && !args[i + 1].startsWith('--'), arg + '缺少路径。');
      options[arg === '--env-file' ? 'envFile' : 'depsDir'] = path.resolve(args[++i]);
    } else throw new ReviewError('未知参数；不支持通过命令行或环境变量传入新密码。');
  }
  return options;
}
function validatePassword(password) {
  check(typeof password === 'string' && password.length >= 12 && Buffer.byteLength(password, 'utf8') <= 72
    && !/[\r\n\0]/.test(password), '新密码须至少12个字符、UTF-8不超过72字节，且不含换行或空字符。');
}
async function getUser(conn, forUpdate = false) {
  const [users] = await conn.execute('SELECT id, username, email, status FROM users WHERE id = ?'
    + (forUpdate ? ' FOR UPDATE' : ''), [USER_ID]);
  check(users.length === 1 && String(users[0].id) === USER_ID, '未找到唯一的用户ID 9；未更改密码。');
  return users[0];
}
async function resetPassword(conn, bcrypt, password, expectedUser) {
  validatePassword(password);
  check(expectedUser && String(expectedUser.id) === USER_ID, '只允许重置已查询确认的用户ID 9。');
  const hashed = await bcrypt.hash(password, 10);
  check(typeof hashed === 'string' && /^\$2[aby]\$10\$[./A-Za-z0-9]{53}$/.test(hashed), 'bcrypt输出格式不正确；未更新密码。');
  let transaction = false, commitAttempted = false, committed = false;
  try {
    await conn.beginTransaction(); transaction = true;
    const user = await getUser(conn, true);
    check(user.username === expectedUser.username && user.email === expectedUser.email
      && String(user.status) === String(expectedUser.status), '查询后账户信息发生变化；已停止，请重新查询确认。');
    const [updated] = await conn.execute('UPDATE users SET password = ? WHERE id = ?', [hashed, USER_ID]);
    check(updated.affectedRows === 1, '密码更新影响行数不是1；事务将回滚。');
    const [verified] = await conn.execute('SELECT password FROM users WHERE id = ?', [USER_ID]);
    check(verified.length === 1 && await bcrypt.compare(password, verified[0].password), '新密码验证失败；事务将回滚。');
    commitAttempted = true;
    await conn.commit(); transaction = false; committed = true;
    return user;
  } catch (error) {
    if (transaction) {
      try { await conn.rollback(); }
      catch { throw new ReviewError('事务回滚确认失败；请检查用户ID 9，不能假定密码未变化。'); }
    }
    if (commitAttempted && !committed) throw new ReviewError('提交结果不确定；请先尝试用新密码登录，勿盲目重试。');
    throw error;
  }
}
function hiddenPassword(prompt) {
  check(process.stdin.isTTY && process.stdout.isTTY, '密码重置须在交互式终端执行；不要管道输入或重定向输出。');
  return new Promise((resolve, reject) => {
    const silent = new Writable({ write(_chunk, _encoding, done) { done(); } });
    const rl = readline.createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
    let answered = false;
    process.stdout.write(prompt);
    rl.on('close', () => { if (!answered) reject(new ReviewError('输入已取消；未修改密码。')); });
    rl.on('SIGINT', () => { rl.close(); process.stdout.write('\n'); });
    rl.question('', answer => { answered = true; rl.close(); process.stdout.write('\n'); resolve(answer); });
  });
}
async function main(args = process.argv.slice(2)) {
  let conn, stage = 'ARGUMENTS';
  try {
    const options = parseArgs(args);
    if (options.help) {
      console.log('用法：node After-end/scripts/admin-user-9.cjs --deps-dir After-end --env-file .tools/review-db.env [--reset]\n默认只查询用户ID 9的用户名、登录邮箱、状态；--reset会隐藏输入并重复确认新密码。\n只改该用户密码，不改账户名、状态、订单或SIM；不保证已有登录Token立即失效。'); return;
    }
    stage = 'DEPENDENCY';
    const dependency = dependencyRequire(options.depsDir);
    if (options.envFile) {
      stage = 'ENV_FILE'; readableFile(options.envFile, 'ENV_FILE', 1024 * 1024);
      const result = loadDependency(dependency, 'dotenv').config({ path: options.envFile, quiet: true, override: false });
      check(!result.error, '环境文件加载失败；未输出其中内容。');
    }
    stage = 'DB_CONFIG'; const connectionOptions = dbOptions(process.env);
    stage = 'DEPENDENCY'; const mysql = loadDependency(dependency, 'mysql2/promise');
    stage = 'DB_CONNECT'; conn = await mysql.createConnection(connectionOptions);
    stage = 'USER_LOOKUP'; const user = await getUser(conn);
    console.log('用户ID：' + USER_ID);
    console.log('用户名：' + (user.username || '未设置'));
    console.log('App登录邮箱：' + (user.email || '未设置'));
    console.log('账户状态：' + user.status + (Number(user.status) === 1 ? '（启用）' : '（非启用；重置密码不会启用账户）'));
    if (!options.reset) { console.log('只读查询完成；未重置密码。需要重置时增加--reset。'); return; }
    stage = 'PASSWORD_INPUT';
    // 提示前先验证终端，避免账户数据与密码交互被意外写入日志。
    check(process.stdin.isTTY && process.stdout.isTTY, '重置须直接在交互式终端运行，不能重定向。');
    const bcrypt = loadDependency(dependency, 'bcrypt');
    let password = await hiddenPassword('请输入用户ID 9的新密码（不回显，至少12个字符）：');
    validatePassword(password);
    let confirmation = await hiddenPassword('请再次输入新密码（不回显）：');
    check(password === confirmation, '两次密码不一致；未更新密码。'); confirmation = '';
    stage = 'PASSWORD_RESET';
    try { await resetPassword(conn, bcrypt, password, user); }
    finally { password = ''; }
    console.log('用户ID 9的密码已提交更新，并通过bcrypt验证；新密码未输出或保存。');
    console.log('订单、eSIM、用户名和账户状态未修改；已有登录Token不一定立即失效。');
  } catch (error) {
    throw new ReviewError(diagnosticMessage(error, stage));
  } finally { if (conn) { try { await conn.end(); } catch { /* 不覆盖提交结果或主错误。 */ } } }
}
module.exports = { USER_ID, parseArgs, validatePassword, getUser, resetPassword, hiddenPassword, main };
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
