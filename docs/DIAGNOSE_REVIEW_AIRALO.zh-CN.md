# 核查剩余10张API购买卡为何详情404

服务器已验证真实constant.js两项凭据读取一致，生产认证成功，用户9原卡详情200，剩余清单第一张详情404。用户明确这10张均由同一Airalo合作伙伴账户通过API购买。因此先核对供应商列表与原订单，不把本次404默认归因为门户购买，也不根据一张的结果判断其余9张。

## 部署和执行

把本分支的 `backend/scripts/diagnose-review-airalo.cjs` 与 `backend/scripts/assign-review-esims.cjs` 复制到服务器 `~/workspace/After-end/scripts/`。新工具复用现有关联脚本的清单验证及认证函数，不导入业务SDK，不加载mysql2，不使用.env或DB_CONFIG，无须安装新依赖。需要Node.js 18+。如果服务器后端是独立仓库，不要为了取得这两个文件强行对After-end执行本仓库的git pull。

保留服务器现有 `.tools/review-esims-10.json`，不要改卡号，不要重新生成11卡清单。运行：

```sh
cd ~/workspace
node After-end/scripts/diagnose-review-airalo.cjs \
  --deps-dir "$PWD/After-end" \
  --input "$PWD/.tools/review-esims-10.json" \
  --airalo-config "$PWD/After-end/src/config/constant.js" \
  --suffix-search
```

无需 `--env-file`、`--fetch` 或 `--apply`。该命令只进行一次POST令牌认证，再做GET查询。不会连接数据库、下单、充值、激活、导入，用户9原卡不在查询清单里。令牌、客户端密钥和二维码安装资料不输出也不写文件。由于可信constant.js是JavaScript模块，加载它会执行其代码，不能指定来源不明的模块。

## 每张卡会查询什么

先请求 `GET /v2/sims/{iccid}?include=order,order.status`，然后分别请求 `GET /v2/sims` 与 `GET /v2/orders`，用官方 `filter[iccid]` 参数筛选。SIM列表include=order,order.status，订单列表include=sims,status，不主动请求用户信息。[1] [2]

官方两个列表的ICCID筛选都是“包含匹配”，不是等值匹配。返回一个更长的卡号或者同一订单其他卡，不意味着清单卡号已找到。工具只把完整字符串完全相同的结果计为 `exact=true`，不会做Number转换或补字符。[1] [2]

`--suffix-search` 仅在某张详情404、两个完整号码筛选均无精确匹配、且分页结果完整时，追加尾8位筛选寻找线索。候选只显示SHA256前12位卡标记、号码长度、尾4位和供应商原订单ID。它不会替换输入、生成安装资料导出或认为尾号匹配就确认了卡的身份。18位本身不是错误证据，官方订单示例也存在18位ICCID；应以真实订单/列表为准，不按长度猜补。[3]

每个筛选最多3页，每页请求25条，顺序请求并间隔250毫秒，不跟随供应商返回的跨域分页链接。404继续下一张；401、403或429会停止余下网络请求并统计未检查卡数。若触发限流，不要立即反复运行。

## 输出如何判断

每张一行JSON，开头 `cardTag` 对应现有清单卡标记。`detail.status` 是详情HTTP状态。`simList` 与 `orderList` 分别记录两种列表的HTTP状态、是否完整、返回行数以及精确匹配数量。

`detail.status=404` 但任一列表 `exactCount>0`，说明该列表或订单确实返回了清单中完整ICCID，下一步可以按 `sourceOrderId` 读取真实供应商订单详情及SIM资料。这里是Airalo原订单ID，不是本地订单ID；本工具不自动取这些资料或执行导入。官方订单详情 `GET /v2/orders/{order_id}?include=sims,status` 可以返回原订单及sims。[3]

如果完整筛选或尾号筛选只有 `candidates` 且 `exact=false`，这些只是候选，需要结合真实购卡订单逐张核验。即使只有一个候选，也不能自动映射。若两种列表都没有候选且 `complete=true`，下一步用其中一笔购买的真实Airalo订单号或原成功API响应定位；还要核对该笔购买实际请求的是生产还是沙箱环境，而不是继续修改密码、索引或JSON卡号。

`complete=false` 或出现 `error` 时，不能把结果当成确定的“没有这张卡”。达到分页上限只表示没有全部看完，不能声称整批卡不存在。最后一行 `detailExactCount` 和 `listExactCount` 都是本次10张清单中精确找到的卡数；`skippedCount` 是因401/403/429未继续检查的卡数。

将输出发回即可进一步判断；不要粘贴constant.js全文、Client Secret、Token、数据库密码或完整二维码安装字符串。本机目前仅完成离线模拟测试，没有连接用户服务器执行查询，也没有导入这10张。

## References

[1]: https://developers.partners.airalo.com/get-esims-list-11883027e0 "Airalo官方eSIM列表、ICCID包含筛选和分页"
[2]: https://developers.partners.airalo.com/get-order-list-11883022e0 "Airalo官方订单列表及ICCID筛选"
[3]: https://developers.partners.airalo.com/get-order-11883023e0 "Airalo官方订单详情及真实sims返回结构"
