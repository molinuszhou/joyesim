'use strict';
// 仅处理本地JSON，不加载数据库驱动、不联网、不改原清单。
const fs = require('node:fs');
const path = require('node:path');
const { normalizeInput, readInput, tag, ReviewError } = require('./assign-review-esims.cjs');
const ROOT = path.resolve(__dirname, '../..');
function check(ok, message) { if (!ok) throw new ReviewError(message); }
function subset(raw, excludedTag) {
  const input = normalizeInput(raw);
  check(input.expectedCount === 11, '源文件须为原11张清单；不会再次从10张清单中删除。');
  check(typeof excludedTag === 'string' && /^[a-f0-9]{12}$/.test(excludedTag), '请提供查询报告中12位卡标记，不要输入完整安装码。');
  const excluded = input.iccids.filter(iccid => tag(iccid) === excludedTag);
  check(excluded.length === 1, '卡标记须在原清单中唯一匹配1张；未生成文件。');
  const output = JSON.parse(JSON.stringify(raw));
  output.iccids = output.iccids.filter(iccid => iccid !== excluded[0]); output.expectedCount = 10;
  if (output.approvedTransfers) output.approvedTransfers = output.approvedTransfers.filter(row => row.iccid !== excluded[0]);
  // 真实导出可仍含同订单其他卡；normalizeInput仅采纳新白名单中的10张，绝不导入被排除卡。
  normalizeInput(output); return output;
}
function main(args = process.argv.slice(2)) {
  const options = { input: path.join(ROOT, '.tools/review-esims.json'), output: path.join(ROOT, '.tools/review-esims-10.json') };
  const keys = { '--input': 'input', '--output': 'output', '--exclude-card-tag': 'excludedTag' }, seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]; check(keys[arg] && !seen.has(arg) && args[i + 1] && !args[i + 1].startsWith('--'), '参数无效；须指定--exclude-card-tag，可选--input和--output。');
    seen.add(arg); options[keys[arg]] = args[++i];
  }
  const filename = path.resolve(options.output), privateDir = path.join(ROOT, '.tools');
  check(path.dirname(filename) === privateDir && fs.existsSync(privateDir) && !fs.lstatSync(privateDir).isSymbolicLink(), '新清单须直接保存到项目.tools目录且目录不是链接。');
  check(filename !== path.resolve(options.input), '不能覆盖原清单。');
  const output = subset(readInput(options.input), options.excludedTag);
  fs.writeFileSync(filename, JSON.stringify(output, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log('已生成10张清单：' + filename + '；排除卡标记：' + options.excludedTag + '；原文件及数据库均未修改。');
  return filename;
}
module.exports = { subset, main };
if (require.main === module) { try { main(); } catch (error) { console.error(error instanceof ReviewError ? error.message : '清单生成失败（' + (typeof error.code === 'string' && /^[A-Z0-9_]{1,64}$/.test(error.code) ? error.code : 'UNKNOWN') + '）；未输出文件正文或卡号，同名文件不会覆盖。'); process.exitCode = 1; } }
