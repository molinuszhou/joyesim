const nodemailer = require('nodemailer');
const { executeQuery } = require('../config/database');
const EmailService = require('../services/EmailService');
const { EmailConfig } = require('../config/email');
const { WECOM_SMTP_USER } = require('../config/constant');
const { getLogger } = require('../config/logger');

/**
 * 邮件服务实现类
 * 实现邮件相关的业务逻辑
 */
class EmailServiceImpl extends EmailService {
  constructor() {
    super();
    this.logger = getLogger('email-service');
    
    const defaultConfig = EmailConfig[EmailConfig.DEFAULT];
    this.emailUser = defaultConfig.SMTP_USER;
    
    this.transporter = nodemailer.createTransport({
      host: defaultConfig.SMTP_HOST,
      port: defaultConfig.SMTP_PORT,
      secure: defaultConfig.SECURE,
      auth: {
        user: defaultConfig.SMTP_USER,
        pass: defaultConfig.SMTP_PASS
      }
    });

    this.logger.info(`邮件服务已初始化，使用 ${EmailConfig.DEFAULT} 邮箱: ${this.emailUser}`);
    
    // 异步验证连接（不阻塞构造函数）
    this.verifyConnection().then(isConnected => {
      if (isConnected) {
        this.logger.info('邮件服务连接验证成功');
      } else {
        this.logger.warn('邮件服务连接验证失败，请检查配置');
      }
    }).catch(error => {
      this.logger.error('邮件服务连接验证出错:', error.message);
    });
  }

  /**
   * 验证邮件传输对象连接
   * @returns {Promise<boolean>} 连接结果
   */
  async verifyConnection() {
    try {
      await this.transporter.verify();
      this.logger.info('邮件服务连接验证成功');
      return true;
    } catch (error) {
      this.logger.error('邮件服务连接验证失败:', error);
      return false;
    }
  }

  /**
   * 发送验证码邮件
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型
   * @param {string} language - 语言代码
   * @returns {Promise<boolean>} 发送结果
   */
  async sendVerificationCode(email, code, type = 'register', language = 'zh-CN') {
    try {
      // 验证邮箱格式
      if (!this.validateEmail(email)) {
        this.logger.error('邮箱格式无效:', email);
        return false;
      }
      // 根据验证码类型和语言设置邮件主题和内容
      const emailContent = this.getEmailContent(type, language);
      const subject = emailContent.subject;
      const html = `
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
          <h2 style="color: #333; text-align: center;">${subject}</h2>
          ${emailContent.warningText}
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0; font-size: 16px; color: #666;">${emailContent.codeLabel}</p>
            <h1 style="margin: 10px 0; color: #007bff; font-size: 32px; text-align: center; letter-spacing: 5px;">${code}</h1>
            <p style="margin: 0; font-size: 14px; color: #999;">${emailContent.expiryText}</p>
          </div>
          <p style="color: #666; font-size: 14px; text-align: center;">
            ${emailContent.ignoreText}
          </p>
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            ${emailContent.senderText} ${this.emailUser}
          </p>
        </div>
      `;

      const mailOptions = {
        from: `"发件人" <${this.emailUser}>`,
        to: `"收件人" <${email}>`,
        subject: subject,
        html: html,
        priority: 'high'
      };

      const result = await this.transporter.sendMail(mailOptions);
      this.logger.info('验证码邮件发送成功:', {
        messageId: result.messageId,
        to: email,
        from: this.emailUser
      });
      this.logger.info('验证码邮件发送成功', { messageId: result.messageId, to: email });
      return true;
    } catch (error) {
      this.logger.error('发送验证码邮件失败:', {
        error: error.message,
        to: email,
        from: this.emailUser
      });
      this.logger.error('发送验证码邮件失败', { error: error.message, to: email });
      return false;
    }
  }

