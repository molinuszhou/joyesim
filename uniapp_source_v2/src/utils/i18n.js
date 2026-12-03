// i18n国际化工具
import { ref, reactive } from 'vue'

// 语言包数据
const messages = {
  'zh-CN': {
    // 通用
    'common.loading': '加载中...',
    'common.confirm': '确认',
    'common.cancel': '取消',
    'common.save': '保存',
    'common.edit': '编辑',
    'common.delete': '删除',
    'common.close': '关闭',
    'common.back': '返回',
    'common.next': '下一步',
    'common.previous': '上一步',
    'common.search': '搜索',
    'common.clear': '清空',
    'common.success': '成功',
    'common.failed': '失败',
    'common.error': '错误',
    'common.warning': '警告',
    'common.info': '提示',
    'common.retry': '重试',
    'common.complete': '完成',
    'common.swipeToNavigate': '左右滑动切换步骤',
    'common.day': '天',
    'common.minute': '分钟',
    'common.piece': '条',
    'common.userNotLogin': '用户未登录',
    'common.networkError': '网络错误，请重试',
    'common.operationFailed': '操作失败',
    'common.refreshSuccess': '刷新成功',
    'common.refreshFailed': '刷新失败',
    'common.noData': '暂无数据',
    
    // 步骤指南数据
    'stepGuide.step1.title': '欢迎使用分步指南!',
    'stepGuide.step1.description': '借助动画说明轻松安装您的eSIM 并访问蜂窝网络。请确保认真完成所有步骤,以保证您的eSIM能够成功生效。',
    'stepGuide.step2.title': '添加 eSIM 或设置蜂窝数据套餐',
    'stepGuide.step2.description': '在您的设备上，前往"设置 > 蜂窝网络 > 添加 eSIM 或设置蜂窝号码 > 使用二维码"。*安装eSIM前，请确保您的设备有稳定的网络连接。',
    'stepGuide.step3.title': '扫描二维码',
    'stepGuide.step3.description': '扫描二维码或使用截图（适用于iOS 17.3及以下版本）。轻点"打开照片"，从相机胶卷中选择照片，轻点"下一步"，然后轻点"继续"两次，等待片刻。eSIM将连接到网络，这可能需要几分钟时间，最后轻点"完成"。',
    'stepGuide.step4.title': '为新 eSIM 号码选择一个标签',
    'stepGuide.step4.description': '选择新的eSIM号码，选择建议的标签之一（例如"旅行"）或创建自定义标签（例如"JoyeSIM"），然后轻点"继续"。',
    'stepGuide.step5.title': '选择默认号码',
    'stepGuide.step5.description': '选择"主号"作为您的默认号码，然后轻点"继续"。选择"主号"用于您的Apple ID，用于iMessage和FaceTime通话，然后轻点"继续"。选择新的eSIM号码用于蜂窝网络，然后轻点"继续"。',
    'stepGuide.step6.title': '开启您的eSIM',
    'stepGuide.step6.description': '前往"蜂窝网络"，选择设备上最近下载的eSIM。开启"启用此号码"开关，然后选择新的eSIM号码用于蜂窝网络。',
    'stepGuide.step7.title': '选择支持的网络',
    'stepGuide.step7.description': '轻点"网络选择"，禁用"自动"开关。如果您的eSIM连接到错误的网络，则手动选择"T-Mobile, Verizon"。',
    'stepGuide.step8.title': '开启数据漫游',
    'stepGuide.step8.description': '为新 eSIM 号码开启"数据漫游"开关。*确保关闭主号的"数据漫游"开关，以免运营商收费。',
    'stepGuide.step9.title': '恭喜!',
    'stepGuide.step9.description': '设置完毕!在您的eSIM 自动连接到支持的网络后，您将能够使用蜂窝网络。希望您的eSIM使用愉快并与我们分享您的体验。',
    
    // 导航
    'nav.shop': '商店',
    'nav.myEsim': '我的 eSIM',
    'nav.profile': '个人资料',
    
    // 首页
    'home.searchPlaceholder': '您需要在哪里使用 eSIM？',
    'home.popular': '热门',
    'home.local': '本地',
    'home.regional': '区域',
    'home.global': '全球',
    'home.localEsim': '本地 eSIM',
    'home.regionalEsim': '区域 eSIM',
    'home.globalEsim': '全球 eSIM',
    'home.hotCountries': '热门国家/地区',
    'home.allCountries': '所有国家/地区',
    'home.showHotCountries': '显示热门国家/地区',
    'home.showAllCountries': '显示200多个国家/地区',
    'home.coverageTitle': '支持的国家/地区',
    'home.countrySearchPlaceholder': '国家/地区名称',
    'home.foundCountries': '找到 {count} 个国家/地区',
    'home.banner1.title': '更好的连接方式',
    'home.banner1.description': '购买 eSIM，享受全球经济实惠、可靠的网络覆盖——从 200+ 个地点中选择。',
    'home.banner2.title': '第一笔订单，享折上折，最高可达7折',
    'home.banner2.description': '尽情观看视频、听音乐、下载应用——获得无限数据，享受不间断的连接。',
    'home.packageList.popular.title': '热门地点',
    'home.packageList.popular.description': '探索我们最受欢迎的 eSIM — 套餐从显示的价格开始。',
    'home.packageList.local.title': '本地 eSIM',
    'home.packageList.local.description': '在您需要的地方获得本地覆盖 — 套餐从显示的价格开始。',
    'home.packageList.regional.title': '区域 eSIM',
    'home.packageList.regional.description': '使用一个 eSIM 获得区域覆盖 — 套餐从显示的价格开始。',
    'home.packageList.global.title': '全球 eSIM',
    'home.packageList.global.description': '使用一个 eSIM 获得全球覆盖 — 套餐从显示的价格开始。',
    'packageDetail.title': '套餐详情',
    'packageDetail.checkCompatibility': 'Check compatibility',
    'packageDetail.isDeviceCompatible': '此设备是否兼容？',
    'packageDetail.check': '检查',
    'packageDetail.data': '数据',
    'packageDetail.standard': '标准',
    'packageDetail.unlimited': '无限',
    'packageDetail.choosePackage': '选择您的套餐',
    'packageDetail.buyNow': '立即购买',
    'packageDetail.noPackages': '暂无套餐',
    'packageDetail.countriesAndNetworks': '{count} 国家/地区和网络',
    'packageDetail.countriesAndNetworksTitle': '国家/地区和网络',
    'packageDetail.firstOrderDiscount': '首笔订单享{discount}',
    
    // 登录注册
    'auth.welcomeBack': '欢迎回来',
    'auth.loginAccount': '请登录您的账户',
    'auth.usernamePlaceholder': '请输入用户名',
    'login.usernamePlaceholder': '请输入用户名/邮箱',
    'auth.passwordPlaceholder': '请输入密码',
    'auth.login': '登录',
    'auth.loggingIn': '登录中...',
    'auth.forgotPassword': '忘记密码？',
    'auth.registerNow': '立即注册',
    'auth.orLoginWith': '或使用以下方式登录',
    'auth.smsLogin': '短信',
    'auth.wechatLogin': '微信',
    'auth.qqLogin': 'QQ',
    'auth.weiboLogin': '微博',
    'auth.appleLogin': 'Apple登录',
    'auth.loginSuccess': '登录成功',
    'auth.loginFailed': '登录失败',
    'auth.loginError': '登录失败，请重试',
    'auth.wechatLoginSuccess': '微信登录成功',
    'auth.wechatLoginFailed': '微信登录失败',
    'auth.appleLoginSuccess': 'Apple登录成功',
    'auth.appleLoginFailed': 'Apple登录失败',
    'auth.appleLoginCanceled': '用户取消授权',
    'auth.appleLoginInvalidResponse': '返回值无效',
    'auth.appleLoginNotHandled': '请求未处理',
    'auth.appleLoginAuthFailed': '授权失败',
    'auth.featureDeveloping': '{platform}登录功能开发中...',
    'auth.contactService': '请联系客服重置密码',
    'auth.welcomeRegister': '欢迎注册',
    'auth.fillRegisterInfo': '请填写注册信息',
    'auth.confirmPasswordPlaceholder': '请再次输入密码',
    'auth.confirm': '确定',
    'auth.registering': '注册中...',
    'auth.backToLogin': '返回登录',
    'auth.pleaseEnterUsername': '请输入用户名',
    'auth.pleaseEnterPassword': '请输入密码',
    'auth.passwordAtLeast6': '密码至少6位',
    'auth.passwordNotMatch': '两次输入的密码不一致',
    'auth.registerSuccess': '注册成功，请登录',
    'auth.emailPlaceholder': '请输入邮箱',
    'auth.verificationCodePlaceholder': '请输入验证码',
    'auth.getVerificationCode': '获取验证码',
    'auth.resendVerificationCode': '重新发送',
    'auth.pleaseEnterEmail': '请输入邮箱',
    'auth.pleaseEnterVerificationCode': '请输入验证码',
    'auth.pleaseEnterUsername': '请输入用户名',
    'auth.invalidEmailFormat': '请输入正确的邮箱格式',
    'auth.verificationCodeSent': '验证码已发送',
    'auth.verificationCodeResent': '验证码已重新发送',
    'auth.countdownSeconds': '{seconds}秒后重新发送',
    'auth.forgotPasswordTitle': '忘记了密码',
    'auth.forgotPasswordDesc': '您可以通过在下面输入电子邮件来重置密码。然后，我们将向您发送一封电子邮件，其中包含重置密码的链接。',
    'auth.emailPlaceholder': '电子邮件',
    'auth.continue': '继续',
    'auth.resetPasswordTitle': '重置密码',
    'auth.enterNewPassword': '请输入新密码',
    'auth.confirmNewPassword': '请再次输入新密码',
    'auth.resetPasswordSuccess': '密码重置成功',
    'auth.emailSentSuccess': '验证码已发送到您的邮箱',
    'auth.verificationCodeSent': '验证码已发送',
    'auth.pleaseEnterVerificationCode': '请输入验证码',
    'auth.verificationCodeIncorrect': '验证码不正确',
    'auth.verificationCodeCorrect': '验证码正确',
    'auth.pleaseEnterEmail': '请输入邮箱',
    'auth.invalidEmailFormat': '请输入正确的邮箱格式',
    'auth.pleaseEnterPassword': '请输入密码',
    'auth.passwordAtLeast6': '密码至少6位',
    'auth.passwordNotMatch': '两次输入的密码不一致',
    'auth.sendVerificationCodeFailed': '发送验证码失败',
    'auth.resetPasswordFailed': '重置密码失败',
    'auth.registerFailed': '注册失败',
    'auth.saveTokenFailed': '保存token失败',
    'auth.getTokenFailed': '获取token失败',
    'auth.removeTokenFailed': '清除token失败',
    'auth.saveUserInfoFailed': '保存用户信息失败',
    'auth.getUserInfoFailed': '获取用户信息失败',
    'auth.removeUserInfoFailed': '清除用户信息失败',
    
    // 个人资料
    'profile.title': '个人资料',
    'profile.accountInfo': '账户信息',
    'profile.savedCards': '已保存的银行卡',
    'profile.orders': '订单',
    'profile.language': '语言',
    'profile.currency': '货币',
    'profile.helpCenter': '帮助中心',
    'profile.privacyPolicy': '隐私政策',
    'profile.logout': '退出',
    'profile.confirmLogout': '确认退出',
    'profile.logoutConfirm': '您确定要退出登录吗？',
    'profile.deleteAccount': '注销账户',
    'profile.deleteAccountConfirm': '您确定要注销账户吗？',
    'profile.deleteAccountWarning': '注销后，您的账户信息将被永久删除，无法恢复。',
    'profile.sendVerificationCode': '重新发送验证码',
    'profile.verificationCodeSent': '验证码已发送到您的邮箱',
    'profile.enterVerificationCode': '请输入验证码',
    'profile.verificationCodePlaceholder': '请输入验证码',
    'profile.confirmDelete': '确认注销',
    'profile.deleteAccountSuccess': '账户注销成功',
    'profile.deleteAccountFailed': '账户注销失败',
    'profile.firstName': '用户名',
    'profile.firstNamePlaceholder': '请输入用户名',
    'profile.lastName': '姓氏 (可选)',
    'profile.lastNamePlaceholder': '请输入姓氏',
    'profile.email': '电子邮件',
    'profile.emailPlaceholder': '请输入邮箱',
    'profile.currentPassword': '当前密码',
    'profile.passwordPlaceholder': '请输入密码',
    'profile.saveChanges': '保存更改',
    'profile.saveSuccess': '保存成功',
    'profile.deleteConfirm': '确认删除',
    'profile.deleteCardConfirm': '确定要删除{bankName}的银行卡吗？',
    'profile.deleteSuccess': '删除成功',
    'profile.viewReceipt': '查看收据功能开发中...',
    'profile.languageSuccess': '语言设置成功',
    'profile.currencySetting': '货币设置功能开发中...',
    'profile.helpCenterFeature': '帮助中心功能开发中...',
    'profile.orderDetail': '详细信息',
    'profile.validity': '有效期',
    'profile.data': '数据',
    'profile.loginPromptText': '登录 / 注册',
    'profile.loginPromptInfo': '您可以设置语言、查看隐私政策等基础功能',
    'profile.appleEmailEditBlocked': '苹果登录方式的用户暂不支持修改电子邮件',
    'profile.applePasswordEditBlocked': '苹果登录方式的用户暂不支持修改密码',
    'profile.helpCenterViewAllCategories': '查看所有类别',
    'profile.helpCenterViewRelated': '查看相关文章',
    'profile.helpCenterSearchPlaceholder': '搜索问题或关键词',
    'profile.helpCenterSearchResult': '搜索结果',
    'profile.emptyHelpCenter': '暂无帮助内容',
    
    // 语言选项
    'language.simplifiedChinese': '简体中文',
    'language.traditionalChinese': '繁體中文',
    'language.english': 'English',
    'language.currency': '美元 (USD) $',
    
    // 订单相关
    'order.status.pending': '待支付',
'order.status.processing': '处理中',
'order.status.completed': '已完成',
'order.status.failed': '失败',
'order.status.cancelled': '已取消',
'order.status.active': '活跃',
'order.status.expired': '已过期',
'order.package.free': '免费',
    'order.package.paid': '付费',
    'order.coverage.local': '本地',
    'order.coverage.regional': '区域',
    'order.coverage.global': '全球',
    'order.validity.day': '1天',
    'order.validity.days': '{days}天',
    'order.validity.week': '1周',
    'order.validity.weeks': '{weeks}周',
    'order.validity.month': '1月',
    'order.validity.months': '{months}月',
    'order.data.gb': '{gb} GB',
    'order.data.mb': '{mb} MB',
    'order.price.free': '£0.00',
    'order.price.paid': '£{price}',
    
    // 银行卡
    'card.bankName': '银行名称',
    'card.cardNumber': '卡号',
    'card.expiryDate': '有效期',
    'card.cardholderName': '持卡人姓名',
    'card.addCard': '添加银行卡',
    'card.editCard': '编辑银行卡',
    'card.deleteCard': '删除银行卡',
    'card.cardName': '卡片名称',
    'card.editSavedCard': '编辑已保存的银行卡',
    'card.addNewCard': '添加新银行卡',
    'card.saveChanges': '保存更改',
    'card.add': '添加',
    'card.processing': '处理中...',
    'card.securityDetails': '详细了解安全性',
    'card.securityDescription': 'Stripe 已经过 PCI 认证审核员，并通过了 PCI 服务提供商1级认证。这是支付行业中最严格的认证级别。',
    'card.learnMore': '了解详情',
    'card.poweredByStripe': 'Powered by stripe',
    'card.pleaseCompleteInfo': '请填写完整信息',
    'card.pleaseEnterCorrectCardNumber': '请输入正确的卡号',
    'card.pleaseEnterCorrectExpiryDate': '请输入正确的到期日期（MM/YY）',
    'card.pleaseEnterCorrectCVV': '请输入正确的CVV',
    'card.cardExpired': '银行卡已过期',
    'card.submitFailed': '提交失败，请重试',
    
    // 模态框
    'modal.title': '标题',
    'modal.content': '内容',
    'modal.ok': '确定',
    'modal.cancel': '取消',
    'modal.close': '关闭',
    
    // 错误信息
    'error.title': '错误',
    'error.network': '网络错误，请检查网络连接',
    'error.server': '服务器错误，请稍后重试',
    'error.unknown': '未知错误，请重试',
    'error.validation': '输入验证失败',
    'error.invalidUsername': '用户名格式不正确',
    'error.invalidPassword': '密码格式不正确',
    'error.invalidEmail': '邮箱格式不正确',
    'error.loginExpired': '登录已过期，请重新登录',
    'error.insufficientPermissions': '权限不足',
    'error.resourceNotFound': '请求的资源不存在',
    'error.serverError': '服务器内部错误',
    'error.requestFailed': '请求失败',
    'error.requestTimeout': '请求超时，请检查网络连接',
    'error.networkConnectionFailed': '网络连接失败，请检查网络设置',
    'error.networkError': '网络错误，请稍后重试',
    
    // 支付错误码
    'payment.error.userCancelled': '用户取消支付',
    'payment.error.networkError': '网络错误，支付失败',
    'payment.error.paymentFailed': '支付失败，请重试',
    'payment.error.invalidCard': '银行卡信息无效',
    'payment.error.insufficientFunds': '余额不足',
    'payment.error.cardExpired': '银行卡已过期',
    'payment.error.cardDeclined': '银行卡被拒绝',
    'payment.error.timeout': '支付超时，请重试',
    'payment.error.unknown': '支付出现未知错误',
    'payment.error.systemError': '系统错误，请稍后重试',
    
    // 成功信息
    'success.operation': '操作成功',
    'success.save': '保存成功',
    'success.delete': '删除成功',
    'success.update': '更新成功',
    'success.create': '创建成功',
    
    // 我的eSIM
    'myesim.currentEsim': '当前 eSIM',
    'myesim.archivedEsim': '归档的 eSIM',
    'myesim.description': '查看和管理您已购买的任何 eSIM。',
    
    // 当前eSIM
    'currentEsim.noCurrentEsim': '暂无当前 eSIM',
    'currentEsim.noCurrentEsimDesc': '您还没有任何当前使用的 eSIM',
    'currentEsim.archiveSuccess': '成功',
    'currentEsim.archiveSuccessMessage': '您的 eSIM 已成功归档。',
    'currentEsim.archiveFailed': '归档失败，请重试',
    
    // 归档eSIM
    'archivedEsim.noArchivedEsim': '暂无归档的 eSIM',
    'archivedEsim.noArchivedEsimDesc': '您还没有任何归档的 eSIM',
    'archivedEsim.archiveSuccess': 'eSIM 已成功归档',
    'archivedEsim.restoreSuccess': '成功',
    'archivedEsim.restoreSuccessMessage': '您的 eSIM 已成功恢复。',
    'archivedEsim.restoreFailed': '恢复失败，请重试',
    
    // eSIM详情
    'esimDetail.howToHandleEsim': '要如何处理 eSIM?',
    'esimDetail.archive': '归档',
    'esimDetail.delete': '删除',
    'esimDetail.restore': '恢复',
    'esimDetail.confirmArchive': '确定要归档 eSIM 吗?',
    'esimDetail.confirmRestore': '确定要恢复此 eSIM 并将其移动到当前 eSIM 吗?',
    'esimDetail.confirmDelete': '从账户中删除？',
    'esimDetail.deleteWarning1': '如果您删除 eSIM，将无法充值、续费或跟踪使用情况。',
    'esimDetail.deleteWarning2': '这不会从您的设备中删除已安装的 eSIM。',
    'esimDetail.deleteEsim': '删除 eSIM',
    'esimDetail.deleteSuccess': '删除成功',
    'esimDetail.deleteFailed': '删除失败，请重试',
    
    // eSIM相关
    'esim.welcomePackage': 'eSIM 欢迎套餐',
    'esim.free': '免费',
    'esim.coverage': '覆盖范围',
    'esim.remainingData': '剩余数据',
    'esim.recharge': '充值',
    'esim.details': '详细信息',
    'esim.wantToBuyNew': '您想要购买新的 eSIM 吗?',
    'esim.visitStoreToChoose': '您可以访问我们的商店并选择 eSIM!',
    'esim.buyEsim': '购买 eSIM',
    'esim.freeWelcomePackage': '免费的 eSIM 欢迎套餐',
    'esim.usCoverageDescription': '此 eSIM 适用于前往美国的旅客。覆盖美国的全部 50 个州以及波多黎各。',
    'esim.purchaseSuccess': '购买成功！',
    'esim.iccidNumber': 'ICCID 编号',
    'esim.showMore': '显示更多',
    'esim.warningInstallOnce': '警告! 大多数 eSIM 只能安装一次。如果您从设备中移除 eSIM, 将无法再次安装。',
    'esim.warningActivateBy': '请注意, 您必须在 27 7月 2026 之前激活您购买的 eSIM。',
    'esim.installEsim': '安装 eSIM',
    'esim.androidDevice': 'Android 设备',
    'esim.iosDevice': 'iOS 设备',
    'esim.usage': '使用情况',
    'esim.usedData': '已用数据',
    'esim.totalData': '总数据',
    'esim.lowDataNotification': '流量不足通知',
    'esim.notificationPermissionDisabled': '在设置中允许通知,以便在剩余流量较少或您的套餐即将到期时收到通知。',
    'esim.myPlan': '我的套餐',
    'esim.notActivated': '未激活',
    'esim.activated': '已激活',
    'esim.status.notActive': '未激活',
    'esim.status.active': '已激活',
    'esim.status.finished': '已完成',
    'esim.status.unknown': '未知',
    'esim.status.expired': '已过期',
    'esim.expiration': '过期时间',
    'esim.validity': '有效期',
    'esim.remainingValidity': '剩余天数',
    'esim.data': '数据',
    'esim.totalDataAmount': '数据总量',
    'esim.unlimited': '无限',
    'esim.packageHistory': '套餐历史记录',
    'esim.collapse': '套餐历史记录',
    'esim.buyTopupPlan': '购买充值套餐',
    'esim.purchase': '购买',
    'esim.backToMyEsim': '返回我的eSIM',
    
    // iOS安装详情
    'iosInstall.title': 'iOS 设备',
    'iosInstall.qrCode': '二维码',
    'iosInstall.manual': '手动',
    'iosInstall.warning': '警告! 大多数 eSIM 只能安装一次。如果您从设备中移除 eSIM, 将无法再次安装。',
    'iosInstall.step1Title': '第 1/3 步 - 选择 iOS 版本',
    'iosInstall.step2Title': '第 2/3 步 - 安装 eSIM',
    'iosInstall.step3Title': '第 3/3 步 - 访问数据',
    'iosInstall.selectIosVersion': '选择 iOS 版本',
    'iosInstall.selectIosVersionDesc': '选择您的 iOS 版本以查看所选 iOS 版本的可用 eSIM 安装说明。',
    'iosInstall.other': '其他',
    'iosInstall.scanQrCode': '通过打印或在另一设备上显示来扫描二维码, 以安装 eSIM。*安装前, 请确保设备的互联网连接稳定。',
    'iosInstall.shareQrCode': '分享二维码',
    'iosInstall.showStepByStepGuide': '显示分步指南',
    'iosInstall.manualInstallDesc': '复制此信息, 并手动输入信息以安装eSIM。*安装前, 请确保设备的互联网连接稳定。',
    'iosInstall.smdpAddress': 'SM-DP+ 地址',
    'iosInstall.activationCode': '激活码',
    'iosInstall.copy': '复制',
    'iosInstall.network': '网络',
    'iosInstall.apn': 'APN',
    'iosInstall.apnAutoSet': 'APN会自动设置',
    'iosInstall.dataRoaming': '数据漫游',
    'iosInstall.on': '开',
    'iosInstall.off': '关',
    'iosInstall.moreMenuTitle': '关于 eSIM 安装和数据访问过程, 您想做什么?',
    'iosInstall.importantTips': '访问重要提示',
    
    // 重要提示
    'importantTips.title': '重要提示',
    'importantTips.step1Title': '保持对互联网连接的访问稳定',
    'importantTips.step1Description': '安装eSIM前，请确保设备的互联网连接稳定。这有助于避免安装错误。',
    'importantTips.step2Title': '切勿中断 eSIM 安装过程',
    'importantTips.step2Description': '开始安装 eSIM后，切勿中断安装。可能会发生安装错误，eSIM 可能无法恢复。',
    'importantTips.step3Title': '请勿删除您的 eSIM',
    'importantTips.step3Description': '大多数 eSIM 只能安装一次。如果您从设备中删除 eSIM，将无法再次安装。如果您不再使用 eSIM，可将其从设备中删除。',
    'importantTips.step4Title': '认真完成所有步骤',
    'importantTips.step4Description': '请确保认真完成所有步骤，以保证您的eSIM 能够成功生效。',
    'importantTips.nextStep': '下一步',
    'importantTips.gotIt': '好的，知道了',
    'iosInstall.tutorial': '显示入门教程',
    'iosInstall.screenshot': '保存屏幕截图',
    'iosInstall.ios15AndEarlier': 'iOS 15 和早期版本',
    'iosInstall.ios16': 'iOS 16',
    'iosInstall.ios17AndLater': 'iOS 17 及更高版本',
    'iosInstall.screenshotSuccess': '截图保存成功',
    'iosInstall.screenshotError': '截图保存失败',
    'iosInstall.manualScreenshot': '请手动截图保存',
    'iosInstall.qrCodeError': '二维码加载失败',
    'iosInstall.screenshotLoading': '正在截图...',
    'iosInstall.screenshotNotAvailable': '截图功能暂不可用',
    'iosInstall.imageDownloaded': '图片已下载',
    'iosInstall.screenshotFileName': 'eSIM安装指南',
    'iosInstall.qrCodeLoadFailed': '二维码图片加载失败',
    
    // 更多信息
    'moreInfo.title': '更多信息',
    'moreInfo.network': '网络',
    'moreInfo.planType': '套餐类型',
    'moreInfo.dataOnly': '仅数据',
    'moreInfo.dataSmsVoice': '数据/短信/通话',
    'moreInfo.smsOnly': '仅短信',
    'moreInfo.voiceOnly': '仅通话',
    'moreInfo.unknown': '未知',
    'moreInfo.validityPolicy': '有效性政策',
    'moreInfo.validityPolicyDescription': '当 eSIM 连接到其覆盖范围内的移动网络时,有效期开始计算。如果您在覆盖范围以外安装 eSIM,则可以在到达后连接到网络。',
    'moreInfo.ipRouting': 'IP 路由',
    'moreInfo.no': '否',
    'moreInfo.eKYC': 'eKYC (身份验证)',
    'moreInfo.notRequired': '非必需',
    'moreInfo.topupOptions': '充值选项',
    'moreInfo.available': '可用',
    'moreInfo.otherInfo': '其他信息',
    'moreInfo.usCoverageDescription': '此 eSIM 适用于前往美国的旅客。覆盖美国的全部 50 个州以及波多黎各。',
    
    // 订单相关
    'order.completed': '订单已完成',
    'order.thankYou': '感谢您的订单。',
    'order.confirmationSent': '我们已将确认回执发送至{email}。',
    'order.orderId': '订单 ID',
    'order.price': '价格',
    'order.paymentDetails': '付款明细',
    'order.total': '总价',
    'order.howToInstall': '如何安装 eSIM',
    'order.installDescription': '您现在可以通过访问 eSIM 详细信息来安装 eSIM。',
    'order.goToEsimDetails': '转到 eSIM 详细信息',
    'order.viewEsimDetails': '查看 eSIM 详细信息',
    'order.orderDate': '订单日期',
    'order.status': '订单状态',
    'order.viewReceipt': '查看收据',
    'order.deleteConfirm': '确认删除',
    'order.deleteOrderDetail': '删除订单详细信息',
    'order.deleteOrderDetailConfirm': '确定要删除此订单详细信息吗？',
    'order.goToPay': '去支付',
    'order.cancelOrder': '取消订单',
    'order.discontinued': '已下架',
    'order.discontinuedCannotTopup': '该套餐已下架，无法充值',
    'order.discontinuedCannotTopupShort': '已下架',
    
    // 支付方式
    'payment.selectMethod': '选择付款方式',
    'payment.paymentMethods': '付款方式',
    'payment.pleaseSelect': '请在下面选择您的付款方式。',
    'payment.creditDebitCard': '信用卡/借记卡',
    'payment.cardTypes': 'Visa、Mastercard、AMEX、JCB、Discover',
    'payment.paypal': 'PayPal',
    'payment.applePay': 'ApplePay',
    'payment.select': '选择',
    
    // 已保存的银行卡
    'savedCards.savedCards': '已保存的银行卡',
    'savedCards.selectCardDescription': '请在下面选择您的信用卡。*您可以随时从个人资料中删除已保存的信用卡。',
    'savedCards.expiryDate': '到期日期',
    'savedCards.securityDetails': '详细了解安全性',
    'savedCards.securityDescription': 'Stripe 已经过 PCI 认证审核员的审核,并通过了 PCI 服务提供商1级认证。这是支付行业中最严格的认证级别。',
    'savedCards.learnMore': '了解详情',
    'savedCards.poweredByStripe': 'Powered by stripe',
    'savedCards.addNewCard': '添加新信用卡',
    'savedCards.noCardsMessage': '您还没有任何已保存的银行卡。',
    'savedCards.noCardsSubMessage': '添加新银行卡时,您将在此处看到已保存的银行卡详细信息。',
    'savedCards.payWithCardInput': '支付时输入卡号',
    'savedCards.payWithCardInputDesc': '该付款方式在付款时需要临时输入卡号，并不会保存银行卡信息到当前APP',
    'savedCards.tempPayment': '直接支付',
    'savedCards.tempPaymentDesc': '在支付时输入支付卡片信息，卡片信息并不保存到APP',
    'savedCards.deleteConfirm': '确认删除',
    'savedCards.deleteCardConfirm': '确定要删除这张银行卡吗？',
    'savedCards.deleteSuccess': '删除成功',
    'savedCards.deleteFailed': '删除失败',
    'savedCards.loading': '加载中...',
    'savedCards.loadFailed': '加载银行卡失败',
    'savedCards.userNotFound': '用户信息获取失败，请重新登录',
    'savedCards.updateSuccess': '银行卡更新成功',
    'savedCards.addSuccess': '银行卡添加成功',
    'savedCards.ccbBank': '建设银行',
    'savedCards.icbcBank': '工商银行',
    'savedCards.abcBank': '农业银行',
    'savedCards.select': '选择',
    'savedCards.orAddCard': '或添加信用卡/借记卡',
    
    // 安全结账
    'checkout.secureCheckout': '安全结账',
    'checkout.stayConnected': 'Stay connected In Hong Kong',
    'checkout.travelersChoice': 'Traveler\'s Choice',
    'checkout.selectPaymentDescription': '您可以选择或更改付款方式,以完成订单。',
    'checkout.change': '更改',
    'checkout.deviceCompatibilityText': '在完成此订单前,请确认您的设备支持 eSIM 并且网络已解锁。',
    'checkout.learnMore': '了解详情',
    'checkout.pendingAmount': '待支付金额',
    'checkout.completeOrder': '完成订单',
    'checkout.creatingOrder': '创建订单中...',
    'checkout.pleaseSelectPayment': '请选择一种付款方式，以完成订单。',
    'checkout.pleaseConfirmDevice': '请确认您的设备兼容以完成订单。',
    'checkout.applePayNotSupported': '您的设备不支持 Apple Pay，请选择其他付款方式。',
    'checkout.orderCreateFailed': '订单创建失败，请重试。',
    'checkout.orderCreateError': '创建订单失败，请重试',
    'checkout.paymentVerificationFailed': '支付验证失败，请重试',
    'checkout.paymentFailed': '支付失败，请重试',
    'checkout.paymentProviderError': '获取支付方式失败',
    'checkout.productNotFound': '产品未找到',
    'checkout.stripeNotSupported': '不支持Stripe支付',
    'checkout.orderProcessFailed': '订单处理失败',
    
    // 立即购买
    'buyNow.packageDetails': '套餐详情',
    'buyNow.existingTopupPlans': '现有充值套餐 ({count})',
    'buyNow.supportedCountries': '支持的国家/地区',
    'buyNow.countrySearchPlaceholder': '国家名称',
    'buyNow.selectCountry': '选择国家',
    'buyNow.moreInfo': '更多信息',
    'buyNow.purchase': '购买',
    'buyNow.hongKong': '中国香港',
    'buyNow.thirtyDays': '30天',
    
    // 区域eSIM
    'regionalEsim.region': '地区',
    'regionPackage.packageCount': '套餐数量',
    'regionPackage.countriesRegions': '{count} 国家/地区',
    
    // 搜索面板
    'searchPanel.local': '本地',
    'searchPanel.regional': '区域',
    'searchPanel.global': '全球',
    'searchPanel.noResults': '无搜索结果',
    
    // 全球eSIM
    'globalEsim.data': '数据',
    'globalEsim.dataCallSms': '数据/通话/短信',
    'globalEsim.mostPopular': '最受欢迎',
    'globalEsim.countriesRegions': '{count} 国家/地区',
    'globalEsim.voice': '通话',
    'globalEsim.sms': '短信',
    'globalEsim.buyNow': '立即购买',
    'globalEsim.purchaseToast': '购买 {title}',
    
    // 设备兼容性
    'device.compatibility': '设备兼容性',
    'device.whichDevicesSupport': '哪些设备支持 eSIM?',
    'device.airaloConditions': 'JoyeSIM的条件：',
    'device.mustSupportEsim': '设备必须支持 eSIM。',
    'device.cannotBeLocked': '设备不能被运营商或网络锁定。',
    "device.cannotBeJailbroken": "建议使用原厂系统，避免越狱（iOS）或 root（Android）。",
    "device.compatibilityNotes": "此名单是截至核查日期可获得的官方资料参考，不是逐台实测保证，也不是完整目录。同名设备的地区、运营商及系统版本可能不同；未列出不代表不支持，请以具体设备和厂商确认结果为准。",
    "device.supportedDevicesAsOf": "兼容设备参考（核查于 {date}）：",
    "device.verifyOnDevice": "购买前，请确认系统有“添加 eSIM”入口；拨打 *#06# 或查看关于本机中的 EID 可作初步检查。EID 本身不保证已解锁或能安装任意旅行 eSIM。",
    "device.officialSources": "官方资料来源（可点击核对）",
    'device.readAndAccept': '阅读并接受',
    
    // 测试页面
    'test.title': '国际化测试',
    'test.subtitle': '测试多语言切换功能',
    'test.currentLanguage': '当前语言',
    'test.switchLanguage': '切换语言',
    'test.sampleTexts': '示例文本',
    'test.navigation': '导航',
    'test.home': '首页',
    'test.auth': '认证',
    'test.profile': '个人资料',
    'test.goBack': '返回',
    'test.refresh': '刷新',
    'test.languageChanged': '语言切换成功',
    'cardSwiper.japan': '日本',
    'cardSwiper.singapore': '新加坡',
    'cardSwiper.fifteenDays': '15天',
    'cardSwiper.sixtyDays': '60天',
    'accountInfo.promotionalEmail': '我愿意接收促销电子邮件。',
    'changeEmail.codeSentTo': '验证码已发送到',
    'changeEmail.enterCodeTip': '请输入6位验证码以验证。',
    'changeEmail.resend': '重新发送',
    'changeEmail.continue': '继续',
    'changeEmail.editEmail': '编辑邮箱',
    'changeEmail.inputNewEmailTip': '请输入您的新邮箱地址，我们将向您发送验证码以确认更改。',
    'changeEmail.newEmail': '新邮箱地址',
    'changeEmail.inputNewEmailPlaceholder': '请输入新邮箱地址',
    'changeEmail.confirmChange': '确认更改',
    'changeEmail.codeResent': '验证码已重新发送',
    'changeEmail.codeSentToNew': '验证码已发送到新邮箱',
    'changePassword.title': '更改密码',
    'changePassword.desc': '请输入您的当前密码,然后输入两次新密码以使其成为您的新密码。',
    'changePassword.currentPassword': '当前密码',
    'changePassword.currentPasswordPlaceholder': '请输入当前密码',
    'changePassword.newPassword': '新密码',
    'changePassword.newPasswordPlaceholder': '请输入新密码',
    'changePassword.confirmNewPassword': '再次输入新密码',
    'changePassword.confirmNewPasswordPlaceholder': '请再次输入新密码',
    'changePassword.change': '更改',
    'changePassword.pleaseCurrentPassword': '请输入当前密码',
    'changePassword.pleaseNewPassword': '请输入新密码',
    'changePassword.passwordAtLeast6': '新密码至少6位',
    'changePassword.passwordNotMatch': '两次输入的密码不一致',
    'changePassword.success': '密码更改成功',
    'ordersList.noOrders': '暂无订单',
    'ordersList.noOrdersDesc': '您还没有任何订单记录',
    'ordersList.goToShop': '去购买',
    'verification.codeSentTo': '验证码已发送到',
    'verification.enterCodeTip': '请输入4位验证码以验证。',
    'verification.resendCode': '重新发送验证码',
    'verification.continue': '继续',
    'verification.codeResent': '验证码已重新发送',
    'verification.verificationSuccess': '验证成功',
    
    // 关于我们
    'aboutUs.aboutUs': '关于我们',
    'aboutUs.companyName': '公司名称',
    'aboutUs.companyNameValue': 'Joyelle Asia Limited',
    'aboutUs.companyPhone': '公司电话',
    'aboutUs.companyPhoneValue': '+852-57796652',
    'aboutUs.companyEmail': '公司邮箱',
    'aboutUs.companyEmailValue': 'lulu.xin@joyelleasia.com',
    'aboutUs.technicalSupport': '技术支持',
    'aboutUs.contactPerson': '联系人',
    'aboutUs.contactPersonValue': 'Development',
    'aboutUs.phone': '电话',
    'aboutUs.phoneValue': '15872692595',
    'aboutUs.email': '邮箱',
    'aboutUs.emailValue': 'contact@joyelleasia.com',
    'aboutUs.companyAddress': '公司地址',
    'aboutUs.addressValue': 'Hong Kong\nKowloon City Rm D07 8/F KAI TAK\nFTY BLDG\n99 KING FUK ST',
    'aboutUs.copyright': '© 2025 Joyelle Asia Limited. 保留所有权利。',
    'aboutUs.slogan': 'JoyeSIM - 让全球连接更简单',

    //新增银行卡
    "card.editSavedCard": "编辑银行卡",
    "card.addNewCard": "添加新银行卡",
    "card.cardName": "银行卡名称",
    "card.cardNumber": "银行卡号",
    "card.cardholderName": "持卡人姓名",
    "card.expiryDate": "有效期",
    "card.securityDetails": "了解安全详情",
    "card.securityDescription": "Stripe 已通过 PCI 认证审核员审核，并获得 PCI 服务提供商级别 1 认证。这是支付行业中最严格的认证级别。",
    "card.poweredByStripe": "由 Stripe 提供支持",
    "card.saveChanges": "保存更改",
    "card.add": "添加",
    "card.processing": "处理中...",
    "card.cardNameRequired": "请输入银行卡名称",
    "card.cardNumberRequired": "请输入银行卡号",
    "card.cardNumberInvalid": "请输入有效的银行卡号",
    "card.cardholderNameRequired": "请输入持卡人姓名",
    "card.expiryDateRequired": "请输入有效期",
    "card.expiryDateInvalid": "请输入正确的有效期格式（MM/YY）",
    "card.cvvRequired": "请输入CVV",
    "card.cvvInvalid": "请输入有效的CVV",
    "card.validationError": "表单验证失败",
    "card.cardExpired": "银行卡已过期",
    "card.pleaseEnterValidExpiryDate": "请输入有效的有效期",
    "card.userNotFound": "用户信息获取失败，请重新登录",
    "card.addSuccess": "银行卡添加成功",
    "card.addFailed": "银行卡添加失败",
    "card.submitFailed": "提交失败",
    "common.confirm": "确定"
  },
  
  'zh-TW': {
    // 通用
    'common.loading': '載入中...',
    'common.confirm': '確認',
    'common.cancel': '取消',
    'common.save': '儲存',
    'common.edit': '編輯',
    'common.delete': '刪除',
    'common.close': '關閉',
    'common.back': '返回',
    'common.next': '下一步',
    'common.previous': '上一步',
    'common.search': '搜尋',
    'common.clear': '清空',
    'common.success': '成功',
    'common.failed': '失敗',
    'common.error': '錯誤',
    'common.warning': '警告',
    'common.info': '提示',
    'common.retry': '重試',
    'common.complete': '完成',
    'common.swipeToNavigate': '左右滑動切換步驟',
    'common.day': '天',
    'common.minute': '分鐘',
    'common.piece': '條',
    'common.userNotLogin': '用戶未登入',
    'common.networkError': '網路錯誤，請重試',
    'common.operationFailed': '操作失敗',
    'common.refreshSuccess': '刷新成功',
    'common.refreshFailed': '刷新失敗',
    'common.noData': '暫無數據',
    
    // 步骤指南数据
    'stepGuide.step1.title': '歡迎使用分步指南!',
    'stepGuide.step1.description': '借助動畫說明輕鬆安裝您的eSIM 並訪問蜂窩網絡。請確保認真完成所有步驟,以保證您的eSIM能夠成功生效。',
    'stepGuide.step2.title': '添加 eSIM 或設置蜂窩數據套餐',
    'stepGuide.step2.description': '在您的設備上，前往"設置 > 蜂窩網絡 > 添加 eSIM 或設置蜂窩號碼 > 使用二維碼"。*安裝eSIM前，請確保您的設備有穩定的網絡連接。',
    'stepGuide.step3.title': '掃描二維碼',
    'stepGuide.step3.description': '掃描二維碼或使用截圖（適用於iOS 17.3及以下版本）。輕點"打開照片"，從相機膠卷中選擇照片，輕點"下一步"，然後輕點"繼續"兩次，等待片刻。eSIM將連接到網絡，這可能需要幾分鐘時間，最後輕點"完成"。',
    'stepGuide.step4.title': '為新 eSIM 號碼選擇一個標籤',
    'stepGuide.step4.description': '選擇新的eSIM號碼，選擇建議的標籤之一（例如"旅行"）或創建自定義標籤（例如"JoyeSIM"），然後輕點"繼續"。',
    'stepGuide.step5.title': '選擇默認號碼',
    'stepGuide.step5.description': '選擇"主號"作為您的默認號碼，然後輕點"繼續"。選擇"主號"用於您的Apple ID，用於iMessage和FaceTime通話，然後輕點"繼續"。選擇新的eSIM號碼用於蜂窩網絡，然後輕點"繼續"。',
    'stepGuide.step6.title': '開啟您的eSIM',
    'stepGuide.step6.description': '前往"蜂窩網絡"，選擇設備上最近下載的eSIM。開啟"啟用此號碼"開關，然後選擇新的eSIM號碼用於蜂窩網絡。',
    'stepGuide.step7.title': '選擇支持的網絡',
    'stepGuide.step7.description': '輕點"網絡選擇"，禁用"自動"開關。如果您的eSIM連接到錯誤的網絡，則手動選擇"T-Mobile, Verizon"。',
    'stepGuide.step8.title': '開啟數據漫遊',
    'stepGuide.step8.description': '為新 eSIM 號碼開啟"數據漫遊"開關。*確保關閉主號的"數據漫遊"開關，以免運營商收費。',
    'stepGuide.step9.title': '恭喜!',
    'stepGuide.step9.description': '設置完畢!在您的eSIM 自動連接到支持的網絡後，您將能夠使用蜂窩網絡。希望您的eSIM使用愉快並與我們分享您的體驗。',
    
    // 导航
    'nav.shop': '商店',
    'nav.myEsim': '我的 eSIM',
    'nav.profile': '個人資料',
    
    // 首页
    'home.searchPlaceholder': '您需要在哪裡使用 eSIM？',
    'home.popular': '熱門',
    'home.local': '本地',
    'home.regional': '區域',
    'home.global': '全球',
    'home.localEsim': '本地 eSIM',
    'home.regionalEsim': '區域 eSIM',
    'home.globalEsim': '全球 eSIM',
    'home.hotCountries': '熱門國家/地區',
    'home.allCountries': '所有國家/地區',
    'home.showHotCountries': '顯示熱門國家/地區',
    'home.showAllCountries': '顯示200多個國家/地區',
    'home.coverageTitle': '支援的國家/地區',
    'home.countrySearchPlaceholder': '國家/地區名稱',
    'home.foundCountries': '找到 {count} 個國家/地區',
    'home.banner1.title': '更好的連接方式',
    'home.banner1.description': '購買 eSIM，享受全球經濟實惠、可靠的網絡覆蓋——從 200+ 個地點中選擇。',
    'home.banner2.title': '第一筆訂單，享折上折，最高可達7折',
    'home.banner2.description': '盡情觀看視頻、聽音樂、下載應用——獲得無限數據，享受不間斷的連接。',
    'home.packageList.popular.title': '熱門地點',
    'home.packageList.popular.description': '探索我們最受歡迎的 eSIM — 套餐從顯示的價格開始。',
    'home.packageList.local.title': '本地 eSIM',
    'home.packageList.local.description': '在您需要的地方獲得本地覆蓋 — 套餐從顯示的價格開始。',
    'home.packageList.regional.title': '區域 eSIM',
    'home.packageList.regional.description': '使用一個 eSIM 獲得區域覆蓋 — 套餐從顯示的價格開始。',
    'home.packageList.global.title': '全球 eSIM',
    'home.packageList.global.description': '使用一個 eSIM 獲得全球覆蓋 — 套餐從顯示的價格開始。',
    'packageDetail.title': '套餐詳情',
    'packageDetail.checkCompatibility': '檢查兼容性',
    'packageDetail.isDeviceCompatible': '此設備是否兼容？',
    'packageDetail.check': '檢查',
    'packageDetail.data': '數據',
    'packageDetail.standard': '標準',
    'packageDetail.unlimited': '無限',
    'packageDetail.choosePackage': '選擇您的套餐',
    'packageDetail.buyNow': '立即購買',
    'packageDetail.noPackages': '暫無套餐',
    'packageDetail.countriesAndNetworks': '{count} 國家/地區和網絡',
    'packageDetail.countriesAndNetworksTitle': '國家/地區和網絡',
    'packageDetail.firstOrderDiscount': '首筆訂單享{discount}',
    
    // 登录注册
    'auth.welcomeBack': '歡迎回來',
    'auth.loginAccount': '請登入您的帳戶',
    'auth.usernamePlaceholder': '請輸入用戶名',
    'login.usernamePlaceholder': '請輸入用戶名/郵箱',
    'auth.passwordPlaceholder': '請輸入密碼',
    'auth.login': '登入',
    'auth.loggingIn': '登入中...',
    'auth.forgotPassword': '忘記密碼？',
    'auth.registerNow': '立即註冊',
    'auth.orLoginWith': '或使用以下方式登入',
    'auth.smsLogin': '簡訊',
    'auth.wechatLogin': '微信',
    'auth.qqLogin': 'QQ',
    'auth.weiboLogin': '微博',
    'auth.appleLogin': 'Apple登入',
    'auth.loginSuccess': '登入成功',
    'auth.loginFailed': '登入失敗',
    'auth.loginError': '登入失敗，請重試',
    'auth.wechatLoginSuccess': '微信登入成功',
    'auth.wechatLoginFailed': '微信登入失敗',
    'auth.appleLoginSuccess': 'Apple登入成功',
    'auth.appleLoginFailed': 'Apple登入失敗',
    'auth.appleLoginCanceled': '用戶取消授權',
    'auth.appleLoginInvalidResponse': '返回值無效',
    'auth.appleLoginNotHandled': '請求未處理',
    'auth.appleLoginAuthFailed': '授權失敗',
    'auth.featureDeveloping': '{platform}登入功能開發中...',
    'auth.contactService': '請聯繫客服重置密碼',
    'auth.welcomeRegister': '歡迎註冊',
    'auth.fillRegisterInfo': '請填寫註冊資訊',
    'auth.confirmPasswordPlaceholder': '請再次輸入密碼',
    'auth.confirm': '確定',
    'auth.registering': '註冊中...',
    'auth.backToLogin': '返回登入',
    'auth.pleaseEnterUsername': '請輸入用戶名',
    'auth.pleaseEnterPassword': '請輸入密碼',
    'auth.passwordAtLeast6': '密碼至少6位',
    'auth.passwordNotMatch': '兩次輸入的密碼不一致',
    'auth.registerSuccess': '註冊成功，請登入',
    'auth.emailPlaceholder': '請輸入郵箱',
    'auth.verificationCodePlaceholder': '請輸入驗證碼',
    'auth.getVerificationCode': '獲取驗證碼',
    'auth.resendVerificationCode': '重新發送',
    'auth.pleaseEnterEmail': '請輸入郵箱',
    'auth.pleaseEnterVerificationCode': '請輸入驗證碼',
    'auth.pleaseEnterUsername': '請輸入用戶名',
    'auth.invalidEmailFormat': '請輸入正確的郵箱格式',
    'auth.verificationCodeSent': '驗證碼已發送',
    'auth.verificationCodeResent': '驗證碼已重新發送',
    'auth.countdownSeconds': '{seconds}秒後重新發送',
    'auth.forgotPasswordTitle': '忘記了密碼',
    'auth.forgotPasswordDesc': '您可以通過在下面輸入電子郵件來重置密碼。然後，我們將向您發送一封電子郵件，其中包含重置密碼的鏈接。',
    'auth.emailPlaceholder': '電子郵件',
    'auth.continue': '繼續',
    'auth.resetPasswordTitle': '重置密碼',
    'auth.enterNewPassword': '請輸入新密碼',
    'auth.confirmNewPassword': '請再次輸入新密碼',
    'auth.resetPasswordSuccess': '密碼重置成功',
    'auth.emailSentSuccess': '驗證碼已發送到您的郵箱',
    'auth.verificationCodeSent': '驗證碼已發送',
    'auth.pleaseEnterVerificationCode': '請輸入驗證碼',
    'auth.verificationCodeIncorrect': '驗證碼不正確',
    'auth.verificationCodeCorrect': '驗證碼正確',
    'auth.pleaseEnterEmail': '請輸入郵箱',
    'auth.invalidEmailFormat': '請輸入正確的郵箱格式',
    'auth.pleaseEnterPassword': '請輸入密碼',
    'auth.passwordAtLeast6': '密碼至少6位',
    'auth.passwordNotMatch': '兩次輸入的密碼不一致',
    'auth.sendVerificationCodeFailed': '發送驗證碼失敗',
    'auth.resetPasswordFailed': '重置密碼失敗',
    'auth.registerFailed': '註冊失敗',
    'auth.saveTokenFailed': '保存token失敗',
    'auth.getTokenFailed': '獲取token失敗',
    'auth.removeTokenFailed': '清除token失敗',
    'auth.saveUserInfoFailed': '保存用戶信息失敗',
    'auth.getUserInfoFailed': '獲取用戶信息失敗',
    'auth.removeUserInfoFailed': '清除用戶信息失敗',
    
    // 个人资料
    'profile.title': '個人資料',
    'profile.accountInfo': '帳戶資訊',
    'profile.savedCards': '已儲存的銀行卡',
    'profile.orders': '訂單',
    'profile.language': '語言',
    'profile.currency': '貨幣',
    'profile.helpCenter': '幫助中心',
    'profile.privacyPolicy': '隱私政策',
    'profile.logout': '退出',
    'profile.confirmLogout': '確認退出',
    'profile.logoutConfirm': '您確定要退出登入嗎？',
    'profile.deleteAccount': '註銷帳戶',
    'profile.deleteAccountConfirm': '您確定要註銷帳戶嗎？',
    'profile.deleteAccountWarning': '註銷後，您的帳戶資訊將被永久刪除，無法恢復。',
    'profile.sendVerificationCode': '重新發送驗證碼',
    'profile.verificationCodeSent': '驗證碼已發送到您的郵箱',
    'profile.enterVerificationCode': '請輸入驗證碼',
    'profile.verificationCodePlaceholder': '請輸入驗證碼',
    'profile.confirmDelete': '確認註銷',
    'profile.deleteAccountSuccess': '帳戶註銷成功',
    'profile.deleteAccountFailed': '帳戶註銷失敗',
    'profile.firstName': '用户名',
    'profile.firstNamePlaceholder': '請輸入用户名',
    'profile.lastName': '姓氏 (可選)',
    'profile.lastNamePlaceholder': '請輸入姓氏',
    'profile.email': '電子郵件',
    'profile.emailPlaceholder': '請輸入郵箱',
    'profile.currentPassword': '當前密碼',
    'profile.passwordPlaceholder': '請輸入密碼',
    'profile.saveChanges': '儲存更改',
    'profile.saveSuccess': '儲存成功',
    'profile.deleteConfirm': '確認刪除',
    'profile.deleteCardConfirm': '確定要刪除{bankName}的銀行卡嗎？',
    'profile.deleteSuccess': '刪除成功',
    'profile.viewReceipt': '查看收據功能開發中...',
    'profile.languageSuccess': '語言設定成功',
    'profile.currencySetting': '貨幣設定功能開發中...',
    'profile.helpCenterFeature': '幫助中心功能開發中...',
    'profile.orderDetail': '詳細資訊',
    'profile.validity': '有效期',
    'profile.data': '數據',
    'profile.loginPromptText': '登入 / 註冊',
    'profile.loginPromptInfo': '您可以設置語言、查看隱私政策等基礎功能',
    'profile.appleEmailEditBlocked': '使用 Apple 登入的用戶暫不支援修改電子郵件',
    'profile.applePasswordEditBlocked': '使用 Apple 登入的用戶暫不支援修改密碼',
    'profile.helpCenterViewAllCategories': '查看所有類別',
    'profile.helpCenterViewRelated': '查看相關文章',
    'profile.helpCenterSearchPlaceholder': '搜索問題或關鍵詞',
    'profile.helpCenterSearchResult': '搜索結果',
    'profile.emptyHelpCenter': '暫無幫助內容',
    
    // 语言选项
    'language.simplifiedChinese': '簡體中文',
    'language.traditionalChinese': '繁體中文',
    'language.english': 'English',
    'language.currency': '美元 (USD) $',
    
    // 订单相关
    'order.status.pending': '待支付',
'order.status.processing': '處理中',
'order.status.completed': '已完成',
'order.status.failed': '失敗',
'order.status.cancelled': '已取消',
'order.status.active': '活躍',
'order.status.expired': '已過期',
'order.package.free': '免費',
    'order.package.paid': '付費',
    'order.coverage.local': '本地',
    'order.coverage.regional': '區域',
    'order.coverage.global': '全球',
    'order.validity.day': '1天',
    'order.validity.days': '{days}天',
    'order.validity.week': '1週',
    'order.validity.weeks': '{weeks}週',
    'order.validity.month': '1月',
    'order.validity.months': '{months}月',
    'order.data.gb': '{gb} GB',
    'order.data.mb': '{mb} MB',
    'order.price.free': '£0.00',
    'order.price.paid': '£{price}',
    
    // 银行卡
    'card.bankName': '銀行名稱',
    'card.cardNumber': '卡號',
    'card.expiryDate': '有效期',
    'card.cardholderName': '持卡人姓名',
    'card.addCard': '新增銀行卡',
    'card.editCard': '編輯銀行卡',
    'card.deleteCard': '刪除銀行卡',
    'card.cardName': '卡片名稱',
    'card.editSavedCard': '編輯已儲存的銀行卡',
    'card.addNewCard': '新增銀行卡',
    'card.saveChanges': '儲存更改',
    'card.add': '新增',
    'card.processing': '處理中...',
    'card.securityDetails': '詳細了解安全性',
    'card.securityDescription': 'Stripe 已經過 PCI 認證審核員的審核,並通過了 PCI 服務提供商1級認證。這是支付行業中最嚴格的認證級別。',
    'card.learnMore': '了解詳情',
    'card.poweredByStripe': 'Powered by stripe',
    'card.pleaseCompleteInfo': '請填寫完整資訊',
    'card.pleaseEnterCorrectCardNumber': '請輸入正確的卡號',
    'card.pleaseEnterCorrectExpiryDate': '請輸入正確的到期日期（MM/YY）',
    'card.pleaseEnterCorrectCVV': '請輸入正確的CVV',
    'card.cardExpired': '銀行卡已過期',
    'card.submitFailed': '提交失敗，請重試',
    
    // 模态框
    'modal.title': '標題',
    'modal.content': '內容',
    'modal.ok': '確定',
    'modal.cancel': '取消',
    'modal.close': '關閉',
    
    // 错误信息
    'error.title': '錯誤',
    'error.network': '網路錯誤，請檢查網路連線',
    'error.server': '伺服器錯誤，請稍後重試',
    'error.unknown': '未知錯誤，請重試',
    'error.validation': '輸入驗證失敗',
    'error.invalidUsername': '用戶名格式不正確',
    'error.invalidPassword': '密碼格式不正確',
    'error.invalidEmail': '郵箱格式不正確',
    'error.loginExpired': '登入已過期，請重新登入',
    'error.insufficientPermissions': '權限不足',
    'error.resourceNotFound': '請求的資源不存在',
    'error.serverError': '伺服器內部錯誤',
    'error.requestFailed': '請求失敗',
    'error.requestTimeout': '請求超時，請檢查網路連線',
    'error.networkConnectionFailed': '網路連線失敗，請檢查網路設定',
    'error.networkError': '網路錯誤，請稍後重試',
    
    // 支付错误码
    'payment.error.userCancelled': '用戶取消支付',
    'payment.error.networkError': '網路錯誤，支付失敗',
    'payment.error.paymentFailed': '支付失敗，請重試',
    'payment.error.invalidCard': '銀行卡信息無效',
    'payment.error.insufficientFunds': '餘額不足',
    'payment.error.cardExpired': '銀行卡已過期',
    'payment.error.cardDeclined': '銀行卡被拒絕',
    'payment.error.timeout': '支付超時，請重試',
    'payment.error.unknown': '支付出現未知錯誤',
    'payment.error.systemError': '系統錯誤，請稍後重試',
    
    // 成功信息
    'success.operation': '操作成功',
    'success.save': '儲存成功',
    'success.delete': '刪除成功',
    'success.update': '更新成功',
    'success.create': '建立成功',
    
    // 我的eSIM
    'myesim.currentEsim': '當前 eSIM',
    'myesim.archivedEsim': '歸檔的 eSIM',
    'myesim.description': '查看和管理您已購買的任何 eSIM。',
    
    // 当前eSIM
    'currentEsim.noCurrentEsim': '暫無當前 eSIM',
    'currentEsim.noCurrentEsimDesc': '您還沒有任何當前使用的 eSIM',
    'currentEsim.archiveSuccess': '成功',
    'currentEsim.archiveSuccessMessage': '您的 eSIM 已成功歸檔。',
    'currentEsim.archiveFailed': '歸檔失敗，請重試',
    
    // 归档eSIM
    'archivedEsim.noArchivedEsim': '暫無歸檔的 eSIM',
    'archivedEsim.noArchivedEsimDesc': '您還沒有任何歸檔的 eSIM',
    'archivedEsim.archiveSuccess': 'eSIM 已成功歸檔',
    'archivedEsim.restoreSuccess': '成功',
    'archivedEsim.restoreSuccessMessage': '您的 eSIM 已成功恢復。',
    'archivedEsim.restoreFailed': '恢復失敗，請重試',
    
    // eSIM详情
    'esimDetail.howToHandleEsim': '要如何處理 eSIM?',
    'esimDetail.archive': '歸檔',
    'esimDetail.delete': '刪除',
    'esimDetail.restore': '恢復',
    'esimDetail.confirmArchive': '確定要歸檔 eSIM 嗎?',
    'esimDetail.confirmDelete': '從賬戶中刪除？',
    'esimDetail.deleteWarning1': '如果您刪除 eSIM，將無法充值、續費或跟蹤使用情況。',
    'esimDetail.deleteWarning2': '這不會從您的設備中刪除已安裝的 eSIM。',
    'esimDetail.deleteEsim': '刪除 eSIM',
    'esimDetail.deleteSuccess': '刪除成功',
    'esimDetail.deleteFailed': '刪除失敗，請重試',
    'esimDetail.confirmRestore': '確定要恢復此 eSIM 並將其移動到當前 eSIM 嗎?',
    
    // eSIM相關（补充缺失key并翻译为繁体）
    'esim.welcomePackage': 'eSIM 歡迎套餐',
    'esim.free': '免費',
    'esim.coverage': '覆蓋範圍',
    'esim.remainingData': '剩餘數據',
    'esim.recharge': '充值',
    'esim.details': '詳細資訊',
    'esim.wantToBuyNew': '您想要購買新的 eSIM 嗎?',
    'esim.visitStoreToChoose': '您可以訪問我們的商店並選擇 eSIM!',
    'esim.buyEsim': '購買 eSIM',
    'esim.freeWelcomePackage': '免費的 eSIM 歡迎套餐',
    'esim.usCoverageDescription': '此 eSIM 適用於前往美國的旅客。覆蓋美國的全部 50 個州以及波多黎各。',
    'esim.purchaseSuccess': '購買成功！',
    'esim.iccidNumber': 'ICCID 編號',
    'esim.showMore': '顯示更多',
    'esim.warningInstallOnce': '警告! 大多數 eSIM 只能安裝一次。如果您從設備中移除 eSIM, 將無法再次安裝。',
    'esim.warningActivateBy': '請注意, 您必須在 27 7月 2026 之前激活您購買的 eSIM。',
    'esim.installEsim': '安裝 eSIM',
    'esim.androidDevice': 'Android 設備',
    'esim.iosDevice': 'iOS 設備',
    'esim.usage': '使用情況',
    'esim.usedData': '已用數據',
    'esim.totalData': '總數據',
    'esim.lowDataNotification': '流量不足通知',
    'esim.notificationPermissionDisabled': '在設定中允許通知,以便在剩餘流量較少或您的套餐即將到期時收到通知。',
    'esim.myPlan': '我的套餐',
    'esim.notActivated': '未激活',
    'esim.activated': '已激活',
    'esim.status.notActive': '未激活',
    'esim.status.active': '已激活',
    'esim.status.finished': '已完成',
    'esim.status.unknown': '未知',
    'esim.status.expired': '已過期',
    'esim.expiration': '過期時間',
    'esim.validity': '有效期',
    'esim.remainingValidity': '剩餘天數',
    'esim.data': '數據',
    'esim.totalDataAmount': '數據總量',
    'esim.unlimited': '無限',
    'esim.packageHistory': '套餐歷史記錄',
    'esim.collapse': '套餐歷史記錄',
    'esim.buyTopupPlan': '購買充值套餐',
    'esim.purchase': '購買',
    'esim.backToMyEsim': '返回我的eSIM',
    
    // iOS安裝詳情
    'iosInstall.title': 'iOS 設備',
    'iosInstall.qrCode': '二維碼',
    'iosInstall.manual': '手動',
    'iosInstall.warning': '警告! 大多數 eSIM 只能安裝一次。如果您從設備中移除 eSIM, 將無法再次安裝。',
    'iosInstall.step1Title': '第 1/3 步 - 選擇 iOS 版本',
    'iosInstall.step2Title': '第 2/3 步 - 安裝 eSIM',
    'iosInstall.step3Title': '第 3/3 步 - 訪問數據',
    'iosInstall.selectIosVersion': '選擇 iOS 版本',
    'iosInstall.selectIosVersionDesc': '選擇您的 iOS 版本以查看所選 iOS 版本的可用 eSIM 安裝說明。',
    'iosInstall.other': '其他',
    'iosInstall.scanQrCode': '通過打印或在另一設備上顯示來掃描二維碼, 以安裝 eSIM。*安裝前, 請確保設備的互聯網連接穩定。',
    'iosInstall.shareQrCode': '分享二維碼',
    'iosInstall.showStepByStepGuide': '顯示分步指南',
    'iosInstall.manualInstallDesc': '複製此信息, 並手動輸入信息以安裝eSIM。*安裝前, 請確保設備的互聯網連接穩定。',
    'iosInstall.smdpAddress': 'SM-DP+ 地址',
    'iosInstall.activationCode': '激活碼',
    'iosInstall.copy': '複製',
    'iosInstall.network': '網絡',
    'iosInstall.apn': 'APN',
    'iosInstall.apnAutoSet': 'APN會自動設置',
    'iosInstall.dataRoaming': '數據漫遊',
    'iosInstall.on': '開',
    'iosInstall.off': '關',
    'iosInstall.moreMenuTitle': '關於 eSIM 安裝和數據訪問過程, 您想做什麼?',
    'iosInstall.importantTips': '訪問重要提示',
    
    // 重要提示
    'importantTips.title': '重要提示',
    'importantTips.step1Title': '保持對互聯網連接的訪問穩定',
    'importantTips.step1Description': '安裝eSIM前，請確保設備的互聯網連接穩定。這有助於避免安裝錯誤。',
    'importantTips.step2Title': '切勿中斷 eSIM 安裝過程',
    'importantTips.step2Description': '開始安裝 eSIM後，切勿中斷安裝。可能會發生安裝錯誤，eSIM 可能無法恢復。',
    'importantTips.step3Title': '請勿刪除您的 eSIM',
    'importantTips.step3Description': '大多數 eSIM 只能安裝一次。如果您從設備中刪除 eSIM，將無法再次安裝。如果您不再使用 eSIM，可將其從設備中刪除。',
    'importantTips.step4Title': '認真完成所有步驟',
    'importantTips.step4Description': '請確保認真完成所有步驟，以保證您的eSIM 能夠成功生效。',
    'importantTips.nextStep': '下一步',
    'importantTips.gotIt': '好的，知道了',
    'iosInstall.tutorial': '顯示入門教程',
    'iosInstall.screenshot': '保存屏幕截圖',
    'iosInstall.ios15AndEarlier': 'iOS 15 和早期版本',
    'iosInstall.ios16': 'iOS 16',
    'iosInstall.ios17AndLater': 'iOS 17 及更高版本',
    'iosInstall.screenshotSuccess': '截圖保存成功',
    'iosInstall.screenshotError': '截圖保存失敗',
    'iosInstall.manualScreenshot': '請手動截圖保存',
    'iosInstall.qrCodeError': '二維碼加載失敗',
    'iosInstall.screenshotLoading': '正在截圖...',
    'iosInstall.screenshotNotAvailable': '截圖功能暫不可用',
    'iosInstall.imageDownloaded': '圖片已下載',
    'iosInstall.screenshotFileName': 'eSIM安裝指南',
    'iosInstall.qrCodeLoadFailed': '二維碼圖片加載失敗',
    
    // 更多資訊
    'moreInfo.title': '更多資訊',
    'moreInfo.network': '網路',
    'moreInfo.planType': '套餐類型',
    'moreInfo.dataOnly': '僅數據',
    'moreInfo.dataSmsVoice': '數據/簡訊/通話',
    'moreInfo.smsOnly': '僅簡訊',
    'moreInfo.voiceOnly': '僅通話',
    'moreInfo.unknown': '未知',
    'moreInfo.validityPolicy': '有效性政策',
    'moreInfo.validityPolicyDescription': '當 eSIM 連接到其覆蓋範圍內的移動網路時,有效期開始計算。如果您在覆蓋範圍以外安裝 eSIM,則可以在到達後連接到網路。',
    'moreInfo.ipRouting': 'IP 路由',
    'moreInfo.no': '否',
    'moreInfo.eKYC': 'eKYC (身份驗證)',
    'moreInfo.notRequired': '非必需',
    'moreInfo.topupOptions': '充值選項',
    'moreInfo.available': '可用',
    'moreInfo.otherInfo': '其他資訊',
    'moreInfo.usCoverageDescription': '此 eSIM 適用於前往美國的旅客。覆蓋美國的全部 50 個州以及波多黎各。',
    
    // 訂單相關
    'order.completed': '訂單已完成',
    'order.thankYou': '感謝您的訂單。',
    'order.confirmationSent': '我們已將確認回執發送至{email}。',
    'order.orderId': '訂單 ID',
    'order.price': '價格',
    'order.paymentDetails': '付款明細',
    'order.total': '總價',
    'order.howToInstall': '如何安裝 eSIM',
    'order.installDescription': '您現在可以通過訪問 eSIM 詳細資訊來安裝 eSIM。',
    'order.goToEsimDetails': '轉到 eSIM 詳細資訊',
    'order.viewEsimDetails': '查看 eSIM 詳細資訊',
    'order.orderDate': '訂單日期',
    'order.status': '訂單狀態',
    'order.viewReceipt': '查看收據',
    'order.deleteConfirm': '確認刪除',
    'order.deleteOrderDetail': '刪除訂單詳細資訊',
    'order.deleteOrderDetailConfirm': '您確定要刪除此訂單詳細資訊嗎？',
    'order.goToPay': '去支付',
    'order.cancelOrder': '取消訂單',
    'order.discontinued': '已下架',
    'order.discontinuedCannotTopup': '該套餐已下架，無法充值',
    'order.discontinuedCannotTopupShort': '已下架',
    
    // 支付方式
    'payment.selectMethod': '選擇付款方式',
    'payment.paymentMethods': '付款方式',
    'payment.pleaseSelect': '請在下面選擇您的付款方式。',
    'payment.creditDebitCard': '信用卡/借記卡',
    'payment.cardTypes': 'Visa、Mastercard、AMEX、JCB、Discover',
    'payment.paypal': 'PayPal',
    'payment.applePay': 'ApplePay',
    'payment.select': '選擇',
    
    // 已儲存的銀行卡
    'savedCards.savedCards': '已儲存的銀行卡',
    'savedCards.selectCardDescription': '請在下面選擇您的信用卡。*您可以隨時從個人資料中刪除已儲存的信用卡。',
    'savedCards.expiryDate': '到期日期',
    'savedCards.securityDetails': '詳細了解安全性',
    'savedCards.securityDescription': 'Stripe 已經過 PCI 認證審核員的審核,並通過了 PCI 服務提供商1級認證。這是支付行業中最嚴格的認證級別。',
    'savedCards.learnMore': '了解詳情',
    'savedCards.poweredByStripe': 'Powered by stripe',
    'savedCards.addNewCard': '新增信用卡',
    'savedCards.noCardsMessage': '您還沒有任何已儲存的銀行卡。',
    'savedCards.noCardsSubMessage': '新增銀行卡時,您將在此處看到已儲存的銀行卡詳細資訊。',
    'savedCards.payWithCardInput': '支付時輸入卡號',
    'savedCards.payWithCardInputDesc': '該付款方式在付款時需要臨時輸入卡號，並不會儲存銀行卡資訊到當前APP',
    'savedCards.tempPayment': '直接支付',
    'savedCards.tempPaymentDesc': '在支付時輸入支付卡片資訊，卡片資訊並不儲存到APP',
    'savedCards.deleteConfirm': '確認刪除',
    'savedCards.deleteCardConfirm': '確定要刪除這張銀行卡嗎？',
    'savedCards.deleteSuccess': '刪除成功',
    'savedCards.deleteFailed': '刪除失敗',
    'savedCards.loading': '載入中...',
    'savedCards.loadFailed': '載入銀行卡失敗',
    'savedCards.userNotFound': '用戶資訊獲取失敗，請重新登錄',
    'savedCards.updateSuccess': '銀行卡更新成功',
    'savedCards.addSuccess': '銀行卡新增成功',
    'savedCards.ccbBank': '建設銀行',
    'savedCards.icbcBank': '工商銀行',
    'savedCards.abcBank': '農業銀行',
    'savedCards.select': '選擇',
    'savedCards.orAddCard': '或新增信用卡/借記卡',
    
    // 安全結賬
    'checkout.secureCheckout': '安全結賬',
    'checkout.stayConnected': 'Stay connected In Hong Kong',
    'checkout.travelersChoice': 'Traveler\'s Choice',
    'checkout.selectPaymentDescription': '您可以選擇或更改付款方式,以完成訂單。',
    'checkout.change': '更改',
    'checkout.deviceCompatibilityText': '在完成此訂單前,請確認您的設備支援 eSIM 並且網路已解鎖。',
    'checkout.learnMore': '了解詳情',
    'checkout.pendingAmount': '待支付金額',
    'checkout.completeOrder': '完成訂單',
    'checkout.creatingOrder': '創建訂單中...',
    'checkout.pleaseSelectPayment': '請選擇一種付款方式，以完成訂單。',
    'checkout.pleaseConfirmDevice': '請確認您的設備兼容以完成訂單。',
    'checkout.applePayNotSupported': '您的設備不支援 Apple Pay，請選擇其他付款方式。',
    'checkout.orderCreateFailed': '訂單創建失敗，請重試。',
    'checkout.orderCreateError': '創建訂單失敗，請重試',
    'checkout.paymentVerificationFailed': '支付驗證失敗，請重試',
    'checkout.paymentFailed': '支付失敗，請重試',
    'checkout.paymentProviderError': '獲取支付方式失敗',
    'checkout.productNotFound': '產品未找到',
    'checkout.stripeNotSupported': '不支援Stripe支付',
    'checkout.orderProcessFailed': '訂單處理失敗',
    
    // 立即購買
    'buyNow.packageDetails': '套餐詳情',
    'buyNow.existingTopupPlans': '現有充值套餐 ({count})',
    'buyNow.supportedCountries': '支援的國家/地區',
    'buyNow.countrySearchPlaceholder': '國家名稱',
    'buyNow.selectCountry': '選擇國家',
    'buyNow.moreInfo': '更多資訊',
    'buyNow.purchase': '購買',
    'buyNow.hongKong': '中國香港',
    'buyNow.thirtyDays': '30天',
    
    // 區域eSIM
    'regionalEsim.region': '地區',
    'regionPackage.packageCount': '套餐數量',
    'regionPackage.countriesRegions': '{count} 國家/地區',
    
    // 搜索面板
    'searchPanel.local': '本地',
    'searchPanel.regional': '區域',
    'searchPanel.global': '全球',
    'searchPanel.noResults': '無搜尋結果',
    
    // 全球eSIM
    'globalEsim.data': '數據',
    'globalEsim.dataCallSms': '數據/通話/簡訊',
    'globalEsim.mostPopular': '最熱門',
    'globalEsim.countriesRegions': '{count} 國家/地區',
    'globalEsim.voice': '通話',
    'globalEsim.sms': '簡訊',
    'globalEsim.buyNow': '立即購買',
    'globalEsim.purchaseToast': '購買 {title}',
    
    // 設備兼容性
    'device.compatibility': '設備兼容性',
    'device.whichDevicesSupport': '哪些設備支援 eSIM?',
    'device.airaloConditions': 'JoyeSIM的條件：',
    'device.mustSupportEsim': '設備必須支援 eSIM。',
    'device.cannotBeLocked': '設備不能被運營商或網路鎖定。',
    "device.cannotBeJailbroken": "建議使用原廠系統，避免越獄（iOS）或 root（Android）。",
    "device.compatibilityNotes": "此名單是截至核查日期可取得的官方資料參考，不是逐台實測保證，也不是完整目錄。同名裝置的地區、電信業者及系統版本可能不同；未列出不代表不支援，請以具體裝置和廠商確認結果為準。",
    "device.supportedDevicesAsOf": "相容裝置參考（核查於 {date}）：",
    "device.verifyOnDevice": "購買前，請確認系統有「新增 eSIM」入口；撥打 *#06# 或查看關於本機中的 EID 可作初步檢查。EID 本身不保證已解鎖或能安裝任意旅行 eSIM。",
    "device.officialSources": "官方資料來源（可點擊核對）",
    'device.readAndAccept': '閱讀並接受',
    
    // 測試頁面
    'test.title': '國際化測試',
    'test.subtitle': '測試多語言切換功能',
    'test.currentLanguage': '當前語言',
    'test.switchLanguage': '切換語言',
    'test.sampleTexts': '示例文本',
    'test.navigation': '導航',
    'test.home': '首頁',
    'test.auth': '認證',
    'test.profile': '個人資料',
    'test.goBack': '返回',
    'test.refresh': '刷新',
    'test.languageChanged': '語言切換成功',
    'cardSwiper.japan': '日本',
    'cardSwiper.singapore': '新加坡',
    'cardSwiper.fifteenDays': '15天',
    'cardSwiper.sixtyDays': '60天',
    'accountInfo.promotionalEmail': '我願意接收促銷電子郵件。',
    'changeEmail.codeSentTo': '驗證碼已發送到',
    'changeEmail.enterCodeTip': '請輸入6位驗證碼以驗證。',
    'changeEmail.resend': '重新發送',
    'changeEmail.continue': '繼續',
    'changeEmail.editEmail': '編輯郵箱',
    'changeEmail.inputNewEmailTip': '請輸入您的新郵箱地址，我們將向您發送驗證碼以確認更改。',
    'changeEmail.newEmail': '新郵箱地址',
    'changeEmail.inputNewEmailPlaceholder': '請輸入新郵箱地址',
    'changeEmail.confirmChange': '確認更改',
    'changeEmail.codeResent': '驗證碼已重新發送',
    'changeEmail.codeSentToNew': '驗證碼已發送到新郵箱',
    'changePassword.title': '更改密碼',
    'changePassword.desc': '請輸入您的當前密碼,然後輸入兩次新密碼以使其成為您的新密碼。',
    'changePassword.currentPassword': '當前密碼',
    'changePassword.currentPasswordPlaceholder': '請輸入當前密碼',
    'changePassword.newPassword': '新密碼',
    'changePassword.newPasswordPlaceholder': '請輸入新密碼',
    'changePassword.confirmNewPassword': '再次輸入新密碼',
    'changePassword.confirmNewPasswordPlaceholder': '請再次輸入新密碼',
    'changePassword.change': '更改',
    'changePassword.pleaseCurrentPassword': '請輸入當前密碼',
    'changePassword.pleaseNewPassword': '請輸入新密碼',
    'changePassword.passwordAtLeast6': '新密碼至少6位',
    'changePassword.passwordNotMatch': '兩次輸入的密碼不一致',
    'changePassword.success': '密碼更改成功',
    'ordersList.noOrders': '暫無訂單',
    'ordersList.noOrdersDesc': '您還沒有任何訂單記錄',
    'ordersList.goToShop': '去購買',
    'verification.codeSentTo': '驗證碼已發送到',
    'verification.enterCodeTip': '請輸入4位驗證碼以驗證。',
    'verification.resendCode': '重新發送驗證碼',
    'verification.continue': '繼續',
    'verification.codeResent': '驗證碼已重新發送',
    'verification.verificationSuccess': '驗證成功',
    
    // 關於我們
    'aboutUs.aboutUs': '關於我們',
    'aboutUs.companyName': '公司名稱',
    'aboutUs.companyNameValue': 'Joyelle Asia Limited',
    'aboutUs.companyPhone': '公司電話',
    'aboutUs.companyPhoneValue': '+852-57796652',
    'aboutUs.companyEmail': '公司郵箱',
    'aboutUs.companyEmailValue': 'lulu.xin@joyelleasia.com',
    'aboutUs.technicalSupport': '技術支持',
    'aboutUs.contactPerson': '聯繫人',
    'aboutUs.contactPersonValue': 'Development',
    'aboutUs.phone': '電話',
    'aboutUs.phoneValue': '15872692595',
    'aboutUs.email': '郵箱',
    'aboutUs.emailValue': 'contact@joyelleasia.com',
    'aboutUs.companyAddress': '公司地址',
    'aboutUs.addressValue': 'Hong Kong\nKowloon City Rm D07 8/F KAI TAK\nFTY BLDG\n99 KING FUK ST',
    'aboutUs.copyright': '© 2025 Joyelle Asia Limited. 保留所有權利。',
    'aboutUs.slogan': 'JoyeSIM - 讓全球連接更簡單',

    //新增银行卡
    "card.editSavedCard": "編輯銀行卡",
    "card.addNewCard": "添加新銀行卡",
    "card.cardName": "銀行卡名稱",
    "card.cardNumber": "銀行卡號",
    "card.cardholderName": "持卡人姓名",
    "card.expiryDate": "有效期",
    "card.securityDetails": "了解安全詳情",
    "card.securityDescription": "Stripe 已通過 PCI 認證審核員審核，並獲得 PCI 服務提供商級別 1 認證。這是支付行業中最嚴格的認證級別。",
    "card.poweredByStripe": "由 Stripe 提供支持",
    "card.saveChanges": "保存更改",
    "card.add": "添加",
    "card.processing": "處理中...",
    "card.cardNameRequired": "請輸入銀行卡名稱",
    "card.cardNumberRequired": "請輸入銀行卡號",
    "card.cardNumberInvalid": "請輸入有效的銀行卡號",
    "card.cardholderNameRequired": "請輸入持卡人姓名",
    "card.expiryDateRequired": "請輸入有效期",
    "card.expiryDateInvalid": "請輸入正確的有效期格式（MM/YY）",
    "card.cvvRequired": "請輸入CVV",
    "card.cvvInvalid": "請輸入有效的CVV",
    "card.validationError": "表單驗證失敗",
    "card.cardExpired": "銀行卡已過期",
    "card.pleaseEnterValidExpiryDate": "請輸入有效的有效期",
    "card.userNotFound": "用戶信息獲取失敗，請重新登錄",
    "card.addSuccess": "銀行卡添加成功",
    "card.addFailed": "銀行卡添加失敗",
    "card.submitFailed": "提交失敗",
    "common.confirm": "確定"
  },
  "en": {
    // Common
    "common.loading": "Loading...",
    "common.confirm": "Confirm",
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.edit": "Edit",
    "common.delete": "Delete",
    "common.close": "Close",
    "common.back": "Back",
    "common.next": "Next",
    "common.previous": "Previous",
    "common.search": "Search",
    "common.clear": "Clear",
    "common.success": "Success",
    "common.failed": "Failed",
    "common.error": "Error",
    "common.warning": "Warning",
    "common.info": "Info",
    "common.retry": "Retry",
    "common.complete": "Complete",
    "common.swipeToNavigate": "Swipe left/right to navigate",
    "common.day": "day",
    "common.minute": "minute",
    "common.piece": "piece",
    "common.userNotLogin": "User not logged in",
    "common.networkError": "Network error, please try again",
    "common.operationFailed": "Operation failed",
    "common.refreshSuccess": "Refresh successful",
    "common.refreshFailed": "Refresh failed",
    "common.noData": "No data",

    // Step Guide Data
    "stepGuide.step1.title": "Welcome to the step-by-step guide!",
    "stepGuide.step1.description": "With animated instructions, easily install your eSIM and access the cellular network. Please ensure all steps are carefully completed to ensure your eSIM can be successfully activated.",
    "stepGuide.step2.title": "Add eSIM or set up cellular data plan",
    "stepGuide.step2.description": "On your device, go to \"Settings > Cellular Network > Add eSIM or Set up Cellular Number > Use QR code\". *Before installing eSIM, please ensure your device has a stable internet connection.",
    "stepGuide.step3.title": "Scan QR Code",
    "stepGuide.step3.description": "Scan the QR code or use a screenshot (applicable up to iOS 17.3). Tap \"Open Photos,\" select the photo from the camera roll, tap \"Next,\" then tap \"Continue\" twice, and wait a moment. The eSIM will connect to the network, which might take a few minutes, and finally tap \"Done.\"",
    "stepGuide.step4.title": "Choose a label for the new eSIM number",
    "stepGuide.step4.description": "Select the new eSIM number and choose one of the suggested labels (e.g., \"Travel\") or create a custom label (e.g., \"JoyeSIM\"), then tap \"Continue\".",
    "stepGuide.step5.title": "Select Default Number",
    "stepGuide.step5.description": "Select \"Main Number\" for your default number and then tap \"Continue\". Select \"Main Number\" for your Apple ID used with iMessage and FaceTime calls, then tap \"Continue\". Select the new eSIM number for the cellular network and tap \"Continue\".",
    "stepGuide.step6.title": "Activate Your eSIM",
    "stepGuide.step6.description": "Go to \"Cellular Network\", then select the recently downloaded eSIM on the device. Turn on the \"Enable This Number\" switch, and then select the new eSIM number for the cellular network.",
    "stepGuide.step7.title": "Select Supported Network",
    "stepGuide.step7.description": "Tap \"Network Selection\", disable the \"Automatic\" switch. If your eSIM connects to the wrong network, manually select \"T-Mobile, Verizon\".",
    "stepGuide.step8.title": "Enable Data Roaming",
    "stepGuide.step8.description": "Enable the \"Data Roaming\" switch for the new eSIM number. *Make sure to turn off the \"Data Roaming\" switch for the main number to avoid carrier charges.",
    "stepGuide.step9.title": "Congratulations!",
    "stepGuide.step9.description": "Setup complete! After your eSIM automatically connects to a supported network, you will be able to use cellular data. We hope you enjoy using your eSIM and share your experience with us.",

    // Navigation
    "nav.shop": "Shop",
    "nav.myEsim": "My eSIM",
    "nav.profile": "Profile",

    // Home
    "home.searchPlaceholder": "Where do you need an eSIM?",
    "home.popular": "Popular",
    "home.local": "Local",
    "home.regional": "Regional",
    "home.global": "Global",
    "home.localEsim": "Local eSIM",
    "home.regionalEsim": "Region eSIM",
    "home.globalEsim": "Global eSIM",
    "home.hotCountries": "Popular Countries/Regions",
    "home.allCountries": "All Countries/Regions",
    "home.showHotCountries": "Show Popular Countries/Regions",
    "home.showAllCountries": "Show 200+ Countries/Regions",
    "home.coverageTitle": "Supported Countries/Regions",
    "home.countrySearchPlaceholder": "Country/Region Name",
    "home.foundCountries": "Found {count} countries/regions",
    "home.banner1.title": "A better way to stay connected",
    "home.banner1.description": "Buy eSIMs for affordable, reliable coverage around the world — choose from 200+ locations.",
    "home.banner2.title": "First order, enjoy additional discount, up to 30% off",
    "home.banner2.description": "Go ahead and watch that video, listen to that song, download that app — get unlimited data for uninterrupted connection.",
    "home.packageList.popular.title": "Popular locations",
    "home.packageList.popular.description": "Explore our most popular eSIMs — packages start from the shown price.",
    "home.packageList.local.title": "Local eSIMs",
    "home.packageList.local.description": "Get local coverage where you need it — packages start from the shown price.",
    "home.packageList.regional.title": "Regional eSIMs",
    "home.packageList.regional.description": "Get regional coverage with one eSIM — packages start from the shown price.",
    "home.packageList.global.title": "Global eSIMs",
    "home.packageList.global.description": "Get global coverage with one eSIM — packages start from the shown price.",
    "packageDetail.title": "Package Details",
    "packageDetail.checkCompatibility": "Check compatibility",
    "packageDetail.isDeviceCompatible": "Is this device compatible?",
    "packageDetail.check": "Check",
    "packageDetail.data": "Data",
    "packageDetail.standard": "Standard",
    "packageDetail.unlimited": "Unlimited",
    "packageDetail.choosePackage": "Choose your package",
    "packageDetail.buyNow": "Buy now",
    "packageDetail.noPackages": "No packages available",
    "packageDetail.countriesAndNetworks": "{count} Countries and Networks",
    "packageDetail.countriesAndNetworksTitle": "Countries and Networks",
    "packageDetail.firstOrderDiscount": "First order, enjoy {discount}",

    // Auth
    "auth.welcomeBack": "Welcome Back",
    "auth.loginAccount": "Please log in to your account",
    "auth.usernamePlaceholder": "Enter username",
    "login.usernamePlaceholder": "Enter username/email",
    "auth.passwordPlaceholder": "Enter password",
    "auth.login": "Login",
    "auth.loggingIn": "Logging in...",
    "auth.forgotPassword": "Forgot Password?",
    "auth.registerNow": "Register Now",
    "auth.orLoginWith": "Or login with",
    "auth.smsLogin": "SMS",
    "auth.wechatLogin": "WeChat",
    "auth.qqLogin": "QQ",
    "auth.weiboLogin": "Weibo",
    "auth.appleLogin": "Apple Login",
    "auth.loginSuccess": "Login successful",
    "auth.loginFailed": "Login failed",
    "auth.loginError": "Login failed, please try again",
    "auth.wechatLoginSuccess": "WeChat login successful",
    "auth.wechatLoginFailed": "WeChat login failed",
    "auth.appleLoginSuccess": "Apple login successful",
    "auth.appleLoginFailed": "Apple login failed",
    "auth.appleLoginCanceled": "User canceled authorization",
    "auth.appleLoginInvalidResponse": "Invalid response",
    "auth.appleLoginNotHandled": "Request not handled",
    "auth.appleLoginAuthFailed": "Authorization failed",
    "auth.featureDeveloping": "{platform} login feature is under development...",
    "auth.contactService": "Please contact customer service to reset password",
    "auth.welcomeRegister": "Welcome to Register",
    "auth.fillRegisterInfo": "Please fill in registration information",
    "auth.confirmPasswordPlaceholder": "Please enter password again",
    "auth.confirm": "Confirm",
    "auth.registering": "Registering...",
    "auth.backToLogin": "Back to Login",
    "auth.pleaseEnterUsername": "Please enter username",
    "auth.pleaseEnterPassword": "Please enter password",
    "auth.passwordAtLeast6": "Password must be at least 6 characters",
    "auth.passwordNotMatch": "Passwords do not match",
    "auth.registerSuccess": "Registration successful, please login",
    "auth.emailPlaceholder": "Enter email",
    "auth.verificationCodePlaceholder": "Enter verification code",
    "auth.getVerificationCode": "Verification code",
    "auth.resendVerificationCode": "Resend",
    "auth.pleaseEnterEmail": "Please enter email",
    "auth.pleaseEnterVerificationCode": "Please enter verification code",
    "auth.pleaseEnterUsername": "Please enter username",
    "auth.invalidEmailFormat": "Please enter correct email format",
    "auth.verificationCodeSent": "Verification code sent",
    "auth.verificationCodeResent": "Verification code resent",
    "auth.countdownSeconds": "Resend in {seconds} seconds",
    "auth.forgotPasswordTitle": "Forgot Password",
    "auth.forgotPasswordDesc": "You can reset your password by entering your email below. Then, we will send you an email containing a link to reset your password.",
    "auth.emailPlaceholder": "Email",
    "auth.continue": "Continue",
    "auth.resetPasswordTitle": "Reset Password",
    "auth.enterNewPassword": "Enter new password",
    "auth.confirmNewPassword": "Confirm new password",
    "auth.resetPasswordSuccess": "Password reset successful",
    "auth.emailSentSuccess": "Verification code sent to your email",
    "auth.verificationCodeSent": "Verification code sent",
    "auth.pleaseEnterVerificationCode": "Please enter verification code",
    "auth.verificationCodeIncorrect": "Verification code incorrect",
    "auth.verificationCodeCorrect": "Verification code correct",
    "auth.pleaseEnterEmail": "Please enter email",
    "auth.invalidEmailFormat": "Please enter correct email format",
    "auth.pleaseEnterPassword": "Please enter password",
    "auth.passwordAtLeast6": "Password must be at least 6 characters",
    "auth.passwordNotMatch": "Passwords do not match",
    "auth.sendVerificationCodeFailed": "Failed to send verification code",
    "auth.resetPasswordFailed": "Failed to reset password",
    "auth.registerFailed": "Registration failed",
    "auth.saveTokenFailed": "Failed to save token",
    "auth.getTokenFailed": "Failed to get token",
    "auth.removeTokenFailed": "Failed to remove token",
    "auth.saveUserInfoFailed": "Failed to save user info",
    "auth.getUserInfoFailed": "Failed to get user info",
    "auth.removeUserInfoFailed": "Failed to remove user info",

    // Profile
    "profile.title": "Profile",
    "profile.accountInfo": "Account Information",
    "profile.savedCards": "Saved Cards",
    "profile.orders": "Orders",
    "profile.language": "Language",
    "profile.currency": "Currency",
    "profile.helpCenter": "Help Center",
    "profile.privacyPolicy": "Privacy Policy",
    "profile.logout": "Logout",
    "profile.confirmLogout": "Confirm Logout",
    "profile.logoutConfirm": "Are you sure you want to logout?",
    "profile.deleteAccount": "Delete Account",
    "profile.deleteAccountConfirm": "Are you sure you want to delete your account?",
    "profile.deleteAccountWarning": "After deletion, your account information will be permanently deleted and cannot be recovered.",
    "profile.sendVerificationCode": "Resend Verification Code",
    "profile.verificationCodeSent": "Verification code sent to your email",
    "profile.enterVerificationCode": "Enter verification code",
    "profile.verificationCodePlaceholder": "Enter verification code",
    "profile.confirmDelete": "Confirm",
    "profile.deleteAccountSuccess": "Account deleted successfully",
    "profile.deleteAccountFailed": "Account deletion failed",
    "profile.firstName": "Username",
    "profile.firstNamePlaceholder": "Enter username",
    "profile.lastName": "Last Name (Optional)",
    "profile.lastNamePlaceholder": "Enter last name",
    "profile.email": "Email",
    "profile.emailPlaceholder": "Enter email",
    "profile.currentPassword": "Current Password",
    "profile.passwordPlaceholder": "Enter password",
    "profile.saveChanges": "Save Changes",
    "profile.saveSuccess": "Save successful",
    "profile.deleteConfirm": "Confirm Delete",
    "profile.deleteCardConfirm": "Are you sure you want to delete the {bankName} card?",
    "profile.deleteSuccess": "Delete successful",
    "profile.viewReceipt": "View receipt feature is under development...",
    "profile.languageSuccess": "Language setting successful",
    "profile.currencySetting": "Currency setting feature is under development...",
    "profile.helpCenterFeature": "Help center feature is under development...",
    "profile.orderDetail": "Details",
    "profile.validity": "Validity",
    "profile.data": "Data",
    "profile.loginPromptText": "Login / Register",
    "profile.loginPromptInfo": "You can set language, view privacy policy, etc. basic functions",
    "profile.appleEmailEditBlocked": "Email editing is not supported for Apple sign-in users",
    "profile.applePasswordEditBlocked": "Password changes are not supported for Apple sign-in users",
    "profile.helpCenterViewAllCategories": "View all categories",
    "profile.helpCenterViewRelated": "View related articles",
    "profile.helpCenterSearchPlaceholder": "Search questions or keywords",
    "profile.helpCenterSearchResult": "Search results",
    "profile.emptyHelpCenter": "No help content available",

    // Language options
    "language.simplifiedChinese": "Simplified Chinese",
    "language.traditionalChinese": "Traditional Chinese",
    "language.english": "English",
    "language.currency": "USD (USD) $",

    // Orders
    "order.status.pending": "Pending Payment",
"order.status.processing": "Processing",
"order.status.completed": "Completed",
"order.status.failed": "Failed",
"order.status.cancelled": "Cancelled",
"order.status.active": "Active",
"order.status.expired": "Expired",
    "order.package.free": "Free",
    "order.package.paid": "Paid",
    "order.coverage.local": "Local",
    "order.coverage.regional": "Regional",
    "order.coverage.global": "Global",
    "order.validity.day": "1 day",
    "order.validity.days": "{days} days",
    "order.validity.week": "1 week",
    "order.validity.weeks": "{weeks} weeks",
    "order.validity.month": "1 month",
    "order.validity.months": "{months} months",
    "order.data.gb": "{gb} GB",
    "order.data.mb": "{mb} MB",
    "order.price.free": "£0.00",
    "order.price.paid": "£{price}",

    // Cards
    "card.bankName": "Bank Name",
    "card.cardNumber": "Card Number",
    "card.expiryDate": "Expiry Date",
    "card.cardholderName": "Cardholder Name",
    "card.addCard": "Add Card",
    "card.editCard": "Edit Card",
    "card.deleteCard": "Delete Card",
    "card.cardName": "Card Name",
    "card.editSavedCard": "Edit Saved Card",
    "card.addNewCard": "Add New Card",
    "card.saveChanges": "Save Changes",
    "card.add": "Add",
    "card.processing": "Processing...",
    "card.securityDetails": "Learn More About Security",
    "card.securityDescription": "Stripe has been audited by a PCI-certified auditor and is certified to PCI Service Provider Level 1. This is the most stringent level of certification available in the payments industry.",
    "card.learnMore": "Learn More",
    "card.poweredByStripe": "Powered by Stripe",
    "card.pleaseCompleteInfo": "Please complete all information",
    "card.pleaseEnterCorrectCardNumber": "Please enter correct card number",
    "card.pleaseEnterCorrectExpiryDate": "Please enter correct expiry date (MM/YY)",
    "card.pleaseEnterCorrectCVV": "Please enter correct CVV",
    "card.cardExpired": "Card has expired",
    "card.submitFailed": "Submit failed, please try again",

    // Modal
    "modal.title": "Title",
    "modal.content": "Content",
    "modal.ok": "OK",
    "modal.cancel": "Cancel",
    "modal.close": "Close",

    // Error messages
    "error.title": "Error",
    "error.network": "Network error, please check your connection",
    "error.server": "Server error, please try again later",
    "error.unknown": "Unknown error, please try again",
    "error.validation": "Input validation failed",
    "error.invalidUsername": "Invalid username format",
    "error.invalidPassword": "Invalid password format",
    "error.invalidEmail": "Invalid email format",
    "error.loginExpired": "Login expired, please login again",
    "error.insufficientPermissions": "Insufficient permissions",
    "error.resourceNotFound": "Requested resource not found",
    "error.serverError": "Internal server error",
    "error.requestFailed": "Request failed",
    "error.requestTimeout": "Request timeout, please check your network connection",
    "error.networkConnectionFailed": "Network connection failed, please check your network settings",
    "error.networkError": "Network error, please try again later",
    
    // Payment error codes
    "payment.error.userCancelled": "Payment cancelled by user",
    "payment.error.networkError": "Network error, payment failed",
    "payment.error.paymentFailed": "Payment failed, please try again",
    "payment.error.invalidCard": "Invalid card information",
    "payment.error.insufficientFunds": "Insufficient funds",
    "payment.error.cardExpired": "Card expired",
    "payment.error.cardDeclined": "Card declined",
    "payment.error.timeout": "Payment timeout, please try again",
    "payment.error.unknown": "Unknown payment error occurred",
    "payment.error.systemError": "System error, please try again later",

    // Success messages
    "success.operation": "Operation successful",
    "success.save": "Save successful",
    "success.delete": "Delete successful",
    "success.update": "Update successful",
    "success.create": "Create successful",

    // My eSIM
    "myesim.currentEsim": "Current eSIM",
    "myesim.archivedEsim": "Archived eSIM",
    "myesim.description": "View and manage any eSIMs you've purchased.",

    // 当前eSIM
    "currentEsim.noCurrentEsim": "No Current eSIM",
    "currentEsim.noCurrentEsimDesc": "You have no current eSIM in use",
    "currentEsim.archiveSuccess": "Success",
    "currentEsim.archiveSuccessMessage": "Your eSIM has been successfully archived.",
    "currentEsim.archiveFailed": "Archive failed, please try again",

    // 归档eSIM
    "archivedEsim.noArchivedEsim": "No Archived eSIM",
    "archivedEsim.noArchivedEsimDesc": "You have no archived eSIM yet",
    "archivedEsim.archiveSuccess": "eSIM has been successfully archived",
    "archivedEsim.restoreSuccess": "Success",
    "archivedEsim.restoreSuccessMessage": "Your eSIM has been successfully restored.",
    "archivedEsim.restoreFailed": "Restore failed, please try again",

    // eSIM详情
    "esimDetail.howToHandleEsim": "How to handle eSIM?",
    "esimDetail.archive": "Archive",
    "esimDetail.delete": "Delete",
    "esimDetail.restore": "Restore",
    "esimDetail.confirmArchive": "Are you sure you want to archive this eSIM?",
    "esimDetail.confirmRestore": "Are you sure you want to restore this eSIM and move it to your current eSIM?",
    "esimDetail.confirmDelete": "Delete from account?",
    "esimDetail.deleteWarning1": "If you delete the eSIM, you won't be able to top up, renew, or track usage.",
    "esimDetail.deleteWarning2": "This doesn't delete an installed eSIM from your device.",
    "esimDetail.deleteEsim": "Delete eSIM",
    "esimDetail.deleteSuccess": "Delete successful",
    "esimDetail.deleteFailed": "Delete failed, please try again",

    // eSIM related
    "esim.welcomePackage": "eSIM Welcome Package",
    "esim.free": "Free",
    "esim.coverage": "Coverage",
    "esim.remainingData": "Remaining Data",
    "esim.recharge": "Recharge",
    "esim.details": "Details",
    "esim.wantToBuyNew": "Do you want to buy a new eSIM?",
    "esim.visitStoreToChoose": "You can visit our store and choose an eSIM!",
    "esim.buyEsim": "Buy eSIM",
    "esim.freeWelcomePackage": "Free eSIM Welcome Package",
    "esim.usCoverageDescription": "This eSIM is suitable for travelers to the United States. Covers all 50 states of the United States and Puerto Rico.",
    "esim.purchaseSuccess": "Purchase successful!",
    "esim.iccidNumber": "ICCID Number",
    "esim.showMore": "Show More",
    "esim.warningInstallOnce": "Warning! Most eSIMs can only be installed once. If you remove the eSIM from your device, it cannot be installed again.",
    "esim.warningActivateBy": "Please note that you must activate your purchased eSIM by July 27, 2026.",
    "esim.installEsim": "Install eSIM",
    "esim.androidDevice": "Android Device",
    "esim.iosDevice": "iOS Device",
    "esim.usage": "Usage",
    "esim.usedData": "Used Data",
    "esim.totalData": "Total Data",
    "esim.lowDataNotification": "Low Data Notification",
    "esim.notificationPermissionDisabled": "Allow notifications in settings to receive alerts when you have low remaining data or your plan is about to expire.",
    "esim.myPlan": "My Plan",
    "esim.status.notActive": "Not Activated",
    "esim.status.active": "Active",
    "esim.status.finished": "Finished",
    "esim.status.unknown": "Unknown",
    "esim.status.expired": "Expired",
    "esim.expiration": "Expiration",
    "esim.notActivated": "Not Activated",
    "esim.activated": "Activated",
    "esim.validity": "Validity",
    "esim.remainingValidity": "Remaining Validity",
    "esim.data": "Data",
    "esim.totalDataAmount": "Total Data",
    "esim.unlimited": "Unlimited",
    "esim.packageHistory": "Package History",
    "esim.collapse": "Package History",
    "esim.buyTopupPlan": "Buy Top-up Plan",
    "esim.purchase": "Purchase",
    "esim.backToMyEsim": "Back to My eSIM",

    // iOS Installation Details
    "iosInstall.title": "iOS Device",
    "iosInstall.qrCode": "QR Code",
    "iosInstall.manual": "Manual",
    "iosInstall.warning": "Warning! Most eSIMs can only be installed once. If you remove the eSIM from your device, it cannot be installed again.",
    "iosInstall.step1Title": "Step 1/3 - Select iOS Version",
    "iosInstall.step2Title": "Step 2/3 - Install eSIM",
    "iosInstall.step3Title": "Step 3/3 - Access Data",
    "iosInstall.selectIosVersion": "Select iOS Version",
    "iosInstall.selectIosVersionDesc": "Select your iOS version to view the available eSIM installation instructions for the selected iOS version.",
    "iosInstall.other": "Other",
    "iosInstall.scanQrCode": "Scan the QR code by printing it or displaying it on another device to install the eSIM. *Before installation, please ensure your device has a stable internet connection.",
    "iosInstall.shareQrCode": "Share QR Code",
    "iosInstall.showStepByStepGuide": "Show Step-by-Step Guide",
    "iosInstall.manualInstallDesc": "Copy this information and manually enter it to install the eSIM. *Before installation, please ensure your device has a stable internet connection.",
    "iosInstall.smdpAddress": "SM-DP+ Address",
    "iosInstall.activationCode": "Activation Code",
    "iosInstall.copy": "Copy",
    "iosInstall.network": "Network",
    "iosInstall.apn": "APN",
    "iosInstall.apnAutoSet": "APN will be set automatically",
    "iosInstall.dataRoaming": "Data Roaming",
    "iosInstall.on": "On",
    "iosInstall.off": "Off",
    "iosInstall.moreMenuTitle": "About eSIM Installation and Data Access, What Do You Want to Do?",
    "iosInstall.importantTips": "Important Tips for Access",
    
    // Important Tips
    "importantTips.title": "Important Tips",
    "importantTips.step1Title": "Maintain stable internet connection access",
    "importantTips.step1Description": "Before installing eSIM, please ensure your device's internet connection is stable. This helps avoid installation errors.",
    "importantTips.step2Title": "Do not interrupt eSIM installation process",
    "importantTips.step2Description": "After starting eSIM installation, do not interrupt it. Installation errors may occur, and the eSIM may not be recoverable.",
    "importantTips.step3Title": "Do not delete your eSIM",
    "importantTips.step3Description": "Most eSIMs can only be installed once. If you delete an eSIM from your device, it cannot be reinstalled. If you no longer use an eSIM, you can delete it from your device.",
    "importantTips.step4Title": "Carefully complete all steps",
    "importantTips.step4Description": "Please ensure all steps are carefully completed to ensure your eSIM can be successfully activated.",
    "importantTips.nextStep": "Next Step",
    "importantTips.gotIt": "Okay, Got it",
    "iosInstall.tutorial": "Show Tutorial",
    "iosInstall.screenshot": "Save Screenshot",
    "iosInstall.ios15AndEarlier": "iOS 15 and earlier versions",
    "iosInstall.ios16": "iOS 16",
    "iosInstall.ios17AndLater": "iOS 17 and later versions",
    "iosInstall.screenshotSuccess": "Screenshot saved successfully",
    "iosInstall.screenshotError": "Screenshot save failed",
    "iosInstall.manualScreenshot": "Please manually screenshot and save",
    "iosInstall.qrCodeError": "QR Code load failed",
    "iosInstall.screenshotLoading": "Taking screenshot...",
    "iosInstall.screenshotNotAvailable": "Screenshot not available",
    "iosInstall.imageDownloaded": "Image downloaded",
    "iosInstall.screenshotFileName": "eSIM Installation Guide",
    "iosInstall.qrCodeLoadFailed": "QR code image load failed",

    // More Info
    "moreInfo.title": "More Info",
    "moreInfo.network": "Network",
    "moreInfo.planType": "Plan Type",
    "moreInfo.dataOnly": "Data Only",
    "moreInfo.dataSmsVoice": "Data/SMS/Voice",
    "moreInfo.smsOnly": "SMS Only",
    "moreInfo.voiceOnly": "Voice Only",
    "moreInfo.unknown": "Unknown",
    "moreInfo.validityPolicy": "Validity Policy",
    "moreInfo.validityPolicyDescription": "When an eSIM is connected to a mobile network within its coverage area, its validity begins to calculate. If you install an eSIM outside its coverage area, you can connect to the network after arriving.",
    "moreInfo.ipRouting": "IP Routing",
    "moreInfo.no": "No",
    "moreInfo.eKYC": "eKYC (Authentication)",
    "moreInfo.notRequired": "Not Required",
    "moreInfo.topupOptions": "Top-up Options",
    "moreInfo.available": "Available",
    "moreInfo.otherInfo": "Other Info",
    "moreInfo.usCoverageDescription": "This eSIM is suitable for travelers to the United States. Covers all 50 states of the United States and Puerto Rico.",

    // Order related
    "order.completed": "Order Completed",
    "order.thankYou": "Thank you for your order.",
    "order.confirmationSent": "We have sent the confirmation receipt to {email}.",
    "order.orderId": "Order ID",
    "order.price": "Price",
    "order.paymentDetails": "Payment Details",
    "order.total": "Total",
    "order.howToInstall": "How to Install eSIM",
    "order.installDescription": "You can now install the eSIM by accessing the eSIM details.",
    "order.goToEsimDetails": "Go to eSIM Details",
    "order.viewEsimDetails": "View eSIM Details",
    "order.orderDate": "Order Date",
    "order.status": "Order Status",
    "order.viewReceipt": "View Receipt",
    "order.deleteConfirm": "Confirm Delete",
    "order.deleteOrderDetail": "Delete Order Detail",
    "order.deleteOrderDetailConfirm": "Are you sure you want to delete this order detail?",
    "order.goToPay": "Go to Pay",
    "order.cancelOrder": "Cancel Order",
    "order.discontinued": "Discontinued",
    "order.discontinuedCannotTopup": "This package has been discontinued and cannot be topped up",
    "order.discontinuedCannotTopupShort": "Discontinued",

    // Payment methods
    "payment.selectMethod": "Select Payment Method",
    "payment.paymentMethods": "Payment Methods",
    "payment.pleaseSelect": "Please select your payment method below.",
    "payment.creditDebitCard": "Credit/Debit Card",
    "payment.cardTypes": "Visa、Mastercard、AMEX、JCB、Discover",
    "payment.paypal": "PayPal",
    "payment.applePay": "ApplePay",
    "payment.select": "Select",

    // Saved Cards
    "savedCards.savedCards": "Saved Cards",
    "savedCards.selectCardDescription": "Please select your credit card below. *You can delete saved cards from your profile at any time.",
    "savedCards.expiryDate": "Expiry Date",
    "savedCards.securityDetails": "Learn More About Security",
    "savedCards.securityDescription": "Stripe has been audited by a PCI-certified auditor and is certified to PCI Service Provider Level 1. This is the most stringent level of certification available in the payments industry.",
    "savedCards.learnMore": "Learn More",
    "savedCards.poweredByStripe": "Powered by stripe",
    "savedCards.addNewCard": "Add New Card",
    "savedCards.noCardsMessage": "You have no saved cards yet.",
    "savedCards.noCardsSubMessage": "When you add a new card, you will see the details of your saved cards here.",
    "savedCards.payWithCardInput": "Pay with card input",
    "savedCards.payWithCardInputDesc": "This payment method requires temporary card input during payment and will not save card information to the current APP",
    "savedCards.tempPayment": "Direct Payment",
    "savedCards.tempPaymentDesc": "Enter payment card information during payment, card information is not saved to the APP",
    "savedCards.deleteConfirm": "Confirm Delete",
    "savedCards.deleteCardConfirm": "Are you sure you want to delete this card?",
    "savedCards.deleteSuccess": "Delete successful",
    "savedCards.deleteFailed": "Delete failed",
    "savedCards.loading": "Loading...",
    "savedCards.loadFailed": "Failed to load bank cards",
    "savedCards.userNotFound": "User information not found, please login again",
    "savedCards.updateSuccess": "Card updated successfully",
    "savedCards.addSuccess": "Card added successfully",
    "savedCards.ccbBank": "CCB Bank",
    "savedCards.icbcBank": "ICBC Bank",
    "savedCards.abcBank": "ABC Bank",
    "savedCards.select": "Select",
    "savedCards.orAddCard": "Or add a credit/debit card",

    // Secure checkout
    "checkout.secureCheckout": "Secure Checkout",
    "checkout.stayConnected": "Stay connected In Hong Kong",
    "checkout.travelersChoice": "Traveler's Choice",
    "checkout.selectPaymentDescription": "You can select or change your payment method to complete the order.",
    "checkout.change": "Change",
    "checkout.deviceCompatibilityText": "Before completing this order, please confirm that your device supports eSIM and the network is unlocked.",
    "checkout.learnMore": "Learn More",
    "checkout.pendingAmount": "Amount",
    "checkout.completeOrder": "Complete Order",
    "checkout.creatingOrder": "Creating Order...",
    "checkout.pleaseSelectPayment": "Please select a payment method to complete the order.",
    "checkout.pleaseConfirmDevice": "Please confirm your device compatibility to complete the order.",
    "checkout.applePayNotSupported": "Your device does not support Apple Pay. Please select another payment method.",
    "checkout.orderCreateFailed": "Order creation failed. Please try again.",
    "checkout.orderCreateError": "Order creation failed. Please try again",
    "checkout.paymentVerificationFailed": "Payment verification failed. Please try again",
    "checkout.paymentFailed": "Payment failed. Please try again",
    "checkout.paymentProviderError": "Failed to retrieve payment methods",
    "checkout.productNotFound": "Product not found",
    "checkout.stripeNotSupported": "Stripe payment not supported",
    "checkout.orderProcessFailed": "Order processing failed",

    // Buy Now
    "buyNow.packageDetails": "Package Details",
    "buyNow.existingTopupPlans": "Existing Top-up Plans ({count})",
    "buyNow.supportedCountries": "Supported Countries/Regions",
    "buyNow.countrySearchPlaceholder": "Country Name",
    "buyNow.selectCountry": "Select Country",
    "buyNow.moreInfo": "More Info",
    "buyNow.purchase": "Purchase",
    "buyNow.hongKong": "Hong Kong",
    "buyNow.thirtyDays": "30 days",

    // Regional eSIM
    "regionalEsim.region": "Region",
    "regionPackage.packageCount": "Package Count",
    "regionPackage.countriesRegions": "{count} Countries/Regions",

    // Search panel
    "searchPanel.local": "Local",
    "searchPanel.regional": "Regional",
    "searchPanel.global": "Global",
    "searchPanel.noResults": "No search results",

    // Global eSIM
    "globalEsim.data": "Data",
    "globalEsim.dataCallSms": "Data/Call/SMS",
    "globalEsim.mostPopular": "Most Popular",
    "globalEsim.countriesRegions": "{count} Countries/Regions",
    "globalEsim.voice": "Voice",
    "globalEsim.sms": "SMS",
    "globalEsim.buyNow": "Buy Now",
    "globalEsim.purchaseToast": "Purchase {title}",

    // Device compatibility
    "device.compatibility": "Device Compatibility",
    "device.whichDevicesSupport": "Which devices support eSIM?",
    "device.airaloConditions": "JoyeSIM conditions:",
    "device.mustSupportEsim": "Device must support eSIM.",
    "device.cannotBeLocked": "Device cannot be carrier or network locked.",
    "device.cannotBeJailbroken": "Use the manufacturer software; avoid jailbroken (iOS) or rooted (Android) devices.",
    "device.compatibilityNotes": "This is a public-source reference reviewed on the stated date, not a device-by-device test or an exhaustive list. Regional, carrier and software variants can differ. An unlisted device may still work; confirm your exact variant with its manufacturer.",
    "device.supportedDevicesAsOf": "Compatible device reference (reviewed {date}):",
    "device.verifyOnDevice": "Before buying, confirm an Add eSIM option. Dial *#06# or check About for EID as an initial check. EID alone does not prove carrier-unlock or support for every travel eSIM.",
    "device.officialSources": "Official sources (open to confirm)",
    "device.readAndAccept": "Read and Accept",

    // Test page
    "test.title": "Internationalization Test",
    "test.subtitle": "Test multi-language switching functionality",
    "test.currentLanguage": "Current Language",
    "test.switchLanguage": "Switch Language",
    "test.sampleTexts": "Sample Texts",
    "test.navigation": "Navigation",
    "test.home": "Home",
    "test.auth": "Authentication",
    "test.profile": "Profile",
    "test.goBack": "Go Back",
    "test.refresh": "Refresh",
    "test.languageChanged": "Language changed successfully",
    "cardSwiper.japan": "Japan",
    "cardSwiper.singapore": "Singapore",
    "cardSwiper.fifteenDays": "15 days",
    "cardSwiper.sixtyDays": "60 days",
    "accountInfo.promotionalEmail": "I would like to receive promotional emails.",
    "changeEmail.codeSentTo": "Verification code sent to",
    "changeEmail.enterCodeTip": "Please enter 6-digit verification code to verify.",
    "changeEmail.resend": "Resend",
    "changeEmail.continue": "Continue",
    "changeEmail.editEmail": "Edit Email",
    "changeEmail.inputNewEmailTip": "Please enter your new email address, we will send you a verification code to confirm the change.",
    "changeEmail.newEmail": "New Email Address",
    "changeEmail.inputNewEmailPlaceholder": "Enter new email address",
    "changeEmail.confirmChange": "Confirm Change",
    "changeEmail.codeResent": "Verification code resent",
    "changeEmail.codeSentToNew": "Verification code sent to new email",
    "changePassword.title": "Change Password",
    "changePassword.desc": "Please enter your current password, then enter two new passwords to make them your new password.",
    "changePassword.currentPassword": "Current Password",
    "changePassword.currentPasswordPlaceholder": "Enter current password",
    "changePassword.newPassword": "New Password",
    "changePassword.newPasswordPlaceholder": "Enter new password",
    "changePassword.confirmNewPassword": "Confirm new password",
    "changePassword.confirmNewPasswordPlaceholder": "Confirm new password again",
    "changePassword.change": "Change",
    "changePassword.pleaseCurrentPassword": "Please enter current password",
    "changePassword.pleaseNewPassword": "Please enter new password",
    "changePassword.passwordAtLeast6": "New password must be at least 6 characters",
    "changePassword.passwordNotMatch": "Passwords do not match",
    "changePassword.success": "Password changed successfully",
    "ordersList.noOrders": "No orders",
    "ordersList.noOrdersDesc": "You have no order history yet",
    "ordersList.goToShop": "Go to Buy",
    "verification.codeSentTo": "Verification code sent to",
    "verification.enterCodeTip": "Please enter 4-digit verification code to verify.",
    "verification.resendCode": "Resend verification code",
    "verification.continue": "Continue",
    "verification.codeResent": "Verification code resent",
    "verification.verificationSuccess": "Verification successful",
    
    // About Us
    "aboutUs.aboutUs": "About Us",
    "aboutUs.companyName": "Company Name",
    "aboutUs.companyNameValue": "Joyelle Asia Limited",
    "aboutUs.companyPhone": "Company Phone",
    "aboutUs.companyPhoneValue": "+852-57796652",
    "aboutUs.companyEmail": "Company Email",
    "aboutUs.companyEmailValue": "lulu.xin@joyelleasia.com",
    "aboutUs.technicalSupport": "Technical Support",
    "aboutUs.contactPerson": "Contact Person",
    "aboutUs.contactPersonValue": "Development",
    "aboutUs.phone": "Phone",
    "aboutUs.phoneValue": "15872692595",
    "aboutUs.email": "Email",
    "aboutUs.emailValue": "contact@joyelleasia.com",
    "aboutUs.companyAddress": "Company Address",
    "aboutUs.addressValue": "Hong Kong\nKowloon City Rm D07 8/F KAI TAK\nFTY BLDG\n99 KING FUK ST",
    "aboutUs.copyright": "© 2025 Joyelle Asia Limited. All rights reserved.",
    "aboutUs.slogan": "JoyeSIM - Making global connection simpler",

    //新增银行卡
    "card.editSavedCard": "Edit Saved Card",
    "card.addNewCard": "Add New Card",
    "card.cardName": "Card Name",
    "card.cardNumber": "Card Number",
    "card.cardholderName": "Cardholder Name",
    "card.expiryDate": "Expiry Date",
    "card.securityDetails": "Learn More About Security",
    "card.securityDescription": "Stripe has been audited by a PCI-certified auditor and is certified to PCI Service Provider Level 1. This is the most stringent level of certification available in the payments industry.",
    "card.poweredByStripe": "Powered by Stripe",
    "card.saveChanges": "Save Changes",
    "card.add": "Add",
    "card.processing": "Processing...",
    "card.cardNameRequired": "Please enter card name",
    "card.cardNumberRequired": "Please enter card number",
    "card.cardNumberInvalid": "Please enter a valid card number",
    "card.cardholderNameRequired": "Please enter cardholder name",
    "card.expiryDateRequired": "Please enter expiry date",
    "card.expiryDateInvalid": "Please enter correct expiry date format (MM/YY)",
    "card.cvvRequired": "Please enter CVV",
    "card.cvvInvalid": "Please enter a valid CVV",
    "card.validationError": "Form validation failed",
    "card.cardExpired": "Card has expired",
    "card.pleaseEnterValidExpiryDate": "Please enter a valid expiry date",
    "card.userNotFound": "User information not found, please login again",
    "card.addSuccess": "Card added successfully",
    "card.addFailed": "Failed to add card",
    "card.submitFailed": "Submit failed",
    "common.confirm": "Confirm"
  }
}

