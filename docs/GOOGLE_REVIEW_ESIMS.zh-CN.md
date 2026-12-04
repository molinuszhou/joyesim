# 将 11 张审核 eSIM 关联到 molinus

脚本为 `backend/scripts/assign-review-esims.cjs`。真实输入为本机 `.tools/review-esims.json`，仅含两张截图中的 11 张 `Not active` 卡号，已排除过期卡，ICCID 全部按字符串保存。真实输入不会提交 GitHub，请单独安全传输到后台机器。仓库中的 `review-esims.example.json` 仅为虚构格式示例。

**本次只完成脚本及离线验证，没有连接生产数据库、执行关联、激活卡片或创建真实订单。** 需要在后台机器配置数据库连接并实际运行 `--apply`，才会完成生产账户关联。

## 账户与关联方式

先用现有邮箱注册流程建立用户名精确为 `molinus` 的账户，账户必须正常启用且唯一。脚本不会创建账户或修改密码。给 Google 审核员的是此账户的**登录邮箱和密码**，`molinus` 是脚本查找用户名，不要只给审核员用户名。密码不要写入脚本、清单、GitHub 或测试报告。

实际归属链是 `sims.order_id → orders.id → orders.user_id → users.id`，不是修改不存在的 `sims.user_id`。客户端“我的 eSIM”按用户查询订单，筛选 `is_archived=0`，再加载每笔订单的 SIM。

已有完整卡片若已经属于目标账户、订单已完成且未归档，脚本保持不变。需要导入或拆分时，每张卡创建一笔明确标记的**零收费本地赠送审核订单**：`quantity=1`、`price=0`、`status=completed`、`is_archived=0`、`airalo_id=NULL`。这里只表示卡已交付、可在列表中显示，不表示审核账户付过款，也不会生成支付记录、收据、供应商新订单或充值。

原有订单、原用户、原价款和其他卡均不修改。来源 JSON 标记保存原订单 ID、原用户 ID、真实供应商来源 ID 与赠送标记。重复运行是幂等的，不重复创建审核订单。

## 准备环境

需要 Node.js 18+，后台现有依赖 `mysql2`、`dotenv`。无需启动后端服务，不要运行数据库初始化或支付建表命令。脚本正常位于 `backend/scripts/` 或实际部署后端的 `After-end/scripts/`；默认输入及报告目录为后端目录上一层的 `.tools`。显式 `--input`、`--env-file`、`--deps-dir` 相对路径则基于命令的当前工作目录解析。

由有数据库权限的操作者准备私有 `.tools/review-db.env`，内容格式如下。替换为正确连接信息，不要把真实内容贴入聊天或提交 Git。

```dotenv
DB_HOST=数据库主机
DB_PORT=3306
DB_USER=数据库用户名
DB_PASSWORD="数据库密码"
DB_NAME=数据库名
# 如数据库支持且需要受信任TLS，可加 DB_SSL=true
# 仅在使用 --fetch 时需要，从自己的Airalo API认证流程取得有效Token：
AIRALO_ACCESS_TOKEN=有效访问令牌
```

密码包含 `#` 时必须用引号保护完整值，否则未加引号的井号会作为注释起点。已有进程环境优先于文件；修改文件仍认证失败时，可用 `env -u DB_HOST -u DB_PORT -u DB_USER -u DB_PASSWORD -u DB_NAME node ...` 排除终端中的旧变量。不要打印密码或完整环境来验证。

脚本仅读取明确指定的环境文件或当前进程环境，无默认主机/数据库/账号，不加载业务 `database.js`，以免触发该模块的启动查询。已有进程环境优先。通过不可信网络连接数据库时应配置受信任 TLS；脚本不提供关闭证书校验选项。输入、令牌和报告均须限制文件权限；Windows 需 NTFS ACL，Linux 可使用 `chmod 600`。

## Ubuntu 的 After-end 目录与启动排查

若服务器为 `~/workspace/After-end`（真实后端及已有依赖）和 `~/workspace/backend`（新复制的脚本），不要反复在两份脚本之间试错。推荐将最新脚本复制到 `After-end/scripts/assign-review-esims.cjs`，复用真实后端依赖。真实清单及环境文件不会随 Git 自动出现，需要单独复制/创建在 `~/workspace/.tools`。普通 `ls` 不显示 `.tools`，不能仅凭 `ls` 输出判断它不存在。