  /**
   * 发送通用邮件
   * @param {string} to - 收件人邮箱
   * @param {string} subject - 邮件主题
   * @param {string} html - 邮件HTML内容
   * @param {string} text - 邮件纯文本内容（可选）
   * @param {Array} attachments - 附件数组（可选）
   * @returns {Promise<boolean>} 发送结果
   */
  async sendEmail(to, subject, html, text = null, attachments = []) {
    try {
      // 验证邮箱格式
      if (!this.validateEmail(to)) {
        this.logger.warn('收件人邮箱格式无效:', to);
        return false;
      }

      const mailOptions = {
        from: `"发件人" <${this.emailUser}>`,
        to: `"收件人" <${to}>`,
        subject: subject,
        html: html,
        priority: 'high'
      };

      // 添加纯文本内容（如果提供）
      if (text) {
        mailOptions.text = text;
      }

      // 添加附件（如果提供）
      if (attachments && attachments.length > 0) {
        mailOptions.attachments = attachments;
      }

      const result = await this.transporter.sendMail(mailOptions);
      this.logger.info('邮件发送成功:', {
        messageId: result.messageId,
        to: to,
        from: this.emailUser,
        subject: subject
      });
      return true;
    } catch (error) {
      this.logger.error('邮件发送失败:', {
        error: error.message,
        to: to,
        from: this.emailUser,
        subject: subject
      });
      return false;
    }
  }

  /**
   * 发送 Webhook 通知邮件给管理员
   * @param {Object} webhookData - Webhook 数据（req.body）
   * @returns {Promise<boolean>} 发送结果
   */
  async sendWebhookNotification(webhookData) {
    try {
      if (!this.validateEmail(WECOM_SMTP_USER)) {
        this.logger.warn('管理员邮箱格式无效:', WECOM_SMTP_USER);
        return false;
      }

      const timestamp = new Date().toISOString();
      const subject = `Webhook 通知 - ${timestamp}`;
      const html = `
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
          <h2 style="color: #333; text-align: center;">Webhook 通知</h2>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0; font-size: 16px; color: #666;">收到新的 Webhook 请求</p>
            <p style="margin: 10px 0; font-size: 14px; color: #999;">时间: ${timestamp}</p>
            <p style="margin: 10px 0; font-size: 14px; color: #999;">详细信息请查看附件 JSON 文件</p>
          </div>
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            此邮件由系统自动发送，请勿回复
          </p>
        </div>
      `;

      const jsonContent = JSON.stringify(webhookData, null, 2);
      const attachments = [
        {
          filename: `webhook-payload-${timestamp.replace(/[:.]/g, '-')}.json`,
          content: jsonContent,
          contentType: 'application/json'
        }
      ];

      return await this.sendEmail(WECOM_SMTP_USER, subject, html, null, attachments);
    } catch (error) {
      this.logger.error('发送 Webhook 通知邮件失败:', {
        error: error.message,
        to: WECOM_SMTP_USER
      });
      return false;
    }
  }

