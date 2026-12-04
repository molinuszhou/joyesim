# 从Airalo真实响应核验并修正剩余10卡清单

2026-12-05服务器诊断显示：原清单10个18位ICCID详情全部404，完整号码筛选均无结果；每张按尾8位查SIM列表，都返回唯一19位候选及真实来源订单ID，分页完整。账户认证成功，Client ID指纹与此前一致。因此凭据读取不是当前问题；原清单号码与实际候选不一致，很可能整理时漏了一位。仅凭尾号和长度仍不能确认身份，所以新工具必须再核验真实完整号码、候选SHA256标记和原订单。

## 放置工具文件

按用户要求，工具包里的两个 `.cjs` 文件、`review-esims-10.json` 和 `review-candidate-map-10.json` 统一通过FTP上传到服务器 `~/workspace/After-end/scripts/`。本机也已将两份JSON复制到 `backend/scripts/`。候选映射仅来自本次10条诊断证据，含旧/新去敏标记、长度、原订单ID及Client ID指纹，不含密钥或安装码。原10卡JSON含完整旧号码，仅用于对照。两份JSON均不提交Git；只更新Git源码时仍需单独上传它们。

保留原 `.tools/review-esims-10.json` 不动，scripts内的是副本。不要手工补0，也不要改expectedCount。新工具需要Node.js 18+，复用已有可信constant.js，两项客户端凭据只用于认证，不使用其中DB_CONFIG，不加载业务SDK或数据库模块。新修正JSON也可以输出到工具所在scripts目录，但不得将该目录作为公开静态目录；输出含真实安装资料，勿公开或提交Git。

## 从真实响应生成新私有JSON

```sh
cd ~/workspace
node After-end/scripts/resolve-review-esims.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/After-end/scripts/review-esims-10.json" \
  --candidate-map "$PWD/After-end/scripts/review-candidate-map-10.json" \
  --output "$PWD/After-end/scripts/review-esims-10-resolved.json" \
  --airalo-config "$PWD/After-end/src/config/constant.js"
```

这一步没有数据库连接，不会购买、充值、激活或导入。一次认证后，每张卡只查询尾8位SIM列表和该真实完整号码的详情。完整号码来自API响应，工具不枚举或构造卡号。

每张卡必须同时符合以下条件：当前候选数量仍恰好1且分页完整；候选卡标记、19位长度、来源订单ID与本次诊断证据完全一致；真实19位号码只需删除一位便与原18位号码完全相同，并保持尾8位；详情返回同一个完整ICCID和SIM ID；列表与详情原订单code一致且状态明确completed；未回收；真实LPA、matching_id、二维码相互一致。若删除位置落在连续相同数字内，可能有多个等价位置，这不影响完整号码核验。

任何一张不满足条件都停止整批，不生成部分输出。全部10张成功后才创建新JSON，Unix请求权限600，包含真实完整卡号及真实供应商订单和安装资料。不覆盖原JSON，不覆盖已有输出，不输出密钥、Token、完整卡号或二维码。Unix的600权限不等于Windows ACL保护；生成文件应保存在服务器私有目录，不公开、不提交Git。

成功会逐卡打印去敏旧/新标记、号码长度、原订单ID、漏掉的数字以及可能的位置。最后提示“真实完整号码及原订单核验通过：10张”。这一提示只代表供应商资料读取验证成功，不代表数据库已导入，也不将截图Not active当作实时状态证明。

## 用新文件做数据库只读预演

生成成功后运行：

```sh
node After-end/scripts/assign-review-esims.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/After-end/scripts/review-esims-10-resolved.json" \
  --env-file "$PWD/.tools/review-db.env"
```

这里**不加--fetch或--airalo-config**，因为新JSON已经包含核验过的真实provider.orders资料。默认dry-run，只读事务、零数据库写入；原18位清单的本地不存在结论不能套用到修正后的19位卡号，必须让这次预演重新检查本地归属。若发现归属他人，脚本会拒绝，不能默认转移。

把生成工具与预演的终端输出发回即可；不要粘贴新JSON全文，它含真实安装资料。备份及10张计划核验无误后，在这条预演命令末尾添加 `--apply` 才会执行原有整批本地关联流程。只处理molinus的10张目标卡，用户9原卡和订单不变；旧18位JSON保留，不删除任何数据库卡片。

## 代码交付范围

新增工具13项离线用例通过，加上既有79项，共92项离线回归通过。覆盖固定证据校验、只接受漏一位、原订单及详情身份交叉检查、HTTP失败停止、最后一张失败无部分文件、原JSON不变和禁止覆盖。测试均使用虚构凭据及模拟HTTP，没有访问真实API或生产数据库。本助手目前没有Ubuntu连接，尚未生成真实修正JSON或导入10张。后台改动不影响App，继续使用106发布包。
