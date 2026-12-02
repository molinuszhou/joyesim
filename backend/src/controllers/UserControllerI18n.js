const Joi = require('joi');
const UserServiceImpl = require('../servicesimpl/UserServiceImpl');
const { getLogger } = require('../config/logger');

/**
 * 用户控制器（国际化版本）
 * 处理用户相关的HTTP请求，支持多语言
 */
class UserControllerI18n {
  constructor() {
    this.logger = getLogger('user-controller');
    this.userService = new UserServiceImpl();
  }

  /**
   * 发送邮箱验证码
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async sendEmailVerificationCode(req, res, next) {
    try {
      const { email } = req.body;

      // 数据验证
      const emailSchema = Joi.object({
        email: Joi.string().email().required(),
      });

      const { error } = emailSchema.validate({ email });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 发送验证码
      const language = req.language || 'zh-CN';
      const result = await this.userService.sendEmailVerificationCode(email, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('发送邮箱验证码失败:', error);
      res.i18nError('verification_code_failed', 400);
    }
  }

  /**
   * 用户注册
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async register(req, res, next) {
    try {
      const { username, password, phone, email, register_type, verification_code } = req.body;

      // 数据验证
      const registerSchema = Joi.object({
        username: Joi.string().min(3).max(30).required(),
        password: Joi.string().min(6).required(),
        phone: Joi.string().pattern(/^1[3-9]\d{9}$/).optional(),
        email: Joi.string().email().optional(),
        register_type: Joi.string().valid('phone', 'email').required(),
        verification_code: Joi.string().length(6).optional(),
      });

      const { error } = registerSchema.validate({ username, password, phone, email, register_type, verification_code });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 验证注册方式与提供的信息匹配
      if (register_type === 'phone' && !phone) {
        return res.i18nError('phone_required', 400);
      }
      if (register_type === 'email' && !email) {
        return res.i18nError('email_required', 400);
      }

      // 邮箱注册必须提供验证码
      if (register_type === 'email' && !verification_code) {
        return res.i18nError('verification_code_required', 400);
      }

      // 调用服务层创建用户
      const result = await this.userService.createUser({ username, password, phone, email, register_type, verification_code });
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('用户注册失败:', error);
      res.i18nError('user_register_failed', 400);
    }
  }

  /**
   * 用户登录
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async login(req, res, next) {
    try {
      const { identifier, password } = req.body;

      // 数据验证
      const loginSchema = Joi.object({
        identifier: Joi.string().required(),
        password: Joi.string().min(6).required(),
      });

      const { error } = loginSchema.validate({ identifier, password });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 调用服务层进行登录
      const result = await this.userService.login(identifier, password);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 401);
      }
    } catch (error) {
      this.logger.error('用户登录失败:', error);
      res.i18nError('user_login_failed', 401);
    }
  }

  async loginWithApple(req, res, next) {
    try {
      const { userInfo } = req.body;

      if (!userInfo || !userInfo.openId || !userInfo.identityToken) {
        return res.i18nError('apple_login_data_required', 400);
      }

      const appleUserInfo = {
        openId: userInfo.openId,
        identityToken: userInfo.identityToken,
        fullName: userInfo.fullName || {},
        email: userInfo.email || null,
        authorizationCode: userInfo.authorizationCode || null,
        realUserStatus: userInfo.realUserStatus || 0
      };

      const result = await this.userService.loginWithApple(appleUserInfo);
      
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('Apple登录失败:', error);
      res.i18nError('apple_login_failed', 500);
    }
  }

  /**
   * 用户登出
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async logout(req, res, next) {
    try {
      const uuid = req.uuid;
      await this.userService.clearToken(uuid);
      
      res.i18nSuccess('user_logout_success');
    } catch (error) {
      this.logger.error('用户登出失败:', error);
      res.i18nError('user_logout_failed', 500);
    }
  }

  /**
   * 获取用户个人资料
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await this.userService.getUserById(userId);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        // 移除敏感信息
        const { password, ...userProfile } = result.data;
        return res.i18nSuccess(result.message, userProfile);
      } else {
        return res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('获取用户资料失败:', error);
      res.i18nError('server_error', 500);
    }
  }

  /**
   * 获取所有用户（管理员）
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getAllUsers(req, res, next) {
    try {
      const result = await this.userService.getAllUsers();
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        // 移除所有用户的密码信息
        const safeUsers = result.data.map(user => {
          const { password, ...safeUser } = user;
          return safeUser;
        });
        return res.i18nSuccess(result.message, safeUsers);
      } else {
        return res.i18nError(result.message, 500);
      }
    } catch (error) {
      this.logger.error('获取所有用户失败:', error);
      res.i18nError('server_error', 500);
    }
  }

  /**
   * 删除用户（管理员）
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async deleteUser(req, res, next) {
    try {
      const { userId } = req.params;
      
      const result = await this.userService.deleteUser(userId);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 404);
      }
    } catch (error) {
      this.logger.error('删除用户失败:', error);
      res.i18nError('user_delete_failed', 500);
    }
  }

  /**
   * 更新用户信息
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async updateUser(req, res, next) {
    try {
      const updateData = req.body;

      // 数据验证  usename phone email 可以不传递该字段
      const updateSchema = Joi.object();
      if(updateData.username){
        updateSchema.username = Joi.string().min(3).max(30).optional();
      }
      if(updateData.email){
        updateSchema.email = Joi.string().email().optional();
      }
      if(updateData.phone){
        updateSchema.phone = Joi.string().pattern(/^1[3-9]\d{9}$/).optional();
      }

      const { error } = updateSchema.validate(updateData);
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      const result = await this.userService.updateUser(updateData);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        // 移除敏感信息
        const { password, ...userProfile } = result.data;
        return res.i18nSuccess(result.message, userProfile);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      this.logger.error('更新用户信息失败:', error);
      res.i18nError('server_error', 500);
    }
  }

  /**
   * 根据UUID获取用户信息
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getUserByUuid(req, res, next) {
    try {
      const { uuid } = req.params;
      const result = await this.userService.getUserByUuid(uuid);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        // 移除敏感信息
        const { password, ...userProfile } = result.data;
        return res.i18nSuccess(result.message, userProfile);
      } else {
        return res.i18nError(result.message, 404);
      }
    } catch (error) {
      res.i18nError('server_error', 500);
    }
  }

  /**
   * 发送重置密码验证码
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async sendResetPasswordCode(req, res, next) {
    try {
      const { email } = req.body;

      // 数据验证
      const emailSchema = Joi.object({
        email: Joi.string().email().required(),
      });

      const { error } = emailSchema.validate({ email });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      const language = req.language || 'zh-CN';
      const result = await this.userService.sendResetPasswordCode(email, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      res.i18nError('verification_code_failed', 400);
    }
  }

  /**
   * 验证重置密码验证码
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async verifyCode(req, res, next) {
    try {
      const { email, verification_code } = req.body;

      // 数据验证
      const verifySchema = Joi.object({
        email: Joi.string().email().required(),
        verification_code: Joi.string().length(6).required(),
      });

      const { error } = verifySchema.validate({ email, verification_code });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      const isValid = await this.userService.verifyResetPasswordCode(email, verification_code);
      
      if (!isValid) {
        return res.i18nError('verification_code_invalid', 400);
      }

      res.i18nSuccess('verification_code_verified');
    } catch (error) {
      res.i18nError('verification_code_invalid', 400);
    }
  }

  /**
   * 重置密码
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async resetPassword(req, res, next) {
    try {
      const { email, code: verification_code, newPassword: new_password } = req.body;

      // 数据验证
      const resetSchema = Joi.object({
        email: Joi.string().email().required(),
        // verification_code: Joi.string().length(6).required(),
        new_password: Joi.string().min(6).required(),
      });

      const { error } = resetSchema.validate({ email, new_password });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // const result = await this.userService.resetPassword(email, verification_code, new_password);
      const result = await this.userService.resetPassword(email, new_password);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      res.i18nError('password_reset_failed', 400);
    }
  }

  /**
   * 修改密码
   * @param {Object} req
   * @param {Object} res
   */
  async changePassword(req, res, next) {
    try {
      const { userId, currentPassword, newPassword, confirmPassword } = req.body;

      // 校验参数
      const schema = Joi.object({
        userId: Joi.number().required(),
        currentPassword: Joi.string().min(6).required(),
        newPassword: Joi.string().min(6).required(),
        confirmPassword: Joi.string().valid(Joi.ref('newPassword')).required()
      });
      const { error } = schema.validate({ userId, currentPassword, newPassword, confirmPassword });
      if (error) {
        return res.i18nError('validation_error', 400);
      }
      if (currentPassword === newPassword) {
        return res.i18nError('new_password_same_as_old', 400); 
      }

      const result = await this.userService.changePassword(userId, currentPassword, newPassword);
      if (result.success) {
        return res.i18nSuccess(result.message, null);
      }
      return res.i18nError(result.message, 400);
    } catch (err) {
      return res.i18nError('password_update_failed', 500);
    }
  }

