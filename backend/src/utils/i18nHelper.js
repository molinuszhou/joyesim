const { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } = require('../config/i18n');

/**
 * 国际化工具类
 * 提供语言检测和文本翻译功能
 */
class I18nHelper {
  constructor() {
    this.translations = {
      'zh-CN': {
        // 通用消息
        'success': '成功',
        'error': '错误',
        'server_error': '服务器内部错误',
        'not_found': '未找到',
        'unauthorized': '未授权',
        'forbidden': '禁止访问',
        'bad_request': '请求参数错误',
        'validation_error': '数据验证失败',
        
        // 用户相关
        'user_register_success': '用户注册成功',
        'user_register_failed': '用户注册失败',
        'user_login_success': '登录成功',
        'user_login_failed': '登录失败',
        'apple_login_success': 'Apple登录成功',
        'apple_login_failed': 'Apple登录失败',
        'apple_login_data_required': 'Apple登录数据缺失',
        'apple_login_data_invalid': 'Apple登录数据无效',
        'apple_token_verify_failed': 'Apple token验证失败',
        'apple_user_id_mismatch': 'Apple用户ID不匹配',
        'user_not_found': '用户不存在',
        'password_incorrect': '密码错误',
        'user_already_exists': '用户已存在',
        'username_already_exists': '用户名已存在',
        'phone_already_exists': '手机号已存在',
        'email_already_exists': '邮箱已存在',
        'email_format_invalid': '邮箱格式不正确',
        'email_not_registered': '该邮箱未注册',
        'email_already_registered': '该邮箱已被注册',
        'verification_code_error': '邮箱验证码错误或已过期',
        'verification_code_save_failed': '保存验证码失败',
        'verification_code_send_failed': '发送验证码邮件失败',
        'password_update_failed': '密码更新失败',
        'no_fields_to_update': '没有要更新的字段',
        'user_delete_failed': '用户删除失败',
        'token_update_failed': '更新token失败',
        'token_clear_failed': '清除token失败',
        'token_validation_failed': '验证token失败',
        'user_info_get_failed': '获取用户信息失败',
        'user_list_get_failed': '获取用户列表失败',
        'user_create_failed': '创建用户失败',
        'user_update_failed': '更新用户信息失败',
        'user_search_failed': '查找用户失败',
        'user_logout_success': '登出成功',
        'user_logout_failed': '登出失败',
        'user_not_found': '用户不存在',
        'user_profile_success': '获取用户资料成功',
        'user_update_success': '用户信息更新成功',
        'user_delete_success': '用户删除成功',
        'user_delete_failed': '用户删除失败',
        'access_token_missing': '访问令牌缺失',
        'access_token_invalid': '访问令牌无效或已过期',
        'admin_required': '需要管理员权限',
        'phone_required': '手机号注册方式必须提供手机号',
        'email_required': '邮箱注册方式必须提供邮箱',
        'verification_code_required': '邮箱注册需要提供验证码',
        'password_reset_success': '密码重置成功',
        'password_reset_failed': '密码重置失败',
        'verification_code_sent': '验证码已发送到您的邮箱，请注意查收',
        'verification_code_failed': '发送验证码失败',
        'verification_code_invalid': '验证码无效',
        'verification_code_expired': '验证码已过期',
        'verification_code_verified': '验证码验证成功',
        'password_update_success': '密码修改成功',
        'password_update_failed': '密码修改失败',
        'new_password_same_as_old': '新密码不能与旧密码相同',
        'password_incorrect': '当前密码不正确',
        'email_not_match': '当前邮箱与账号不匹配',
        'email_update_success': '邮箱更新成功',
        
        // 用户注销相关
        'account_deletion_code_sent': '用户注销验证码已发送到您的邮箱，请注意查收',
        'account_deletion_code_verify_success': '用户注销验证码验证成功',
        'account_deletion_code_verify_failed': '用户注销验证码错误或已过期',
        'account_deletion_success': '用户注销成功，您的账号及相关数据已被删除',
        'account_deletion_failed': '用户注销失败',
        
        // Airalo相关
        'get_all_packages_success': '获取所有套餐成功',
        'get_all_packages_failed': '获取所有套餐失败',
        'get_local_packages_success': '获取本地套餐成功',
        'get_local_packages_failed': '获取本地套餐失败',
        'get_global_packages_success': '获取全球套餐成功',
        'get_global_packages_failed': '获取全球套餐失败',
        'get_country_packages_success': '获取国家套餐成功',
        'get_country_packages_failed': '获取国家套餐失败',
        'get_region_packages_success': '获取地区套餐成功',
        'get_region_packages_failed': '获取地区套餐失败',
        'create_order_success': '创建订单成功',
        'create_order_failed': '创建订单失败',
        'get_order_success': '获取订单成功',
        'get_order_failed': '获取订单失败',
        'get_orders_success': '获取订单列表成功',
        'get_orders_failed': '获取订单列表失败',
        'get_user_orders_success': '获取用户订单列表成功',
        'get_user_orders_failed': '获取用户订单列表失败',
        'get_all_orders_success': '获取所有订单列表成功',
        'get_all_orders_failed': '获取所有订单列表失败',
        'update_order_status_success': '更新订单状态成功',
        'update_order_status_failed': '更新订单状态失败',
        'archive_order_success': '归档订单成功',
        'archive_order_failed': '归档订单失败',
        'unarchive_order_success': '取消归档订单成功',
        'unarchive_order_failed': '取消归档订单失败',
        'delete_order_success': '删除订单成功',
        'delete_order_failed': '删除订单失败',
        'order_not_found': '订单不存在',
        'package_not_found': '套餐不存在',
        'airalo_order_failed': 'Airalo订单创建失败',
        'status_required': '状态参数必填',
        'save_sims_success': '保存SIM卡信息成功',
        'save_sims_failed': '保存SIM卡信息失败',
        'get_sim_packages_success': '获取SIM套餐成功',
        'get_sim_packages_failed': '获取SIM套餐失败',
        'get_sim_topups_success': '获取SIM充值成功',
        'get_sim_topups_failed': '获取SIM充值失败',
        'get_sim_usage_success': '获取SIM使用情况成功',
        'get_sim_usage_failed': '获取SIM使用情况失败',
        'get_sim_instructions_success': '获取SIM使用说明成功',
        'get_sim_instructions_failed': '获取SIM使用说明失败',
        'get_exchange_rates_success': '获取汇率成功',
        'get_exchange_rates_failed': '获取汇率失败',
        'fetch_compatible_devices_success': '获取并保存兼容设备成功',
        'fetch_compatible_devices_failed': '获取兼容设备失败',
        'get_compatible_devices_success': '获取兼容设备列表成功',
        'get_compatible_devices_failed': '获取兼容设备列表失败',
        'parameter_error': '参数错误',
        'server_running': '服务器运行正常',
        'api_not_found': '接口不存在',
        
        // 套餐同步相关
        'manual_sync_success': '手动同步成功',
        'manual_sync_failed': '手动同步失败',
        'get_sync_status_success': '获取同步状态成功',
        'get_sync_status_failed': '获取同步状态失败',
        'start_sync_success': '启动同步服务成功',
        'start_sync_failed': '启动同步服务失败',
        'stop_sync_success': '停止同步服务成功',
        'stop_sync_failed': '停止同步服务失败',
        
        // 邮件相关
        'email_verification_success': '邮箱验证成功',
        'email_verification_failed': '邮箱验证失败',
        'email_send_success': '邮件发送成功',
        'email_send_failed': '邮件发送失败',
        
        // 城市相关
        'cities_get_success': '获取城市信息成功',
        'cities_get_failed': '获取城市信息失败',
        'city_get_success': '获取城市信息成功',
        'city_get_failed': '获取城市信息失败',
        'city_not_found': '城市不存在',
        'invalid_city_type': '无效的城市类型',
        
        // 运营商相关
        'operators_query_success': '查询运营商成功',
        'operators_query_failed': '查询运营商失败',
        'operator_query_success': '获取运营商信息成功',
        'operator_query_failed': '获取运营商信息失败',
        'operator_not_found': '运营商不存在',
        'package_detail_success': '获取套餐详情成功',
        'package_detail_failed': '获取套餐详情失败',
        'package_not_found': '套餐不存在',
        'packages_query_success': '查询套餐列表成功',
        'packages_query_failed': '查询套餐列表失败',
        'packages_not_found': '未找到相关套餐',
        
        // 银行卡相关
        'bank_card_add_success': '银行卡添加成功',
        'bank_card_add_failed': '银行卡添加失败',
        'bank_card_get_success': '获取银行卡信息成功',
        'bank_card_get_failed': '获取银行卡信息失败',
        'bank_card_list_success': '获取银行卡列表成功',
        'bank_card_list_failed': '获取银行卡列表失败',
        'bank_card_update_success': '银行卡信息更新成功',
        'bank_card_update_failed': '银行卡信息更新失败',
        'bank_card_delete_success': '银行卡删除成功',
        'bank_card_delete_failed': '银行卡删除失败',
        'bank_card_not_found': '银行卡不存在',
        'bank_card_already_exists': '银行卡已存在',
        'bank_card_set_default_success': '设置默认银行卡成功',
        'bank_card_set_default_failed': '设置默认银行卡失败',
        'card_number_invalid': '卡号格式不正确',
        'card_number_required': '卡号不能为空',
        'cardholder_name_required': '持卡人姓名不能为空',
        'expiry_date_invalid': '有效期格式不正确',
        'expiry_date_required': '有效期不能为空',
        'cvv_invalid': 'CVV格式不正确',
        'cvv_required': 'CVV不能为空',
        'card_brand_unsupported': '不支持的卡片品牌',
        
        // 支付相关
        'payment_create_success': '创建支付订单成功',
        'payment_create_failed': '创建支付订单失败',
        'payment_confirm_success': '支付确认成功',
        'payment_confirm_failed': '支付确认失败',
        'payment_cancel_success': '支付取消成功',
        'payment_cancel_failed': '支付取消失败',
        'payment_get_success': '获取支付信息成功',
        'payment_get_failed': '获取支付信息失败',
        'payment_list_success': '获取支付列表成功',
        'payment_list_failed': '获取支付列表失败',
        'payment_update_success': '支付状态更新成功',
        'payment_update_failed': '支付状态更新失败',
        'payment_not_found': '支付订单不存在',
        'payment_already_processed': '支付订单已处理',
        'payment_amount_invalid': '支付金额不正确',
        'payment_amount_required': '支付金额不能为空',
        'payment_currency_invalid': '支付货币不支持',
        'payment_currency_required': '支付货币不能为空',
        'payment_method_required': '支付方式不能为空',
        'payment_intent_required': '支付意图不能为空',
        'payment_intent_invalid': '支付意图无效',
        'payment_intent_confirmation_failed': '支付意图确认失败',
        'stripe_customer_create_failed': '创建Stripe客户失败',
        'stripe_payment_intent_create_failed': '创建Stripe支付意图失败',
        'stripe_payment_intent_confirm_failed': '确认Stripe支付意图失败',
        'stripe_webhook_verification_failed': 'Stripe Webhook验证失败',
        'stripe_webhook_processed': 'Stripe Webhook处理成功',
        'stripe_webhook_failed': 'Stripe Webhook处理失败',
        'verify_stripe_payment_success': 'Stripe支付验证成功',
        'verify_stripe_payment_failed': 'Stripe支付验证失败',
        'payment_not_succeeded': '支付未成功',
        'stripe_payment_not_succeeded': 'Stripe支付未成功',
        'fulfill_order_success': '订单履约成功',
        'fulfill_order_failed': '订单履约失败',
        'order_id_required': '订单ID不能为空'
      },
      
      'zh-TW': {
        // 通用消息
        'success': '成功',
        'error': '錯誤',
        'server_error': '伺服器內部錯誤',
        'not_found': '未找到',
        'unauthorized': '未授權',
        'forbidden': '禁止訪問',
        'bad_request': '請求參數錯誤',
        'validation_error': '資料驗證失敗',
        
        // 用户相关
        'user_register_success': '用戶註冊成功',
        'user_register_failed': '用戶註冊失敗',
        'user_login_success': '登入成功',
        'user_login_failed': '登入失敗',
        'apple_login_success': 'Apple登入成功',
        'apple_login_failed': 'Apple登入失敗',
        'apple_login_data_required': 'Apple登入數據缺失',
        'apple_login_data_invalid': 'Apple登入數據無效',
        'apple_token_verify_failed': 'Apple token驗證失敗',
        'apple_user_id_mismatch': 'Apple用戶ID不匹配',
        'user_not_found': '用戶不存在',
        'password_incorrect': '密碼錯誤',
        'user_already_exists': '用戶已存在',
        'username_already_exists': '用戶名已存在',
        'phone_already_exists': '手機號已存在',
        'email_already_exists': '郵箱已存在',
        'email_format_invalid': '郵箱格式不正確',
        'email_not_registered': '該郵箱未註冊',
        'email_already_registered': '該郵箱已被註冊',
        'verification_code_error': '郵箱驗證碼錯誤或已過期',
        'verification_code_save_failed': '保存驗證碼失敗',
        'verification_code_send_failed': '發送驗證碼郵件失敗',
        'password_update_failed': '密碼更新失敗',
        'no_fields_to_update': '沒有要更新的字段',
        'user_delete_failed': '用戶刪除失敗',
        'token_update_failed': '更新token失敗',
        'token_clear_failed': '清除token失敗',
        'token_validation_failed': '驗證token失敗',
        'user_info_get_failed': '獲取用戶信息失敗',
        'user_list_get_failed': '獲取用戶列表失敗',
        'user_create_failed': '創建用戶失敗',
        'user_update_failed': '更新用戶信息失敗',
        'user_search_failed': '查找用戶失敗',
        'user_logout_success': '登出成功',
        'user_logout_failed': '登出失敗',
        'user_not_found': '用戶不存在',
        'user_profile_success': '獲取用戶資料成功',
        'user_update_success': '用戶資訊更新成功',
        'user_delete_success': '用戶刪除成功',
        'user_delete_failed': '用戶刪除失敗',
        'access_token_missing': '存取令牌缺失',
        'access_token_invalid': '存取令牌無效或已過期',
        'admin_required': '需要管理員權限',
        'phone_required': '手機號註冊方式必須提供手機號',
        'email_required': '郵箱註冊方式必須提供郵箱',
        'verification_code_required': '郵箱註冊需要提供驗證碼',
        'password_reset_success': '密碼重置成功',
        'password_reset_failed': '密碼重置失敗',
        'verification_code_sent': '驗證碼已發送到您的郵箱，請注意查收',
        'verification_code_failed': '發送驗證碼失敗',
        'verification_code_invalid': '驗證碼無效',
        'verification_code_expired': '驗證碼已過期',
        'verification_code_verified': '驗證碼驗證成功',
        'password_update_success': '密碼修改成功',
        'password_update_failed': '密碼修改失敗',
        'new_password_same_as_old': '新密碼不能與舊密碼相同',
        'password_incorrect': '當前密碼不正確',
        'email_not_match': '當前郵箱與賬號不匹配',
        'email_update_success': '郵箱更新成功',
        
        // 用户注销相关
        'account_deletion_code_sent': '用戶註銷驗證碼已發送到您的郵箱，請注意查收',
        'account_deletion_code_verify_success': '用戶註銷驗證碼驗證成功',
        'account_deletion_code_verify_failed': '用戶註銷驗證碼錯誤或已過期',
        'account_deletion_success': '用戶註銷成功，您的賬號及相關數據已被刪除',
        'account_deletion_failed': '用戶註銷失敗',
        
        // Airalo相关
        'get_all_packages_success': '獲取所有套餐成功',
        'get_all_packages_failed': '獲取所有套餐失敗',
        'get_local_packages_success': '獲取本地套餐成功',
        'get_local_packages_failed': '獲取本地套餐失敗',
        'get_global_packages_success': '獲取全球套餐成功',
        'get_global_packages_failed': '獲取全球套餐失敗',
        'get_country_packages_success': '獲取國家套餐成功',
        'get_country_packages_failed': '獲取國家套餐失敗',
        'get_region_packages_success': '獲取地區套餐成功',
        'get_region_packages_failed': '獲取地區套餐失敗',
        'create_order_success': '創建訂單成功',
        'create_order_failed': '創建訂單失敗',
        'get_order_success': '獲取訂單成功',
        'get_order_failed': '獲取訂單失敗',
        'get_orders_success': '獲取訂單列表成功',
        'get_orders_failed': '獲取訂單列表失敗',
        'get_user_orders_success': '獲取用戶訂單列表成功',
        'get_user_orders_failed': '獲取用戶訂單列表失敗',
        'get_all_orders_success': '獲取所有訂單列表成功',
        'get_all_orders_failed': '獲取所有訂單列表失敗',
        'update_order_status_success': '更新訂單狀態成功',
        'update_order_status_failed': '更新訂單狀態失敗',
        'archive_order_success': '歸檔訂單成功',
        'archive_order_failed': '歸檔訂單失敗',
        'unarchive_order_success': '取消歸檔訂單成功',
        'unarchive_order_failed': '取消歸檔訂單失敗',
        'delete_order_success': '刪除訂單成功',
        'delete_order_failed': '刪除訂單失敗',
        'order_not_found': '訂單不存在',
        'package_not_found': '套餐不存在',
        'airalo_order_failed': 'Airalo訂單創建失敗',
        'status_required': '狀態參數必填',
        'save_sims_success': '保存SIM卡信息成功',
        'save_sims_failed': '保存SIM卡信息失敗',
        'get_sim_packages_success': '獲取SIM套餐成功',
        'get_sim_packages_failed': '獲取SIM套餐失敗',
        'get_sim_topups_success': '獲取SIM充值成功',
        'get_sim_topups_failed': '獲取SIM充值失敗',
        'get_sim_usage_success': '獲取SIM使用情況成功',
        'get_sim_usage_failed': '獲取SIM使用情況失敗',
        'get_sim_instructions_success': '獲取SIM使用說明成功',
        'get_sim_instructions_failed': '獲取SIM使用說明失敗',
        'get_exchange_rates_success': '獲取匯率成功',
        'get_exchange_rates_failed': '獲取匯率失敗',
        'parameter_error': '參數錯誤',
        'server_running': '伺服器運行正常',
        'api_not_found': '介面不存在',
        
        // 套餐同步相关
        'manual_sync_success': '手動同步成功',
        'manual_sync_failed': '手動同步失敗',
        'get_sync_status_success': '獲取同步狀態成功',
        'get_sync_status_failed': '獲取同步狀態失敗',
        'start_sync_success': '啟動同步服務成功',
        'start_sync_failed': '啟動同步服務失敗',
        'stop_sync_success': '停止同步服務成功',
        'stop_sync_failed': '停止同步服務失敗',
        
        // 邮件相关
        'email_verification_success': '郵箱驗證成功',
        'email_verification_failed': '郵箱驗證失敗',
        'email_send_success': '郵件發送成功',
        'email_send_failed': '郵件發送失敗',
        
        // 城市相关
        'cities_get_success': '獲取城市信息成功',
        'cities_get_failed': '獲取城市信息失敗',
        'city_get_success': '獲取城市信息成功',
        'city_get_failed': '獲取城市信息失敗',
        'city_not_found': '城市不存在',
        'invalid_city_type': '無效的城市類型',
        
        // 运营商相关
        'operators_query_success': '查詢運營商成功',
        'operators_query_failed': '查詢運營商失敗',
        'operator_query_success': '獲取運營商信息成功',
        'operator_query_failed': '獲取運營商信息失敗',
        'operator_not_found': '運營商不存在',
        'package_detail_success': '獲取套餐詳情成功',
        'package_detail_failed': '獲取套餐詳情失敗',
        'package_not_found': '套餐不存在',
        'packages_query_success': '查詢套餐列表成功',
        'packages_query_failed': '查詢套餐列表失敗',
        'packages_not_found': '未找到相關套餐',
        
        // 銀行卡相關
        'bank_card_add_success': '銀行卡添加成功',
        'bank_card_add_failed': '銀行卡添加失敗',
        'bank_card_get_success': '獲取銀行卡信息成功',
        'bank_card_get_failed': '獲取銀行卡信息失敗',
        'bank_card_list_success': '獲取銀行卡列表成功',
        'bank_card_list_failed': '獲取銀行卡列表失敗',
        'bank_card_update_success': '銀行卡信息更新成功',
        'bank_card_update_failed': '銀行卡信息更新失敗',
        'bank_card_delete_success': '銀行卡刪除成功',
        'bank_card_delete_failed': '銀行卡刪除失敗',
        'bank_card_not_found': '銀行卡不存在',
        'bank_card_already_exists': '銀行卡已存在',
        'bank_card_set_default_success': '設置默認銀行卡成功',
        'bank_card_set_default_failed': '設置默認銀行卡失敗',
        'card_number_invalid': '卡號格式不正確',
        'card_number_required': '卡號不能為空',
        'cardholder_name_required': '持卡人姓名不能為空',
        'expiry_date_invalid': '有效期格式不正確',
        'expiry_date_required': '有效期不能為空',
        'cvv_invalid': 'CVV格式不正確',
        'cvv_required': 'CVV不能為空',
        'card_brand_unsupported': '不支持的卡片品牌',
        
        // 支付相關
        'payment_create_success': '創建支付訂單成功',
        'payment_create_failed': '創建支付訂單失敗',
        'payment_confirm_success': '支付確認成功',
        'payment_confirm_failed': '支付確認失敗',
        'payment_cancel_success': '支付取消成功',
        'payment_cancel_failed': '支付取消失敗',
        'payment_get_success': '獲取支付信息成功',
        'payment_get_failed': '獲取支付信息失敗',
        'payment_list_success': '獲取支付列表成功',
        'payment_list_failed': '獲取支付列表失敗',
        'payment_update_success': '支付狀態更新成功',
        'payment_update_failed': '支付狀態更新失敗',
        'payment_not_found': '支付訂單不存在',
        'payment_already_processed': '支付訂單已處理',
        'payment_amount_invalid': '支付金額不正確',
        'payment_amount_required': '支付金額不能為空',
        'payment_currency_invalid': '支付貨幣不支持',
        'payment_currency_required': '支付貨幣不能為空',
        'payment_method_required': '支付方式不能為空',
        'payment_intent_required': '支付意圖不能為空',
        'payment_intent_invalid': '支付意圖無效',
        'payment_intent_confirmation_failed': '支付意圖確認失敗',
        'stripe_customer_create_failed': '創建Stripe客戶失敗',
        'stripe_payment_intent_create_failed': '創建Stripe支付意圖失敗',
        'stripe_payment_intent_confirm_failed': '確認Stripe支付意圖失敗',
        'stripe_webhook_verification_failed': 'Stripe Webhook驗證失敗',
        'stripe_webhook_processed': 'Stripe Webhook處理成功',
        'stripe_webhook_failed': 'Stripe Webhook處理失敗',
        'verify_stripe_payment_success': 'Stripe支付驗證成功',
        'verify_stripe_payment_failed': 'Stripe支付驗證失敗',
        'payment_not_succeeded': '支付未成功',
        'stripe_payment_not_succeeded': 'Stripe支付未成功',
        'fulfill_order_success': '訂單履約成功',
        'fulfill_order_failed': '訂單履約失敗',
        'order_id_required': '訂單ID不能為空'
      },
      
      'en': {
        // Common messages
        'success': 'Success',
        'error': 'Error',
        'server_error': 'Internal Server Error',
        'not_found': 'Not Found',
        'unauthorized': 'Unauthorized',
        'forbidden': 'Forbidden',
        'bad_request': 'Bad Request',
        'validation_error': 'Validation Error',
        
        // User related
        'user_register_success': 'User registration successful',
        'user_register_failed': 'User registration failed',
        'user_login_success': 'Login successful',
        'user_login_failed': 'Login failed',
        'apple_login_success': 'Apple login successful',
        'apple_login_failed': 'Apple login failed',
        'apple_login_data_required': 'Apple login data required',
        'apple_login_data_invalid': 'Apple login data invalid',
        'apple_token_verify_failed': 'Apple token verification failed',
        'apple_user_id_mismatch': 'Apple user ID mismatch',
        'user_not_found': 'User not found',
        'password_incorrect': 'Password incorrect',
        'user_already_exists': 'User already exists',
        'username_already_exists': 'Username already exists',
        'phone_already_exists': 'Phone number already exists',
        'email_already_exists': 'Email already exists',
        'email_format_invalid': 'Invalid email format',
        'email_not_registered': 'Email not registered',
        'email_already_registered': 'Email already registered',
        'verification_code_error': 'Verification code error or expired',
        'verification_code_save_failed': 'Failed to save verification code',
        'verification_code_send_failed': 'Failed to send verification code email',
        'password_update_failed': 'Password update failed',
        'no_fields_to_update': 'No fields to update',
        'user_delete_failed': 'User deletion failed',
        'token_update_failed': 'Token update failed',
        'token_clear_failed': 'Token clear failed',
        'token_validation_failed': 'Token validation failed',
        'user_info_get_failed': 'Failed to get user information',
        'user_list_get_failed': 'Failed to get user list',
        'user_create_failed': 'Failed to create user',
        'user_update_failed': 'Failed to update user information',
        'user_search_failed': 'Failed to search user',
        'user_logout_success': 'Logout successful',
        'user_logout_failed': 'Logout failed',
        'user_not_found': 'User not found',
        'user_profile_success': 'Get user profile successful',
        'user_update_success': 'User information updated successfully',
        'user_delete_success': 'User deleted successfully',
        'user_delete_failed': 'User deletion failed',
        'access_token_missing': 'Access token missing',
        'access_token_invalid': 'Access token invalid or expired',
        'admin_required': 'Admin privileges required',
        'phone_required': 'Phone number is required for phone registration',
        'email_required': 'Email is required for email registration',
        'verification_code_required': 'Verification code is required for email registration',
        'password_reset_success': 'Password reset successful',
        'password_reset_failed': 'Password reset failed',
        'verification_code_sent': 'Verification code has been sent to your email, please check',
        'verification_code_failed': 'Failed to send verification code',
        'verification_code_invalid': 'Invalid verification code',
        'verification_code_expired': 'Verification code expired',
        'verification_code_verified': 'Verification code verified successfully',
        'password_update_success': 'Password updated successfully',
        'password_update_failed': 'Password update failed',
        'new_password_same_as_old': 'New password cannot be the same as the old password',
        'password_incorrect': 'Current password is incorrect',
        'email_not_match': 'Current email does not match the account',
        'email_update_success': 'Email updated successfully',
        
        // Account deletion related
        'account_deletion_code_sent': 'Account deletion verification code has been sent to your email, please check',
        'account_deletion_code_verify_success': 'Account deletion verification code verified successfully',
        'account_deletion_code_verify_failed': 'Account deletion verification code is incorrect or expired',
        'account_deletion_success': 'Account deletion successful, your account and related data have been deleted',
        'account_deletion_failed': 'Account deletion failed',
        
        // Airalo related
        'get_all_packages_success': 'Get all packages successful',
        'get_all_packages_failed': 'Get all packages failed',
        'get_local_packages_success': 'Get local packages successful',
        'get_local_packages_failed': 'Get local packages failed',
        'get_global_packages_success': 'Get global packages successful',
        'get_global_packages_failed': 'Get global packages failed',
        'get_country_packages_success': 'Get country packages successful',
        'get_country_packages_failed': 'Get country packages failed',
        'get_region_packages_success': 'Get region packages successful',
        'get_region_packages_failed': 'Get region packages failed',
        'create_order_success': 'Create order successful',
        'create_order_failed': 'Create order failed',
        'get_order_success': 'Get order successful',
        'get_order_failed': 'Get order failed',
        'get_orders_success': 'Get orders list successful',
        'get_orders_failed': 'Get orders list failed',
        'get_user_orders_success': 'Get user orders list successful',
        'get_user_orders_failed': 'Get user orders list failed',
        'get_all_orders_success': 'Get all orders list successful',
        'get_all_orders_failed': 'Get all orders list failed',
        'update_order_status_success': 'Update order status successful',
        'update_order_status_failed': 'Update order status failed',
        'archive_order_success': 'Archive order successful',
        'archive_order_failed': 'Archive order failed',
        'unarchive_order_success': 'Unarchive order successful',
        'unarchive_order_failed': 'Unarchive order failed',
        'delete_order_success': 'Delete order successful',
        'delete_order_failed': 'Delete order failed',
        'order_not_found': 'Order not found',
        'package_not_found': 'Package not found',
        'airalo_order_failed': 'Airalo order creation failed',
        'status_required': 'Status parameter is required',
        'save_sims_success': 'Save SIM cards information successful',
        'save_sims_failed': 'Save SIM cards information failed',
        'get_sim_packages_success': 'Get SIM packages successful',
        'get_sim_packages_failed': 'Get SIM packages failed',
        'get_sim_topups_success': 'Get SIM topups successful',
        'get_sim_topups_failed': 'Get SIM topups failed',
        'get_sim_usage_success': 'Get SIM usage successful',
        'get_sim_usage_failed': 'Get SIM usage failed',
        'get_sim_instructions_success': 'Get SIM instructions successful',
        'get_sim_instructions_failed': 'Get SIM instructions failed',
        'get_exchange_rates_success': 'Get exchange rates successful',
        'get_exchange_rates_failed': 'Get exchange rates failed',
        'parameter_error': 'Parameter error',
        'server_running': 'Server is running normally',
        'api_not_found': 'API not found',
        
        // Package sync related
        'manual_sync_success': 'Manual sync successful',
        'manual_sync_failed': 'Manual sync failed',
        'get_sync_status_success': 'Get sync status successful',
        'get_sync_status_failed': 'Get sync status failed',
        'start_sync_success': 'Start sync service successful',
        'start_sync_failed': 'Start sync service failed',
        'stop_sync_success': 'Stop sync service successful',
        'stop_sync_failed': 'Stop sync service failed',
        
        // Email related
        'email_verification_success': 'Email verification successful',
        'email_verification_failed': 'Email verification failed',
        'email_send_success': 'Email sent successfully',
        
        // City related
        'cities_get_success': 'Get cities information successful',
        'cities_get_failed': 'Get cities information failed',
        'city_get_success': 'Get city information successful',
        'city_get_failed': 'Get city information failed',
        'city_not_found': 'City not found',
        'invalid_city_type': 'Invalid city type',
        
        // Operator related
        'operators_query_success': 'Query operators successful',
        'operators_query_failed': 'Query operators failed',
        'operator_query_success': 'Get operator information successful',
        'operator_query_failed': 'Get operator information failed',
        'operator_not_found': 'Operator not found',
        'package_detail_success': 'Get package details successful',
        'package_detail_failed': 'Get package details failed',
        'package_not_found': 'Package not found',
        'packages_query_success': 'Query packages list successful',
        'packages_query_failed': 'Query packages list failed',
        'packages_not_found': 'No related packages found',
        'email_send_failed': 'Email sending failed',
        
        // Bank card related
        'bank_card_add_success': 'Bank card added successfully',
        'bank_card_add_failed': 'Bank card add failed',
        'bank_card_get_success': 'Get bank card information successful',
        'bank_card_get_failed': 'Get bank card information failed',
        'bank_card_list_success': 'Get bank card list successful',
        'bank_card_list_failed': 'Get bank card list failed',
        'bank_card_update_success': 'Bank card information updated successfully',
        'bank_card_update_failed': 'Bank card information update failed',
        'bank_card_delete_success': 'Bank card deleted successfully',
        'bank_card_delete_failed': 'Bank card deletion failed',
        'bank_card_not_found': 'Bank card not found',
        'bank_card_already_exists': 'Bank card already exists',
        'bank_card_set_default_success': 'Set default bank card successfully',
        'bank_card_set_default_failed': 'Set default bank card failed',
        'card_number_invalid': 'Invalid card number format',
        'card_number_required': 'Card number is required',
        'cardholder_name_required': 'Cardholder name is required',
        'expiry_date_invalid': 'Invalid expiry date format',
        'expiry_date_required': 'Expiry date is required',
        'cvv_invalid': 'Invalid CVV format',
        'cvv_required': 'CVV is required',
        'card_brand_unsupported': 'Unsupported card brand',
        
        // Payment related
        'payment_create_success': 'Payment order created successfully',
        'payment_create_failed': 'Payment order creation failed',
        'payment_confirm_success': 'Payment confirmation successful',
        'payment_confirm_failed': 'Payment confirmation failed',
        'payment_cancel_success': 'Payment cancellation successful',
        'payment_cancel_failed': 'Payment cancellation failed',
        'payment_get_success': 'Get payment information successful',
        'payment_get_failed': 'Get payment information failed',
        'payment_list_success': 'Get payment list successful',
        'payment_list_failed': 'Get payment list failed',
        'payment_update_success': 'Payment status updated successfully',
        'payment_update_failed': 'Payment status update failed',
        'payment_not_found': 'Payment order not found',
        'payment_already_processed': 'Payment order already processed',
        'payment_amount_invalid': 'Invalid payment amount',
        'payment_amount_required': 'Payment amount is required',
        'payment_currency_invalid': 'Payment currency not supported',
        'payment_currency_required': 'Payment currency is required',
        'payment_method_required': 'Payment method is required',
        'payment_intent_required': 'Payment intent is required',
        'payment_intent_invalid': 'Invalid payment intent',
        'payment_intent_confirmation_failed': 'Payment intent confirmation failed',
        'stripe_customer_create_failed': 'Create Stripe customer failed',
        'stripe_payment_intent_create_failed': 'Create Stripe payment intent failed',
        'stripe_payment_intent_confirm_failed': 'Confirm Stripe payment intent failed',
        'stripe_webhook_verification_failed': 'Stripe webhook verification failed',
        'stripe_webhook_processed': 'Stripe webhook processed successfully',
        'stripe_webhook_failed': 'Stripe webhook processing failed',
        'verify_stripe_payment_success': 'Stripe payment verification successful',
        'verify_stripe_payment_failed': 'Stripe payment verification failed',
        'payment_not_succeeded': 'Payment not succeeded',
        'stripe_payment_not_succeeded': 'Stripe payment not succeeded',
        'fulfill_order_success': 'Order fulfillment successful',
        'fulfill_order_failed': 'Order fulfillment failed',
        'order_id_required': 'Order ID is required'
      }
    };
  }