// 当前语言
const currentLocale = ref('zh-CN')

// 获取系统语言（增强版，支持iOS）
const getSystemLanguage = () => {
  try {
    let systemLanguage = 'en'
    let detectionMethod = 'default'
    
    // 方法1: 尝试使用uni.getSystemInfoSync()
    try {
      const systemInfo = uni.getSystemInfoSync()
      const uniLanguage = systemInfo.language || systemInfo.languageCode
      if (uniLanguage && uniLanguage !== 'en') {
        systemLanguage = uniLanguage
        detectionMethod = 'uni.getSystemInfoSync()'
        console.log('uni.getSystemInfoSync() 检测到语言:', systemLanguage)
      }
    } catch (error) {
      console.warn('uni.getSystemInfoSync() 获取语言失败:', error)
    }
    
    // 方法2: 如果是iOS App端，尝试使用plus.os.language
    // #ifdef APP-PLUS
    try {
      if (typeof plus !== 'undefined' && plus.os) {
        // 尝试多种iOS语言检测方法
        const plusLanguage = plus.os.language || plus.os.languageCode || plus.os.locale
        console.log('plus.os 语言信息:', {
          language: plus.os.language,
          languageCode: plus.os.languageCode,
          locale: plus.os.locale
        })
        
        if (plusLanguage && plusLanguage !== 'en') {
          systemLanguage = plusLanguage
          detectionMethod = 'plus.os.language'
        }
        
        // 如果是iOS设备，尝试获取更详细的语言信息
        if (plus.os.name === 'iOS' && plus.device) {
          console.log('iOS设备信息:', {
            model: plus.device.model,
            vendor: plus.device.vendor
          })
        }
      }
    } catch (error) {
      console.warn('plus.os 获取语言失败:', error)
    }
    // #endif
    
    // 方法3: 如果是H5环境，尝试使用navigator.language
    // #ifdef H5
    try {
      if (typeof navigator !== 'undefined' && navigator.language) {
        const navLanguage = navigator.language
        console.log('navigator.language 检测到语言:', navLanguage)
        if (navLanguage && navLanguage !== 'en') {
          systemLanguage = navLanguage
          detectionMethod = 'navigator.language'
        }
      }
    } catch (error) {
      console.warn('navigator.language 获取语言失败:', error)
    }
    // #endif
    
    // 方法4: 尝试使用navigator.languages（支持多语言环境）
    // #ifdef H5
    try {
      if (typeof navigator !== 'undefined' && navigator.languages && navigator.languages.length > 0) {
        const navLanguages = navigator.languages
        console.log('navigator.languages 检测到语言列表:', navLanguages)
        // 查找第一个支持的语言
        for (const lang of navLanguages) {
          if (lang && lang !== 'en') {
            systemLanguage = lang
            detectionMethod = 'navigator.languages'
            break
          }
        }
      }
    } catch (error) {
      console.warn('navigator.languages 获取语言失败:', error)
    }
    // #endif
    
    console.log(`最终使用 ${detectionMethod} 检测到系统语言:`, systemLanguage)
    return systemLanguage
  } catch (error) {
    console.error('获取系统语言失败:', error)
    return 'en'
  }
}