```sh
cd ~/workspace
mkdir -p .tools
# 将本机真实review-esims.json复制到该目录，另行准备review-db.env；不要复制虚构example代替真实清单。
ls -l .tools/review-esims.json .tools/review-db.env
chmod 600 .tools/review-esims.json .tools/review-db.env

# 仅启动预检：不连接DB、不请求Airalo、不生成报告、不执行关联。
node After-end/scripts/assign-review-esims.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/.tools/review-esims.json" \
  --env-file "$PWD/.tools/review-db.env" \
  --check-env
```

`--deps-dir` 指向后端目录，不是 `node_modules` 子目录。它让脚本从该后端解析 `mysql2/promise` 和 `dotenv`，无须在空的 `backend` 副本目录重复安装。如果脚本仍放在 `backend/scripts/`，可保留该脚本路径并使用相同的 `--deps-dir "$PWD/After-end"`。预检会显示文件/模块路径以及必需环境变量“已设置”，不会显示变量值；预检通过只代表启动配置完整，不代表数据库连接或 schema 已验收。

常见诊断：`INPUT:ENOENT` 表示清单不存在或路径错误；`ENV_FILE:ENOENT` 表示环境文件不存在；`DEPENDENCY:MODULE_NOT_FOUND` 表示所选后端没有对应依赖；`DB_CONFIG` 会说明缺哪个变量。数据库连接阶段会区分 `ER_ACCESS_DENIED_ERROR`（账号/密码/来源主机授权）、`ER_BAD_DB_ERROR`（数据库名不存在）、`ECONNREFUSED`（端口拒绝）、`ETIMEDOUT`（网络超时）等，不输出原始异常、密码或连接字符串。

旧脚本在 schema 检查通过后出现 `ER_UNSUPPORTED_PS`，应更新 `assign-review-esims.cjs`，不是继续调整密码或索引。事务隔离设置和只读事务启动现已用固定 SQL 的 `query()` 文本协议；`START TRANSACTION` 不走预处理协议。[3] 应用模式沿用 mysql2 的 `beginTransaction()`，该方法本身也使用文本查询。[4] 业务查询及写入仍用参数化 `execute()`，无通用协议降级，不把只读预演改成可写事务。原始数据库错误会附上 `SCHEMA_CHECK`、`TRANSACTION_BEGIN`、`ASSOCIATION_VALIDATE` 等阶段；不输出 SQL 或凭据。

预检通过后，在同一命令中去掉 `--check-env` 即做默认数据库只读检查。本地缺卡时增加 `--fetch`，并确保环境文件含有效 Airalo Token。全部验证通过后才增加 `--apply`。先把完整的去敏错误提示交给维护者排查，不要粘贴 `.env` 内容或生产密码。

## 默认只读检查，再执行事务

以下命令从仓库根目录运行。没有 `--apply` 时只做检查，零数据库 DML；同时仍需要有效数据库连接。

```sh
# 本地已有完整SIM/订单，或输入中已有真实供应商导出：
node backend/scripts/assign-review-esims.cjs --input .tools/review-esims.json --env-file .tools/review-db.env

# 如本地没有卡片资料，先尝试从Airalo官方接口只读获取：
node backend/scripts/assign-review-esims.cjs --input .tools/review-esims.json --env-file .tools/review-db.env --fetch

# 检查成功后实际应用；有 --fetch 的路线应用时同样保留该参数：
node backend/scripts/assign-review-esims.cjs --input .tools/review-esims.json --env-file .tools/review-db.env --fetch --apply
```

正式应用前应确认目标数据库，并保留现有受保护数据库备份/恢复点。脚本会检查实际 schema、唯一索引和相关记录；全部 11 张卡均通过后，才在一个事务中写入。任意缺卡、来源冲突、他人充值、写入错误或报告写入错误会停止或回滚整批，不会留下前十张已修改、第十一张失败的状态。

### 只读取卡的范围与门户限制

