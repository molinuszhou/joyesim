# 查询用户 ID 9 并重置密码

工具：`backend/scripts/admin-user-9.cjs`。仅支持固定用户 ID 9，复用同目录最新 `assign-review-esims.cjs` 的依赖与去敏连接辅助函数。不导入业务 `database.js`，不调用公开重置密码接口。默认只读取用户名、邮箱、账户状态；不会读取或显示原密码哈希。

本任务没有直接访问 Ubuntu 生产服务器，用户名与实际重置结果必须以服务器执行输出为准。脚本发布不代表已重置。

## 运行

将脚本复制到 `~/workspace/After-end/scripts/admin-user-9.cjs`，保留同目录已更新的 `assign-review-esims.cjs`。使用现有 After-end 的 mysql2、dotenv、bcrypt 依赖，无须重建 App。

```sh
cd ~/workspace
# 默认只读查询；实际 App 以邮箱登录，username 是账户名称。
node After-end/scripts/admin-user-9.cjs \
  --deps-dir "$PWD/After-end" \
  --env-file "$PWD/.tools/review-db.env"

# 确认显示的账户后，直接在终端运行；不要重定向或管道执行。
node After-end/scripts/admin-user-9.cjs \
  --deps-dir "$PWD/After-end" \
  --env-file "$PWD/.tools/review-db.env" \
  --reset
```

重置模式先显示账户信息，再隐藏输入新密码两次。新密码至少12个字符，UTF-8不超过72字节（避免 bcrypt 截断），不通过参数或环境变量传递，不输出或落盘。数据库连接信息仍读取已有私有 `.env`，包含井号的密码须加引号；进程已有 DB_* 环境优先。

采用与现有 `UserServiceImpl.js` 相同的 bcrypt 成本参数10。只更新 `users.password WHERE id=9`，不修改 username、email、status、订单或 eSIM，不进行卡片转移。输入期间不持有数据库行锁；写入事务中重新检查账户身份，锁定用户行，写入后 bcrypt 校验再提交。验证失败或普通写入错误回滚。提交阶段连接故障会标记结果不确定，不能盲目认定失败后重试。

新密码不会提交到 GitHub 或聊天。查询输出含该账户用户名与邮箱，这是此次请求的查询结果；不需要把密码或完整环境文件贴给维护者。

密码重置不保证旧登录 Token 立即失效，也不会启用被停用的账户。此工具不会把 ID9 改名为 molinus，也不代表11张审核卡关联已完成。

## 本地回归

```sh
node --test backend/scripts/admin-user-9.test.cjs
```

5项离线测试使用虚构用户、模拟 bcrypt 和模拟连接，覆盖只读查询、固定目标ID、密码长度、精确单行更新、身份变化、回滚与提交不确定。结合原关联脚本39项回归运行；没有连接生产数据库。