// 映射系统语言到应用支持的语言
const mapSystemLanguageToLocale = (systemLanguage) => {
  if (!systemLanguage) return 'en'
  
  // 转换为小写以便比较
  const lang = systemLanguage.toLowerCase()
  console.log('开始映射语言:', lang)
  
  // 中文处理
  if (lang.startsWith('zh')) {
    // 繁体中文地区
    if (lang.includes('tw') || lang.includes('hk') || lang.includes('mo') || 
        lang.includes('hant') || lang.includes('traditional')) {
      console.log('映射为繁体中文')
      return 'zh-TW'
    }
    // 简体中文地区
    else if (lang.includes('cn') || lang.includes('hans') || lang.includes('simplified') ||
             lang === 'zh' || lang === 'zh-cn') {
      console.log('映射为简体中文')
      return 'zh-CN'
    }
    // 默认简体中文
    else {
      console.log('中文默认映射为简体中文')
      return 'zh-CN'
    }
  }
  // 英文处理
  else if (lang.startsWith('en')) {
    console.log('映射为英文')
    return 'en'
  }
  // 其他语言统一使用英文
  else {
    console.log('其他语言映射为英文')
    return 'en'
  }
}

// 延迟检测系统语言（用于iOS首次安装）
const delayedLanguageDetection = () => {
  return new Promise((resolve) => {
    // 延迟检测，确保系统完全初始化
    setTimeout(() => {
      const systemLanguage = getSystemLanguage()
      const detectedLocale = mapSystemLanguageToLocale(systemLanguage)
      console.log('延迟检测结果:', { systemLanguage, detectedLocale })
      resolve(detectedLocale)
    }, 500) // 延迟500ms
  })
}

