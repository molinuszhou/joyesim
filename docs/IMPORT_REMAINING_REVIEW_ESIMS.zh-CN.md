# 保留用户9的卡，导入剩余10张给molinus

用户服务器的2026-12-04归属查询显示，原11卡中1张属于用户9，其余10张没有本地SIM记录。需要取得真实供应商SIM和原订单资料，再新增10张本地SIM及10笔零收费审核订单给molinus。不会再次购买、充值、激活或迁移供应商账号。

用户9原卡、订单、密码和其他数据不动。删除的是导入清单的一项，不是数据库卡片。执行前确认目标数据库与已启用的molinus账户，并保留可恢复的受保护备份。本助手没有服务器访问连接，未执行生产导入。

## Airalo的两项配置如何使用

后台constant.js导出 `AIRALO_CLIENT_ID` 与 `AIRALO_CLIENT_SECRET`，airalo.js将它们传入SDK。它们是客户端凭据，不是Access Token。官方认证流程是向 `POST https://partners-api.airalo.com/v2/token` 发送URL编码表单：`client_id`、`client_secret`、`grant_type=client_credentials`，从响应的 `data.access_token` 取得令牌，再用 `Authorization: Bearer ...` 请求卡片。[1] 官方SDK也支持自动认证。[2]

旧运维脚本只支持手动AIRALO_ACCESS_TOKEN，缺少自动换取步骤。最新版支持 `--airalo-config` 显式读取可信纯constant.js，只使用上述两个Airalo字段，不使用其中DB_CONFIG，不导入airalo.js、SDK或database.js。服务器的数据库连接仍来自已有私有review-db.env。显式常量模块的Airalo凭据优先；没有该参数时可在环境配置AIRALO_CLIENT_ID与AIRALO_CLIENT_SECRET。没有客户端凭据时仍兼容真正有效的AIRALO_ACCESS_TOKEN。

Client Secret不能填入AIRALO_ACCESS_TOKEN冒充Token。令牌只在本次运行内存中复用，不写入文件、报告、JSON、进程环境或Git。每次客户端凭据运行认证一次再GET这10张；官方提示认证限流为3次/分钟，不要连续重跑。[1]

## 更新与准备清单

将最新 `assign-review-esims.cjs` 放到 `~/workspace/After-end/scripts/`。保留已经生成的 `.tools/review-esims-10.json`，其中expectedCount=10且iccids恰好10项。

如还需要从原11张清单生成10张，可同时部署prepare-review-esims-10.cjs，再运行：

```sh
cd ~/workspace
node After-end/scripts/prepare-review-esims-10.cjs \
  --input "$PWD/.tools/review-esims.json" \
  --output "$PWD/.tools/review-esims-10.json" \
  --exclude-card-tag 60c8660b77ca
```

该标记来自用户9原卡的归属查询报告。工具保留原JSON，不覆盖已存在的新文件，不连接数据库。已经有10张文件时不要再次生成。

## 先认证、取资料并预演

```sh
cd ~/workspace
node After-end/scripts/assign-review-esims.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/.tools/review-esims-10.json" \
  --env-file "$PWD/.tools/review-db.env" \
  --airalo-config "$PWD/After-end/src/config/constant.js" \
  --fetch
```

如实际constant.js路径不同，替换为实际可信纯配置模块路径。JavaScript模块会执行，不能指定不可信文件；当前检查到的仓库constant.js没有依赖导入和日志执行。此参数不会让运维工具导入后台业务数据库。

需要仅检查配置时，在上述命令末尾加 `--check-env`；它不认证Airalo、不查卡、不连接DB、不写报告。真正的--fetch先请求Token再GET10张；读取全部资料成功后才连接DB进行只读预演。成功提示应为“dry-run完成：零数据库写入；10张卡”，state为dry-run-no-writes。用户9原卡不在计划里。

## 失败结果的区别

401属于认证拒绝，可能是错Token、过期Token、无效客户端凭据或环境不匹配，不证明卡是门户购买。新版认证失败标记为AIRALO_AUTH:HTTP_401；不要再根据401去调整数据库索引或转移卡。

用户已明确剩余10张也是同一合作伙伴账户通过API购买。服务器验证constant.js凭据读取一致，认证成功，用户9原卡详情200，待导入第一张404。不能继续把这次404默认解释为门户购买，也不能推出其余9张同样404。下一步用新增 `diagnose-review-airalo.cjs` 交叉核对官方SIM列表与订单列表，见 [10卡只读诊断说明](DIAGNOSE_REVIEW_AIRALO.zh-CN.md)。不能编造安装码、猜补卡号或重新下单替代。403核对权限，429等待后再试。认证与取卡失败都发生在DB连接前，未执行导入。

若使用真实手工provider.orders导出，则不加--fetch或--airalo-config。解析器只采纳新清单里的10张，导出中同订单其他卡不会导入。

2026-12-05用户返回完整10条诊断：原18位号码全部详情404，完整号码筛选均无结果；每张尾8位筛选在SIM列表中均找到唯一19位候选及原订单ID。新 `resolve-review-esims.cjs` 根据本次去敏证据再从真实API响应取完整ICCID，验证是否只漏一位并核对原订单/详情后，创建不覆盖原文件的新私有JSON。不能直接按尾号映射或猜补。见 [真实号码修正与预演步骤](RESOLVE_REVIEW_ESIMS.zh-CN.md)。新完整卡号必须重新检查本地归属，不沿用原18位清单的“本地不存在”结论。

## 预演通过后正式导入

必须用修正后的真实完整ICCID重新预演本地归属，不能根据旧18位清单判断不存在。确认备份和10张计划后，在成功的预演命令末尾追加 `--apply`。如果输入为带完整provider资料的 `review-esims-10-resolved.json`，不加 `--fetch` 或 `--airalo-config`；仅原始完整号码清单且通过API即时取资料时才保留这两个参数。若发现归属他人，默认拒绝，不自动转移。全部10张先验证，再单事务写入；缺资料或写入失败停止/回滚整批。提交结果不确定必须先核验，不能盲目重跑。

完成后以molinus的实际登录邮箱登录App，检查新增10张及真实二维码/手动安装；用户9保留原有那张。只变更后台脚本，不重编App，继续使用106发布包。

## 离线测试

关联脚本51项、用户9工具5项、归属工具6项、清单准备工具3项、只读Airalo诊断14项、真实号码核验工具13项，共92项离线回归通过。新增验证固定诊断证据、真实候选与来源订单、只允许漏一位、详情身份及安装资料一致、整批失败无部分文件、原清单不变及禁止覆盖。测试只使用虚构凭据和模拟HTTP，不访问真实Airalo或生产数据库。

## References

[1]: https://developers.partners.airalo.com/request-access-token-11883021e0 "Airalo官方客户端凭据换取Access Token接口"
[2]: https://github.com/Airalo/airalo-nodejs-sdk "Airalo官方SDK初始化及自动认证"
