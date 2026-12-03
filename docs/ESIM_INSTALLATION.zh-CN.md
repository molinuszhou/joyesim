# Android 与 iOS eSIM 安装说明

eSIM 详情页的“Android / iOS 安装说明”默认打开 Android。用户可在弹窗顶部切换 iOS，并选择 API 提供的设备型号或系统版本指引。二维码、手动安装信息和网络设置均只读取当前所选平台与指引的数据，不使用其他平台的字段补缺。

后台现有 `/airalo/sim/:iccid/instructions` 接口已透传 Airalo 的安装说明，不需要修改线上后台安装接口。官方响应包含 `instructions.android` 和 `instructions.ios`，每项提供 `installation_via_qr_code`、`installation_manual` 和 `network_setup`。[1]

两平台的二维码不一定不同：同一 eSIM 的 LPA 安装凭据可能相同，而操作步骤及平台专属直接安装链接不同。本实现不假定二维码相同或不同，始终显示 API 当前平台条目中的 `qr_code_url`，也不将 Apple 的直接安装链接当作 Android 二维码。[1] [2]

Android 的手动安装可只返回 `smdp_address_and_activation_code`。新弹窗完整显示并支持复制该字段；若为标准 `LPA:1$地址$激活码`，同时展示其中的 SM-DP+ 地址和激活码，便于需要分别输入的设备。只从当前条目的真实手动安装信息解析，不使用示例 eSIM 或其他平台的凭据。

旧 iOS 组件在接口失败时会显示本地 `TEST` 激活码对应的测试二维码，已删除该运行组件及回退逻辑。现在请求失败会显示错误和重试按钮；缺少平台、二维码或手动信息时也有明确提示。更换 eSIM、关闭弹窗或切换语言时会清除旧数据，并忽略已过期的异步请求结果。每次打开都会重新获取，以免继续使用过期的签名二维码 URL。

安装步骤与 APN/网络指引直接使用当前平台的 API 返回值，不再为 Android 显示原有硬编码的 iOS 分步动画。二维码加载失败时不会自动截图或显示测试码，用户可重试或使用手动安装。二维码分享仍保留；二维码与激活码相当于安装凭据，不应公开。

## 离线回归

使用 Node 22 或更新版本运行 9 项纯函数单元测试：

```sh
node --test tests/installation_instructions.test.mjs
```

构建 H5 并同步 `app/src/main/assets` 后，使用 Python Playwright 及本机 Chrome 运行 11 项真实页面回归：

```powershell
python -m http.server 8766 --bind 127.0.0.1 --directory app/src/main/assets
# 在另一个终端运行
python tests/installation_regression.py --url http://127.0.0.1:8766/ --output release-output/installation-regression --chromium "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

测试覆盖三种屏幕尺寸、默认 Android、两个平台返回不同 QR、型号和版本切换、Android 完整激活码、平台网络说明隔离、缺少数据、HTTP/业务/网络错误与重试，以及两个平台 QR URL 相同时的图片加载状态。所有外部请求被阻止，二维码图片及激活码全部是模拟数据，不会安装 eSIM、真实下单或扣费。

已有 16 项结算回归仍可用 `tests/checkout_regression.py` 执行。签名构建继续执行 3 项发布身份 JUnit，版本保持 `1.0.0`，内部版本号递增为 `106`。测试不能代替真机扫码安装；本次没有使用截图中的真实 eSIM 安装凭据进行激活测试。

## References

[1]: https://developers.partners.airalo.com/get-installation-instructions-11883029e0 "Airalo 官方安装说明接口"
[2]: https://developers.partners.airalo.com/esim-installation-methods-for-api-partners-824105m0 "Airalo API 合作方 eSIM 安装方式"