  /**
   * 发送批量邮件
   * @param {Array} recipients - 收件人数组，每个元素包含email和可选的name
   * @param {string} subject - 邮件主题
   * @param {string} html - 邮件HTML内容
   * @param {string} text - 邮件纯文本内容（可选）
   * @returns {Promise<Array>} 发送结果数组
   */
  async sendBulkEmail(recipients, subject, html, text = null) {
    const results = [];
    
    for (const recipient of recipients) {
      const email = typeof recipient === 'string' ? recipient : recipient.email;
      const result = await this.sendEmail(email, subject, html, text);
      results.push({
        email: email,
        success: result
      });
      
      // 添加延迟避免被邮件服务器限制
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    return results;
  }

  /**
   * 生成验证码
   * @param {number} length - 验证码长度
   * @returns {string} 验证码
   */
  generateVerificationCode(length = 6) {
    const digits = '0123456789';
    let code = '';
    for (let i = 0; i < length; i++) {
      code += digits[Math.floor(Math.random() * digits.length)];
    }
    return code;
  }

  /**
   * 验证邮箱格式
   * @param {string} email - 邮箱地址
   * @returns {boolean} 验证结果
   */
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * 保存验证码到数据库
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型
   * @returns {Promise<boolean>} 保存结果
   */
  async saveVerificationCode(email, code, type = 'register') {
    try {
      // 设置过期时间为10分钟后
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      
      const query = `
        INSERT INTO email_verification_codes (email, code, type, expires_at) 
        VALUES (?, ?, ?, ?)
      `;
      
      await executeQuery(query, [email, code, type, expiresAt]);
      return true;
    } catch (error) {
      this.logger.error('保存验证码失败:', error);
      return false;
    }
  }

  /**
   * 验证邮箱验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyCode(email, code, type = 'register') {
    try {
      const query = `
        SELECT * FROM email_verification_codes 
        WHERE email = ? AND code = ? AND type = ? AND is_used = 0 AND expires_at > NOW()
        ORDER BY created_at DESC LIMIT 1
      `;
      
      const result = await executeQuery(query, [email, code, type]);
      
      if (result.length > 0) {
        // 标记验证码为已使用
        const updateQuery = 'UPDATE email_verification_codes SET is_used = 1 WHERE id = ?';
        await executeQuery(updateQuery, [result[0].id]);
        return true;
      }
      
      return false;
    } catch (error) {
      this.logger.error('验证邮箱验证码失败:', error);
      return false;
    }
  }

  /**
   * 清理过期的验证码
   * @returns {Promise<number>} 清理数量
   */
  async cleanExpiredCodes() {
    try {
      const query = 'DELETE FROM email_verification_codes WHERE expires_at < NOW()';
      const result = await executeQuery(query);
      return result.affectedRows;
    } catch (error) {
      this.logger.error('清理过期验证码失败:', error);
      return 0;
    }
  }

  /**
   * 获取邮件内容的国际化文本
   * @param {string} type - 验证码类型
   * @param {string} language - 语言代码
   * @returns {Object} 邮件内容对象
   */
  getEmailContent(type, language = 'zh-CN') {
    const content = {
      'zh-CN': {
        register: {
          subject: '用户注册验证码',
          codeLabel: '您的验证码是：',
          expiryText: '验证码有效期为10分钟，请尽快使用。',
          ignoreText: '如果这不是您的操作，请忽略此邮件。',
          senderText: '此邮件由',
          warningText: ''
        },
        change_email_old: {
          subject: '修改邮箱验证码',
          codeLabel: '您的验证码是：',
          expiryText: '验证码有效期为10分钟，请尽快使用。',
          ignoreText: '如果这不是您的操作，请忽略此邮件。',
          senderText: '此邮件由',
          warningText: ''
        },
        change_email_new: {
          subject: '修改邮箱验证码',
          codeLabel: '您的验证码是：',
          expiryText: '验证码有效期为10分钟，请尽快使用。',
          ignoreText: '如果这不是您的操作，请忽略此邮件。',
          senderText: '此邮件由',
          warningText: ''
        },
        account_deletion: {
          subject: '用户注销验证码',
          codeLabel: '您的验证码是：',
          expiryText: '验证码有效期为10分钟，请尽快使用。',
          ignoreText: '如果这不是您的操作，请忽略此邮件。',
          senderText: '此邮件由',
          warningText: '<p style="color: #dc3545; font-size: 14px; text-align: center; font-weight: bold; margin: 10px 0;">⚠️ 警告：此操作将永久删除您的账号及所有相关数据，请谨慎操作！</p>'
        },
        reset_password: {
          subject: '密码重置验证码',
          codeLabel: '您的验证码是：',
          expiryText: '验证码有效期为10分钟，请尽快使用。',
          ignoreText: '如果这不是您的操作，请忽略此邮件。',
          senderText: '此邮件由',
          warningText: ''
        }
      },
      'zh-TW': {
        register: {
          subject: '用戶註冊驗證碼',
          codeLabel: '您的驗證碼是：',
          expiryText: '驗證碼有效期為10分鐘，請盡快使用。',
          ignoreText: '如果這不是您的操作，請忽略此郵件。',
          senderText: '此郵件由',
          warningText: ''
        },
        change_email_old: {
          subject: '修改郵箱驗證碼',
          codeLabel: '您的驗證碼是：',
          expiryText: '驗證碼有效期為10分鐘，請盡快使用。',
          ignoreText: '如果這不是您的操作，請忽略此郵件。',
          senderText: '此郵件由',
          warningText: ''
        },
        change_email_new: {
          subject: '修改郵箱驗證碼',
          codeLabel: '您的驗證碼是：',
          expiryText: '驗證碼有效期為10分鐘，請盡快使用。',
          ignoreText: '如果這不是您的操作，請忽略此郵件。',
          senderText: '此郵件由',
          warningText: ''
        },
        account_deletion: {
          subject: '用戶註銷驗證碼',
          codeLabel: '您的驗證碼是：',
          expiryText: '驗證碼有效期為10分鐘，請盡快使用。',
          ignoreText: '如果這不是您的操作，請忽略此郵件。',
          senderText: '此郵件由',
          warningText: '<p style="color: #dc3545; font-size: 14px; text-align: center; font-weight: bold; margin: 10px 0;">⚠️ 警告：此操作將永久刪除您的賬號及所有相關數據，請謹慎操作！</p>'
        },
        reset_password: {
          subject: '密碼重置驗證碼',
          codeLabel: '您的驗證碼是：',
          expiryText: '驗證碼有效期為10分鐘，請盡快使用。',
          ignoreText: '如果這不是您的操作，請忽略此郵件。',
          senderText: '此郵件由',
          warningText: ''
        }
      },
      'en': {
        register: {
          subject: 'User Registration Verification Code',
          codeLabel: 'Your verification code is:',
          expiryText: 'The verification code is valid for 10 minutes, please use it as soon as possible.',
          ignoreText: 'If this is not your operation, please ignore this email.',
          senderText: 'This email is sent by',
          warningText: ''
        },
        change_email_old: {
          subject: 'Change Email Verification Code',
          codeLabel: 'Your verification code is:',
          expiryText: 'The verification code is valid for 10 minutes, please use it as soon as possible.',
          ignoreText: 'If this is not your operation, please ignore this email.',
          senderText: 'This email is sent by',
          warningText: ''
        },
        change_email_new: {
          subject: 'Change Email Verification Code',
          codeLabel: 'Your verification code is:',
          expiryText: 'The verification code is valid for 10 minutes, please use it as soon as possible.',
          ignoreText: 'If this is not your operation, please ignore this email.',
          senderText: 'This email is sent by',
          warningText: ''
        },
        account_deletion: {
          subject: 'Account Deletion Verification Code',
          codeLabel: 'Your verification code is:',
          expiryText: 'The verification code is valid for 10 minutes, please use it as soon as possible.',
          ignoreText: 'If this is not your operation, please ignore this email.',
          senderText: 'This email is sent by',
          warningText: '<p style="color: #dc3545; font-size: 14px; text-align: center; font-weight: bold; margin: 10px 0;">⚠️ Warning: This operation will permanently delete your account and all related data, please proceed with caution!</p>'
        },
        reset_password: {
          subject: 'Password Reset Verification Code',
          codeLabel: 'Your verification code is:',
          expiryText: 'The verification code is valid for 10 minutes, please use it as soon as possible.',
          ignoreText: 'If this is not your operation, please ignore this email.',
          senderText: 'This email is sent by',
          warningText: ''
        }
      }
    };

    // 获取指定语言和类型的内容，如果不存在则使用默认语言
    const langContent = content[language] || content['zh-CN'];
    const typeContent = langContent[type] || langContent['register'];
    
    return typeContent;
  }
}

// 使用示例：
/*
const emailService = new EmailServiceImpl();

// 1. 验证连接
await emailService.verifyConnection();

// 2. 发送验证码邮件
const code = emailService.generateVerificationCode();
await emailService.sendVerificationCode('user@example.com', code, 'register');

// 3. 发送通用邮件
await emailService.sendEmail(
  'user@example.com',
  '测试邮件',
  '<h1>这是一封测试邮件</h1><p>内容...</p>',
  '这是一封测试邮件\n内容...'
);

// 4. 发送批量邮件
const recipients = ['user1@qq.com', 'user2@gmail.com', 'user3@163.com'];
await emailService.sendBulkEmail(
  recipients,
  '批量通知',
  '<h1>批量通知</h1><p>这是批量发送的邮件...</p>'
);

// 5. 发送带附件的邮件
await emailService.sendEmail(
  'user@example.com',
  '带附件的邮件',
  '<h1>附件邮件</h1>',
  null,
  [
    {
      filename: 'test.txt',
      content: '这是附件内容'
    }
  ]
);
*/

module.exports = EmailServiceImpl; 