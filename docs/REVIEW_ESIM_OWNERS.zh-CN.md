# 查询审核清单11张卡对应的全部本地用户

脚本：`backend/scripts/review-esim-owners.cjs`，与现有 `assign-review-esims.cjs` 放在同一 scripts 目录。它读取私有 `.tools/review-esims.json`，一次性查全11张卡，不会遇到首个他人账户就停止。真实卡号不写入源码、测试或 GitHub；不重新读取截图。

查询关系是 `sims.order_id → orders.id → orders.user_id → users.id`。输出每张卡的序号、卡号哈希标记、末4位、本地SIM ID、订单ID、原订单user_id、实际用户ID、username、登录邮箱、用户状态、订单状态、归档标记，并按用户汇总清单内卡数和已完成未归档卡数。用户9保留在结果中作对照，其余用户ID另行列出。

截图中的 Not active 只是当时的状态，脚本不访问 Airalo，不断言这些卡现在仍未激活。也不全库扫描用户和卡片；用户卡数只统计这11张清单内卡，不代表该用户全部卡数。订单状态和归档数据不是当前App必然显示卡数的证明。

## Ubuntu 执行

本任务没有直接连接 Ubuntu 生产服务器，实际用户列表需要在服务器运行后查看，源码交付不代表已查出生产结果。

```sh
cd ~/workspace
node After-end/scripts/review-esim-owners.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/.tools/review-esims.json" \
  --env-file "$PWD/.tools/review-db.env"
```

默认只输出终端表格，不写报告。如需私有 JSON 报告，可追加 `--report "$PWD/.tools/review-esim-owners-新名称.json"`。报告仅可保存到项目 `.tools`，以600权限创建，不覆盖同名文件。报告含真实用户名和邮箱，应保密，不提交Git。

只执行 `START TRANSACTION READ ONLY`（文本协议）和按11个ICCID参数绑定的 SELECT LEFT JOIN；结束回滚只读事务。没有数据库 DML、FOR UPDATE、DDL、密码重置、卡片转移或供应商请求，不导入业务 database.js。复用后端已有 mysql2/dotenv 依赖；不需要安装 bcrypt、重启后台或重新构建App。

## 结果

- 找到用户：本地SIM、原订单和用户关系完整。用户停用、订单未完成或已归档也会原样显示，不过滤掉。
- 本地找不到：该清单卡没有本地SIM记录，不能从当前库查出用户；不能自行猜测归属。可能未同步到该库，需核对真实供应商来源和部署库。
- 原订单缺失：有SIM，但缺少对应订单。保留SIM原order_id以便排查。
- 用户记录缺失：有订单，但无法匹配用户。保留订单的user_id以便排查。
- 本地记录数大于1：保留全部重复记录，不选择其中一个冒充唯一归属，也不重复计数同一用户的同一卡。

只需要分享终端的用户汇总和缺卡统计即可，不需要提供密码、环境文件、安装码或完整卡号。

## 离线测试

```sh
node --test backend/scripts/review-esim-owners.test.cjs
```

6项使用虚构卡号和模拟数据库，覆盖只读协议、11卡参数化范围、全部用户汇总、缺卡、断链、重复行、归档订单、超长用户ID、无敏感安装信息、查询失败回滚和异常结果拒绝。结合关联脚本39项、用户9工具5项，共50项回归；不连接生产数据库。
