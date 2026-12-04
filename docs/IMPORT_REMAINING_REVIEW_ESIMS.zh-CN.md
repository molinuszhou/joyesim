# 保留用户9的卡，导入剩余10张给molinus

用户服务器的2026-12-04归属查询显示，原11卡中1张属于用户9，其余10张在当前本地数据库没有SIM记录。这里的“没有关联”是没有本地记录，不是已有10条记录只需改user_id。流程是取得真实供应商SIM和原订单资料，新增10张本地SIM及10笔零收费审核订单给molinus，不再次购买、充值、激活，也不迁移供应商账号。

用户9原卡、订单、密码和其他数据都不动。删除的是导入清单的一项，不是数据库卡片。执行前应确认目标数据库与用户名精确为molinus的已启用账户，并保留可恢复的受保护数据库备份。当前只完成代码和离线测试，没有服务器访问连接，未执行生产导入。

## 更新脚本

将最新 `assign-review-esims.cjs` 与 `prepare-review-esims-10.cjs` 放到 `~/workspace/After-end/scripts/`。关联脚本支持声明10或11张，`expectedCount` 必须等于 `iccids.length`。仅修改JSON而不更新旧脚本仍会触发11张限制。

## 生成10张新清单

```sh
cd ~/workspace
node After-end/scripts/prepare-review-esims-10.cjs \
  --input "$PWD/.tools/review-esims.json" \
  --output "$PWD/.tools/review-esims-10.json" \
  --exclude-card-tag 60c8660b77ca
```

该卡标记来自用户本次只读归属报告的用户9那张。工具仅从原11张清单中删除唯一匹配的1项并设expectedCount=10；保留原JSON不变。不连接数据库、不输出完整卡号、不覆盖同名输出文件。新文件以600权限创建。若你已手工删过原清单，须先恢复11张源文件，或直接使用已经严格设置expectedCount=10的清单，不必再执行生成工具。

新10张清单目标仍为molinus。若原JSON含真实provider导出，可保留；解析器只采纳新白名单的10张，排除卡不会导入。使用手工provider导出时不加--fetch；没有provider资料时走下列接口路线。

## 先只读取资料并预演

```sh
node After-end/scripts/assign-review-esims.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/.tools/review-esims-10.json" \
  --env-file "$PWD/.tools/review-db.env" \
  --fetch
```

环境文件中的AIRALO_ACCESS_TOKEN须有效，只由服务器私有环境提供，不放到命令或聊天中。--fetch只GET这10张的真实SIM和原订单，不查询被排除卡、不下单。只支持通过Airalo API购买的卡；若为门户购买而接口404或缺原订单，停止并提供真实订单+SIM导出，不能编造安装码或重新下单替代。此阶段没有数据库写入。

成功提示应为“dry-run完成：零数据库写入；10张卡”，报告state为dry-run-no-writes。10张计划应为import-to-complimentary-review-order，用户9原卡不在报告中。

## 预演通过后正式导入

确认数据库备份及本次10张计划后，对上一命令追加 `--apply`，保留 `--fetch`。由于目标10张目前本地不存在，不需要 `--allow-transfer` 或approvedTransfers。

```sh
node After-end/scripts/assign-review-esims.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/.tools/review-esims-10.json" \
  --env-file "$PWD/.tools/review-db.env" \
  --fetch --apply
```

全部10张先验证，再同一事务写入；最后一张缺资料或写入失败会停止/回滚整批。已成功导入的卡重复运行不创建重复审核订单；--fetch仍可能刷新供应商签名安装URL。只有明确committed才表示数据库导入完成，提交结果不确定必须先核验。

完成后用molinus的实际登录邮箱登录App，检查新增10张卡及真实二维码/手动安装。用户9仍保留原有那张。本次只变更后台脚本，不重编App，继续使用106发布包。

## 测试

关联脚本44项、用户9工具5项、归属工具6项、清单准备工具3项，共58项离线回归。全部使用虚构卡号和模拟连接，不访问生产数据库或Airalo。