`--fetch` 只向固定官方主机发送 11 次 `GET /v2/sims/{ICCID}?include=order,order.status`，不扫描其他卡。它验证返回的 ICCID 和真实安装信息，读取 `order` 或 `simable` 中的原订单，并聚合来源资料。请求在连接数据库、开始关联事务之前完成，访问令牌及响应正文不输出、不保存至公开文件。不会请求订单创建、充值、激活或门户分配接口。[1]

**Airalo 官方明确该详情接口只支持通过 API 购买的 eSIM。** 如果卡片是合作伙伴门户直接购买，接口可能返回 404/无法读取；此时整批停止，不会改用重新下单。[1] 可改用原成功订单响应或由合作伙伴管理员/供应商支持提供的真实订单及 SIM 导出。

手工导出放入私有输入的 `provider.orders`，不能与 `--fetch` 同时使用。格式如下，真实订单对象取原响应 `data`，不是整个 HTTP 响应，也不能自行编造：

```json
"provider": {
  "source": "airalo-order-export",
  "exportedAt": "真实非未来的ISO时间",
  "orders": ["这里放真实订单对象，不是字符串"]
}
```

每个订单应含真实 `id`、`code`、`package_id`、`package`、`data`、`validity`、`currency`、`type=sim` 和原始 `sims` 数组。每张 SIM 至少含真实 `id`、字符串 `iccid`、`lpa`、`matching_id`、`qrcode`，LPA 字符串须与地址/激活 ID 一致。单纯截图或卡号 CSV 没有安装凭据，不足以导入。真实安装码与二维码 URL 是敏感资料，不得公开。最多 11 个来源订单；同订单中非白名单卡片会被忽略。

### 如果卡已属于其他本地账户

默认拒绝移动他人卡。诊断会给出卡号哈希标记和 `fromOrderId/fromUserId`。确认确有转移授权后，在输入中加入逐卡批准，例如以下虚构数据：

```json
"approvedTransfers": [
  {"iccid":"990000000000000000","fromOrderId":"123","fromUserId":"456"}
]
```

再给应用命令增加 `--allow-transfer`。该参数仅移动明确批准的白名单 SIM，不移动整个旧订单。若卡片存在其他用户的充值记录或未知直接支付关联，脚本仍会停止，避免留下不一致归属。

## Schema 与报告

脚本按已有业务源码映射 `users`、`orders`、`sims`、`sim_topups`。运行时要求相关表为 InnoDB，存在正常 SIM→订单→用户外键链和 `sims.iccid` 完整单列唯一索引。ICCID 列必须为可容纳本次最长卡号的字符列（此次最长 20 位），不能用数值列。字段缺失、不可空来源字段、字符长度/数值精度不符、未知触发器等会给出明确诊断，不自动更改数据库结构。部署 schema 尚未连接验证；若不符，需依据真实表结构适配，不应填假字段绕过。

报告写入已忽略的 `.tools/review-esims-report-*.json`，可用 `--report .tools/新报告名.json` 指定，不覆盖现有文件。报告包含拟执行动作、原归属 ID 和新订单 ID，但不含完整 ICCID、邮箱、激活码、二维码、令牌或密码。它是去敏审计报告，**不是可恢复数据库备份**。

写入后脚本逐卡验证目标用户、订单完成状态和未归档状态。若 COMMIT 时连接异常，会报告“提交结果不确定”，必须检查实际数据库结果，不可盲目重跑或断言已回滚。提交成功后最终报告更新失败也会明确说明已提交。

## 测试与审核检查

运行 `node --test backend/scripts/assign-review-esims.test.cjs`，共 **39 项离线回归测试**。测试只使用内存数据库、模拟 HTTP 和临时虚构环境文件，包括事务回滚、幂等、共享订单精确拆分、他人充值保护、真实导出映射、只读 API 导入、缺 Token/404/错误卡号/回收卡拒绝、敏感报告和提交结果不确定，以及清单缺失、环境文件缺失、After-end 依赖解析、不联网启动预检和数据库分阶段诊断。新增严格区分文本/预处理协议的 dry-run/apply 测试，并验证隔离设置或只读事务启动失败时不执行业务 SQL、不降级、释放任务锁。测试不会访问生产服务，也不等于部署数据库验收。