// 初始化语言设置
const initLocale = async () => {
  try {
    const savedLocale = uni.getStorageSync('locale')
    if (savedLocale && messages[savedLocale]) {
      currentLocale.value = savedLocale
      console.log('使用已保存的语言设置:', savedLocale)
      return
    }
    
    // 首次安装，检测系统语言
    console.log('首次安装，开始检测系统语言...')
    
    // 立即尝试检测
    let systemLanguage = getSystemLanguage()
    let detectedLocale = mapSystemLanguageToLocale(systemLanguage)
    
    // 如果检测到的是默认语言'en'，可能是iOS首次安装，尝试延迟检测
    if (detectedLocale === 'en') {
      console.log('检测到默认语言，可能是iOS首次安装，尝试延迟检测...')
      detectedLocale = await delayedLanguageDetection()
    }
    
    console.log('最终检测到的系统语言:', systemLanguage)
    console.log('映射后的应用语言:', detectedLocale)
    
    currentLocale.value = detectedLocale
    
    // 保存检测到的语言设置
    uni.setStorageSync('locale', detectedLocale)
    console.log('语言设置已保存:', detectedLocale)
    
  } catch (error) {
    console.error('初始化语言设置失败:', error)
    currentLocale.value = 'en' // 出错时默认使用英文
    uni.setStorageSync('locale', 'en')
  }
}