  /**
   * 第一步：发送旧邮箱验证码
   */
  async sendChangeEmailCode(req, res, next) {
    try {
      const { userId, email } = req.body;
      const schema = Joi.object({ userId: Joi.number().required(), email: Joi.string().email().required() });
      const { error } = schema.validate({ userId, email });
      if (error) return res.i18nError('validation_error', 400);
      const result = await this.userService.sendChangeEmailCode(userId, email);
      return result.success ? res.i18nSuccess(result.message, null) : res.i18nError(result.message, 400);
    } catch (e) {
      return res.i18nError('verification_code_send_failed', 500);
    }
  }

  /**
   * 第一步：验证旧邮箱验证码
   */
  async verifyChangeEmailCode(req, res, next) {
    try {
      const { userId, email, code } = req.body;
      const schema = Joi.object({ userId: Joi.number().required(), email: Joi.string().email().required(), code: Joi.string().required() });
      const { error } = schema.validate({ userId, email, code });
      if (error) return res.i18nError('validation_error', 400);
      const result = await this.userService.verifyChangeEmailCode(userId, email, code);
      return result.success ? res.i18nSuccess(result.message, null) : res.i18nError(result.message, 400);
    } catch (e) {
      return res.i18nError('verification_code_failed', 500);
    }
  }

