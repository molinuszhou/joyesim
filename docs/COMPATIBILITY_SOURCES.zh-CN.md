# eSIM 兼容性资料维护

页面名单的公开资料核查日为 **2026-12-03**。主体来源为 Airalo 官方帮助页当前名单，其页面标注名单截至 2026 年 11 月；Apple、Samsung 和 Google 的官方说明用于补充重要型号及地区例外。核查日不等于每个型号的发布日期或逐台真机验证日期。[1]

数据保存在 `uniapp_source_v2/src/data/esim-compatible-devices.json`，每个条目带来源 ID、三语言地区提示，来源 URL 和访问日也随快照保存。页面直接使用这份快照，无须调用后台旧的兼容性接口；断网时仍可查看。更新数据文件后必须重建 H5 并同步 `app/src/main/assets/`，不能只更改标题日期。

## 不能按名称一概判断兼容

中国大陆、香港和澳门的 Apple 机型存在不同例外，不能继续沿用“所有大陆 iPhone 都不支持”或“所有港澳型号都不支持”的旧概括。对于 Apple 明确支持 eSIM 的中国大陆销售版，境外运营商 eSIM 的安装还受所在地点和定位服务限制；其他旧型号则继续按具体销售地区提示。页面同时保留设置 eSIM 和港澳双 SIM 官方说明供用户核对。[2] [3] [4]

Samsung 官方名单中明确列出部分新 FE 机型，与 Airalo 旧的 FE 概括性排除不一致。因此不再一概排除 FE。A 系列还有具体地区限制，例如 A23 5G 仅日本、A17 5G 的北美版本；不同官方地区页面范围也可能不同，必须核查准确 SKU、运营商和系统版本。[1] [5] [6]

Pixel 2 仅 Google Fi 服务购入版支持 eSIM，Pixel 3 和 Pixel 3a 有地区及运营商限制。新版 Pixel 支持 eSIM 的公开说明也不等于已解锁或任意双 SIM 功能都可用。[7] [8] [9]

其他厂商主要保留 Airalo 明确列出的手机、PDA、蜂窝平板及 Surface 设备，并标注“仅部分销售地区/运营商版本支持”。未逐型号完成厂商二次复核，不能把受限名单当成全世界所有销售版本的保证。Wi-Fi-only 平板未纳入。为减少重复，合并了来源的 Galaxy Fold/Z Fold、Pixel 5a/5a 5G、S23/S23 5G 别名；不根据系列代际自行编造未明确列出的新型号。[1]

## 购买前在设备上确认

用户应同时核对销售地区和型号编号、系统里的“添加 eSIM”入口及运营商解锁状态。`*#06#` 或“关于本机”中的 EID 是初步硬件线索，不保证已解锁，也不保证任意旅行 eSIM 都能安装。设备没有列入名单不等于一定不支持，应以厂商对准确版本的确认结果为准。[1] [2] [7]

土耳其购入的部分旧 Apple 设备可能需先启用 eSIM；官方服务商指引可能涉及备份及抹除，不应未经备份自行执行。页面只做限制提醒，没有替用户执行任何设备设置或抹除操作。[10]

## References

[1]: https://www.airalo.com/help/about-airalo/NFHQSUXFCZOM/what-devices-support-esim/D2N6OZSVVM9W "Airalo 官方兼容设备与品牌例外名单"
[2]: https://support.apple.com/en-us/118669 "Apple 在 iPhone 上设置 eSIM"
[3]: https://support.apple.com/en-us/123879 "Apple 在中国大陆使用 iPhone eSIM"
[4]: https://support.apple.com/en-us/108898 "Apple 两张 nano-SIM 卡及港澳 eSIM 型号例外"
[5]: https://www.samsung.com/uk/support/mobile-devices/galaxy-esim-and-supported-network-carriers/ "Samsung 英国设备与地区限制"
[6]: https://www.samsung.com/au/support/mobile-devices/esim-compatibility/ "Samsung 澳大利亚 eSIM 兼容名单"
[7]: https://support.google.com/pixelphone/answer/7086887?hl=en "Google 为 Pixel 添加 SIM 与 eSIM"
[8]: https://support.google.com/pixelphone/answer/9449293?hl=en "Google Pixel 双 SIM 使用说明"
[9]: https://support.google.com/pixelphone/answer/16115741?hl=en "Google eSIM 与近期 Pixel 说明"
[10]: https://www.airalo.com/help/getting-started-with-airalo/E8DFWD88SHUX/how-do-i-activate-the-esim-on-an-iphone-or-ipad-in-turkey/7PCBECKNAPOB "Airalo 在土耳其启用 Apple 设备 eSIM"
