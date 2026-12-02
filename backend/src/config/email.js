/**
 * 邮件服务配置
 * 
 * 支持的邮件服务商配置：
 * - WECOM: 企业微信邮箱 (smtp.exmail.qq.com)
 * - QQ: QQ邮箱 (smtp.qq.com)
 * - WY: 网易邮箱 (smtp.163.com)
 * - GMAIL: Gmail邮箱 (smtp.gmail.com)
 * 
 * 配置说明：
 * - SMTP_HOST: SMTP服务器地址
 * - SMTP_PORT: SMTP服务器端口
 * - SMTP_USER: 邮箱用户名
 * - SMTP_PASS: 邮箱密码或授权码
 * - SECURE: 是否使用SSL/TLS加密连接
 * 
 * 使用说明：
 * 1. 将DEFAULT设置为要使用的邮件服务商（WECOM/QQ/WY/GMAIL）
 * 2. 填写对应服务商的SMTP_USER和SMTP_PASS
 * 3. 对于QQ邮箱和Gmail，需要使用授权码而不是登录密码
 * 4. 企业微信邮箱通常使用465端口和SSL加密
 */
const { WECOM_SMTP_USER, WECOM_SMTP_PASS } = require('./constant');

const EmailConfig = {
    // 企业微信邮箱配置
    WECOM: {
        SMTP_HOST: "smtp.exmail.qq.com",
        SMTP_PORT: 465,
        SMTP_USER: WECOM_SMTP_USER,
        SMTP_PASS: WECOM_SMTP_PASS,
        SECURE: true
    },
    // QQ邮箱配置（stmp_pass已正确配置）
    QQ: {
        SMTP_HOST: "smtp.qq.com",
        SMTP_PORT: 465,
        SMTP_USER: "1932701733@qq.com",
        SMTP_PASS: "xzchmcswamhzdhdj",
        SECURE: true
    },
    // 网易邮箱配置
    WY: {
        SMTP_HOST: "smtp.163.com",
        SMTP_PORT: 587,
        SMTP_USER: "1932701733@163.com",
        SMTP_PASS: "",
        SECURE: false
    },
    // Gmail配置
    GMAIL: {
        SMTP_HOST: "smtp.gmail.com",
        SMTP_PORT: 587,
        SMTP_USER: "your-gmail@gmail.com",
        SMTP_PASS: "your-app-password",
        SECURE: false
    },
    // 默认使用企业微信邮箱
    DEFAULT: "WECOM"
}

module.exports = { EmailConfig }