执行关联后，用审核账户登录客户端，检查 11 张卡是否全部出现在“我的 eSIM”，逐张打开安装说明，确认默认 Android 且能切换 iOS。仅查看不会由本脚本激活卡片；Google 审核员实际安装或使用后，卡片可能激活并消耗套餐，不要期望始终保持 `Not active`。

## References

[1]: https://developers.partners.airalo.com/get-esim-11883028e0 "Airalo 官方 Get eSIM 详情接口与API购买限制"
[2]: https://developers.partners.airalo.com/get-esims-list-11883027e0 "Airalo 官方 ICCID 与最终用户映射说明"
[3]: https://dev.mysql.com/doc/refman/8.4/en/sql-prepared-statements.html "MySQL 允许预处理的 SQL 语句范围"
[4]: https://raw.githubusercontent.com/sidorares/node-mysql2/master/lib/base/connection.js "mysql2 事务辅助方法使用 query 文本协议"

## 最新要求：保留用户9的1张，只导入剩余10张

2026-12-04 用户服务器的归属查询显示，原11卡中1张属于用户9，其余10张没有本地SIM记录。用户最新要求保留用户9的卡，只导入剩余10张给molinus。本节覆盖前文原11张全部关联的执行与验收要求；原11卡格式仍保持兼容。

最新脚本支持expectedCount=10或11，必须与iccids实际数量严格一致。仅删除一项而保留expectedCount=11会被拒绝。推荐保留原JSON，使用prepare-review-esims-10.cjs按查询报告的卡标记生成新.tools/review-esims-10.json；不删除数据库卡片。详细步骤见[剩余10张导入说明](IMPORT_REMAINING_REVIEW_ESIMS.zh-CN.md)。

新10张清单通过--fetch或真实SIM+原订单导出补全资料；--fetch按清单只GET10次，不查询被排除卡，也不下单。先dry-run成功再--apply；无需--allow-transfer。用户9的卡和原订单保持原样。接口不支持门户购买卡时需真实导出，不可编造安装信息或重新购买替代。

关联脚本回归现为44项，加上用户9工具5项、归属查询6项、清单准备3项，共58项离线测试通过。新增测试验证10卡数量一致、只读抓取范围、零写入预演、精确导入、幂等和最后一张异常时整批回滚，明确检查用户9原卡和订单不变。本助手没有直接连接生产服务器或执行导入。

## 最新认证修复：Client ID + Client Secret先换取Token

2026-12-04服务器--fetch返回401，用户指出constant.js有两项Airalo配置。后台确实使用AIRALO_CLIENT_ID和AIRALO_CLIENT_SECRET初始化SDK，而旧运维脚本只支持手动Token。两项客户端凭据必须先向官方POST /v2/token发送client_id、client_secret和grant_type=client_credentials换取data.access_token，再Bearer认证取卡；Client Secret不是Access Token。[5]

最新版在--fetch时可追加 `--airalo-config "$PWD/After-end/src/config/constant.js"`，显式读取可信纯常量模块中的两个Airalo字段；不采纳其DB_CONFIG，不加载airalo.js/SDK/database.js，不输出密钥。也支持环境变量AIRALO_CLIENT_ID+AIRALO_CLIENT_SECRET；仅提供有效AIRALO_ACCESS_TOKEN的旧方式仍兼容。配置预检不进行认证。

本节覆盖前文“--fetch只GET”和“仅支持AIRALO_ACCESS_TOKEN”的旧限制：客户端凭据模式先一次Token POST，再按清单10/11次GET。Token只在本次内存中复用，不落盘或写入报告。401只说明认证被拒绝，不证明门户购卡；404才提示核对供应商账户和购卡来源。认证失败不会连接数据库。详细命令见[10卡导入与认证说明](IMPORT_REMAINING_REVIEW_ESIMS.zh-CN.md)。

最新关联脚本51项，加其他工具14项，共65项离线测试通过。没有直接连接用户Ubuntu或发送真实认证请求，生产导入仍未执行。

[5]: https://developers.partners.airalo.com/request-access-token-11883021e0 "Airalo官方客户端凭据换取访问令牌"