  /**
   * 检测请求的语言
   * @param {Object} req - Express请求对象
   * @returns {string} 语言代码
   */
  detectLanguage(req) {
    const acceptLanguage = req.headers['accept-language'];
    
    if (!acceptLanguage) {
      return DEFAULT_LANGUAGE;
    }

    // 解析Accept-Language头
    const languages = acceptLanguage.split(',').map(lang => {
      const [code, quality = '1'] = lang.trim().split(';q=');
      return { code, quality: parseFloat(quality) };
    });

    // 按质量排序
    languages.sort((a, b) => b.quality - a.quality);

    // 查找支持的语言
    for (const lang of languages) {
      const code = lang.code;
      
      // 精确匹配
      if (SUPPORTED_LANGUAGES[code]) {
        return code;
      }
      
      // 语言代码匹配（如zh匹配zh-CN）
      const baseCode = code.split('-')[0];
      if (baseCode === 'zh') {
        // 默认返回简体中文
        return 'zh-CN';
      }
    }

    return DEFAULT_LANGUAGE;
  }

  /**
   * 获取翻译文本
   * @param {string} key - 翻译键
   * @param {string} language - 语言代码
   * @returns {string} 翻译后的文本
   */
  getText(key, language = DEFAULT_LANGUAGE) {
    const lang = SUPPORTED_LANGUAGES[language] ? language : DEFAULT_LANGUAGE;
    return this.translations[lang][key] || this.translations[DEFAULT_LANGUAGE][key] || key;
  }

  /**
   * 格式化响应消息
   * @param {string} key - 翻译键
   * @param {string} language - 语言代码
   * @returns {Object} 格式化的响应对象
   */
  formatResponse(key, language = DEFAULT_LANGUAGE) {
    return {
      success: key.includes('success') || key.includes('verified'),
      message: this.getText(key, language)
    };
  }

  /**
   * 创建国际化响应
   * @param {boolean} success - 是否成功
   * @param {string} key - 翻译键
   * @param {Object} data - 响应数据
   * @param {string} language - 语言代码
   * @returns {Object} 国际化响应对象
   */
  createResponse(success, key, data = null, language = DEFAULT_LANGUAGE) {
    const response = {
      success,
      message: this.getText(key, language)
    };

    if (data !== null) {
      response.data = data;
    }

    return response;
  }
}

module.exports = I18nHelper; 