  /**
   * 第二步：向新邮箱发送验证码
   */
  async sendNewEmailConfirmCode(req, res, next) {
    try {
      const { userId, newEmail } = req.body;
      const schema = Joi.object({ userId: Joi.number().required(), newEmail: Joi.string().email().required() });
      const { error } = schema.validate({ userId, newEmail });
      if (error) return res.i18nError('validation_error', 400);
      const result = await this.userService.sendNewEmailConfirmCode(userId, newEmail);
      return result.success ? res.i18nSuccess(result.message, null) : res.i18nError(result.message, 400);
    } catch (e) {
      return res.i18nError('verification_code_send_failed', 500);
    }
  }

  /**
   * 第二步：确认新邮箱并更新
   */
  async confirmAndUpdateEmail(req, res, next) {
    try {
      const { userId, newEmail, code } = req.body;
      const schema = Joi.object({ userId: Joi.number().required(), newEmail: Joi.string().email().required(), code: Joi.string().required() });
      const { error } = schema.validate({ userId, newEmail, code });
      if (error) return res.i18nError('validation_error', 400);
      const result = await this.userService.confirmAndUpdateEmail(userId, newEmail, code);
      return result.success ? res.i18nSuccess(result.message, result.data) : res.i18nError(result.message, 400);
    } catch (e) {
      return res.i18nError('user_update_failed', 500);
    }
  }

  /**
   * 发送用户注销验证码
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async sendAccountDeletionCode(req, res, next) {
    try {
      const { email } = req.body;
      const language = req.language || 'zh-CN'; // 从请求中获取语言信息

      // 数据验证
      const emailSchema = Joi.object({
        email: Joi.string().email().required(),
      });

      const { error } = emailSchema.validate({ email });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 发送注销验证码，传递语言参数
      const result = await this.userService.sendAccountDeletionCode(email, language);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      res.i18nError('verification_code_failed', 400);
    }
  }

  /**
   * 执行用户注销
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async deleteAccount(req, res, next) {
    try {
      const { email, code } = req.body;

      // 数据验证
      const deleteSchema = Joi.object({
        email: Joi.string().email().required(),
        code: Joi.string().length(6).required(),
      });

      const { error } = deleteSchema.validate({ email, code });
      if (error) {
        return res.i18nError('validation_error', 400);
      }

      // 执行用户注销
      const result = await this.userService.deleteAccount(email, code);
      
      // 根据服务层返回的结果进行国际化处理
      if (result.success) {
        return res.i18nSuccess(result.message, result.data);
      } else {
        return res.i18nError(result.message, 400);
      }
    } catch (error) {
      res.i18nError('account_deletion_failed', 500);
    }
  }
}

module.exports = UserControllerI18n; 