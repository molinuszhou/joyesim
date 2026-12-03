# JoyeSIM Android 发布与本地测试

本分支的正式应用 ID 为 `com.joyelleasia.esim`，发布版本为 `1.0.0`，`versionCode=106`。本次二维码安装修复递增内部版本号，对外仍为 1.0.0。Android 源码 namespace 保留 `com.joyesim.app`，这是内部代码命名空间，不是 Google Play 包名。Manifest 使用完整 Activity 类名以避免更改应用 ID 影响启动。

## 保存签名资料

本机密钥位于 `D:\work\joyesim-lite\.signing\joyesim-upload.p12`，别名为 `joyesim-upload`。随机生成的密码保存在同目录 `signing.properties`，不会显示在脚本命令行，也不会提交到 Git。`upload-certificate.pem` 仅包含公钥证书，可用于 Play Console 的上传证书注册。

密钥使用 PKCS12 格式、3072 位 RSA、SHA256withRSA，证书有效期为 10000 天。目录权限限制为当前 Windows 用户和 SYSTEM。该目录及发布产物、便携工具均被 `.gitignore` 排除。

**请立即将 `.signing` 整个目录备份到你自己的安全离线存储，并将密码另存到密码管理器。** 不要只备份 p12 而丢失对应密码。GitHub 不包含这些文件，新电脑需要从你的安全备份恢复。此任务仅完成本地保存和权限保护，不代表已完成异地或离线备份。

每次更新都应复用同一上传密钥。初始化脚本遇到已有密钥会验证并复用，不会覆盖；文件不完整时会停止，要求恢复匹配备份。不要通过删除 `.signing` 来解决签名错误。

## 一条命令生成签名 AAB 和测试 APK

在 PowerShell 进入 `D:\work\joyesim-lite`，运行：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Build-Release.ps1
```

`ExecutionPolicy Bypass` 仅作用于本次子进程，不修改系统执行策略。脚本优先读取项目 `gradle.properties` 中可用的 Java 17/21；本机使用现有的 `C:\Users\molin\.jdks\jbr-21.0.11`。默认 Java 26、系统环境变量和你现有的本地 Gradle 设置不会被修改。也可显式指定：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\Build-Release.ps1 -JavaHome "C:\Users\molin\.jdks\jbr-21.0.11"
```

脚本使用独立的 `scripts/Invoke-Gradle.bat` 和项目已提交的 Gradle wrapper JAR，避免依赖你从其他项目复制的根目录 `gradlew.bat`。它执行 `bundleRelease`、`assembleRelease` 及发布单元测试，自动通过 Gradle 加载本地密码并签名。签名构建禁用 Gradle configuration cache，避免将密码序列化到该缓存中。

脚本验证 APK 的应用 ID、非 debuggable 标志、APK 签名和 ZIP 对齐，也验证 AAB JAR 签名，并比较两者的签名证书与本地上传公钥证书。若工程 `.tools/bundletool.jar` 存在，还会验证 AAB 结构及其 Manifest 中的包名与版本。任一关键校验失败即停止；不会把未验证的文件复制为最终产物。

产物位于 `release-output/`：

- `JoyeSIM-1.0.0-106-release.aab`：上传 Google Play Console 的签名 App Bundle。
- `JoyeSIM-1.0.0-106-local-test.apk`：同一 release 构建、同一上传密钥签名的本地安装测试包。
- `release-report.json`：实际应用 ID、版本、证书 SHA256、产物 SHA256 及本次验证状态。

本地测试 APK 不是 debug 构建，所以应重点测试真实的启动、邮箱登录、套餐浏览、结算、二维码及手动安装说明。签名校验和单元测试不能代替真机测试；本次构建不会替你发起真实订单或付款。

前端 H5 已打包到 `app/src/main/assets/` 并随源码提交，正常生成发布包无需在本机安装 Node 或 pnpm。以后若修改前端源码，必须重新构建 H5 并同步内置资源后再发布；不能只修改 Vue 源文件而继续打旧 H5。

## Google Play 上传及升级

首次创建 Play 应用时确认包名为 `com.joyelleasia.esim`，启用 Play App Signing 并上传上面的 AAB。此任务只生成和验证本地包，没有创建 Play Console 应用或提交公开发布。

建议让 Google 管理正式分发的 app-signing key，把本机密钥作为 upload key 使用。Google Play 会用其 app-signing key 签署分发 APK，可能与这里的本地测试 APK 签名不同，因此二者通常不能直接相互覆盖安装。需要从本地包切换为商店包时，可能要先卸载，本地应用数据随卸载删除。[1]

旧测试版本使用 `com.joyesim.app`，新包名是另一个独立应用，可能与旧版并存，不会继承旧版 WebView 登录状态；请重新登录。以后上传更新时须递增 `versionCode`。应用 ID 在 Play 建立后不可随意更改，应始终保持 `com.joyelleasia.esim`。

签名包可生成并不代表 Play 审核必然通过。上传前仍须完成隐私政策、Data safety、内容分级、商店素材、访问凭据以及当前 Play Console 提示的适用要求。

## References

[1]: https://developer.android.com/studio/publish/app-signing "Android 官方应用签名与 Play App Signing 文档"