// 翻译函数
const t = (key, params = {}) => {
  const locale = currentLocale.value
  const message = messages[locale]?.[key] || messages['zh-CN'][key] || key
  
  // 替换参数
  if (params && typeof params === 'object') {
    return message.replace(/\{(\w+)\}/g, (match, param) => {
      return params[param] !== undefined ? params[param] : match
    })
  }
  
  return message
}

// 切换语言
const setLocale = (locale) => {
  if (messages[locale]) {
    console.log('切换语言到:', locale)
    currentLocale.value = locale
    uni.setStorageSync('locale', locale)
    
    // 延迟触发语言切换事件，确保状态更新完成
    setTimeout(() => {
      console.log('触发语言切换事件:', locale)
      uni.$emit('localeChanged', locale)
    }, 50)
    
    return true
  }
  return false
}

// 获取当前语言
const getLocale = () => {
  return currentLocale.value
}

// 获取支持的语言列表
const getSupportedLocales = () => {
  return Object.keys(messages).map(locale => ({
    value: locale,
    label: messages[locale]['language.' + (locale === 'zh-CN' ? 'simplifiedChinese' : locale === 'zh-TW' ? 'traditionalChinese' : 'english')]
  }))
}

// 强制重新检测系统语言（用于iOS首次安装后手动触发）
const forceDetectSystemLanguage = async () => {
  try {
    console.log('强制重新检测系统语言...')
    
    // 清除已保存的语言设置
    uni.removeStorageSync('locale')
    
    // 重新检测系统语言
    const systemLanguage = getSystemLanguage()
    const detectedLocale = mapSystemLanguageToLocale(systemLanguage)
    
    console.log('强制检测结果:', { systemLanguage, detectedLocale })
    
    // 更新当前语言
    currentLocale.value = detectedLocale
    
    // 保存新的语言设置
    uni.setStorageSync('locale', detectedLocale)
    
    // 触发语言切换事件
    uni.$emit('localeChanged', detectedLocale)
    
    return detectedLocale
  } catch (error) {
    console.error('强制检测系统语言失败:', error)
    return 'en'
  }
}

// 模拟API获取语言包
const fetchLanguagePack = async (locale) => {
  try {
    // 模拟API调用延迟
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // 返回对应语言的语言包
    return {
      success: true,
      data: messages[locale] || messages['zh-CN']
    }
  } catch (error) {
    console.error('获取语言包失败:', error)
    return {
      success: false,
      error: 'Failed to fetch language pack'
    }
  }
}

// 初始化
initLocale()

export {
  t,
  setLocale,
  getLocale,
  getSupportedLocales,
  fetchLanguagePack,
  currentLocale,
  initLocale,
  forceDetectSystemLanguage,
  getSystemLanguage,
  mapSystemLanguageToLocale
} 