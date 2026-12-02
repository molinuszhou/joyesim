const Joi = require('joi');
const UserServiceImpl = require('../servicesimpl/UserServiceImpl');
const { getLogger } = require('../config/logger');

/**
 * 用户控制器
 * 处理用户相关的HTTP请求
 */
class UserController {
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
        return res.status(400).json({ 
          success: false,
          message: error.details[0].message 
        });
      }

      // 发送验证码
      await this.userService.sendEmailVerificationCode(email);
      
      res.json({
        success: true,
        message: '验证码已发送到您的邮箱，请注意查收'
      });
    } catch (error) {
      this.logger.error('发送邮箱验证码失败:', error);
      res.status(400).json({
        success: false,
        message: error.message || '发送验证码失败'
      });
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
        return res.status(400).json({ 
          success: false,
          message: error.details[0].message 
        });
      }

      // 验证注册方式与提供的信息匹配
      if (register_type === 'phone' && !phone) {
        return res.status(400).json({
          success: false,
          message: '手机号注册方式必须提供手机号'
        });
      }
      if (register_type === 'email' && !email) {
        return res.status(400).json({
          success: false,
          message: '邮箱注册方式必须提供邮箱'
        });
      }

      // 邮箱注册必须提供验证码
      if (register_type === 'email' && !verification_code) {
        return res.status(400).json({
          success: false,
          message: '邮箱注册需要提供验证码'
        });
      }

      // 调用服务层创建用户
      const user = await this.userService.createUser({ username, password, phone, email, register_type, verification_code });
      
      res.status(201).json({
        success: true,
        message: '用户注册成功',
        data: user
      });
    } catch (error) {
      this.logger.error('用户注册失败:', error);
      res.status(400).json({
        success: false,
        message: error.message || '用户注册失败'
      });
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
        return res.status(400).json({ 
          success: false,
          message: error.details[0].message 
        });
      }

      // 调用服务层进行登录
      const result = await this.userService.login(identifier, password);
      
      res.json({
        success: true,
        message: '登录成功',
        data: result
      });
    } catch (error) {
      this.logger.error('用户登录失败:', error);
      res.status(401).json({
        success: false,
        message: error.message || '登录失败'
      });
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
      const userId = req.user.id;
      await this.userService.clearToken(userId);
      
      res.json({
        success: true,
        message: '登出成功'
      });
    } catch (error) {
      this.logger.error('用户登出失败:', error);
      res.status(500).json({
        success: false,
        message: '登出失败'
      });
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
      const user = await this.userService.getUserById(userId);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      this.logger.error('获取用户资料失败:', error);
      res.status(500).json({
        success: false,
        message: '获取用户资料失败'
      });
    }
  }

  /**
   * 获取所有用户列表（仅管理员）
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async getAllUsers(req, res, next) {
    try {
      // 检查用户权限
      if (!req.user.is_admin) {
        return res.status(403).json({
          success: false,
          message: '权限不足，需要管理员权限'
        });
      }

      const users = await this.userService.getAllUsers();
      
      res.json({
        success: true,
        data: users
      });
    } catch (error) {
      this.logger.error('获取用户列表失败:', error);
      res.status(500).json({
        success: false,
        message: '获取用户列表失败'
      });
    }
  }

  /**
   * 删除用户（仅管理员）
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async deleteUser(req, res, next) {
    try {
      // 检查用户权限
      if (!req.user.is_admin) {
        return res.status(403).json({
          success: false,
          message: '权限不足，需要管理员权限'
        });
      }

      const { id } = req.body;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          message: '用户ID不能为空'
        });
      }

      const result = await this.userService.deleteUser(id);
      
      if (result) {
        res.json({
          success: true,
          message: '用户删除成功'
        });
      } else {
        res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }
    } catch (error) {
      this.logger.error('删除用户失败:', error);
      res.status(500).json({
        success: false,
        message: '删除用户失败'
      });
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
      const userId = req.user.id;
      const { username, phone, email } = req.body;

      // 数据验证
      const updateSchema = Joi.object({
        username: Joi.string().min(3).max(30).optional(),
        phone: Joi.string().pattern(/^1[3-9]\d{9}$/).optional(),
        email: Joi.string().email().optional(),
      });

      const { error } = updateSchema.validate({ username, phone, email });
      if (error) {
        return res.status(400).json({ 
          success: false,
          message: error.details[0].message 
        });
      }

      // 至少提供一个要更新的字段
      if (!username && !phone && !email) {
        return res.status(400).json({
          success: false,
          message: '至少需要提供一个要更新的字段'
        });
      }

      const updatedUser = await this.userService.updateUser(userId, { username, phone, email });
      
      res.json({
        success: true,
        message: '用户信息更新成功',
        data: updatedUser
      });
    } catch (error) {
      this.logger.error('更新用户信息失败:', error);
      res.status(400).json({
        success: false,
        message: error.message || '更新用户信息失败'
      });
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
      
      if (!uuid) {
        return res.status(400).json({
          success: false,
          message: '用户UUID不能为空'
        });
      }

      const user = await this.userService.getUserByUuid(uuid);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      this.logger.error('获取用户信息失败:', error);
      res.status(500).json({
        success: false,
        message: '获取用户信息失败'
      });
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
        return res.status(400).json({ 
          success: false,
          message: error.details[0].message 
        });
      }

      // 发送重置密码验证码
      await this.userService.sendResetPasswordCode(email);
      
      res.json({
        success: true,
        message: '重置密码验证码已发送到您的邮箱，请注意查收'
      });
    } catch (error) {
      this.logger.error('发送重置密码验证码失败:', error);
      res.status(400).json({
        success: false,
        message: error.message || '发送验证码失败'
      });
    }
  }

  /**
   * 验证验证码
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async verifyCode(req, res, next) {
    try {
      const { email, code, type = 'register' } = req.body;

      // 数据验证
      const verifySchema = Joi.object({
        email: Joi.string().email().required(),
        code: Joi.string().length(6).required(),
        type: Joi.string().valid('register', 'reset_password').optional(),
      });

      const { error } = verifySchema.validate({ email, code, type });
      if (error) {
        return res.status(400).json({ 
          success: false,
          message: error.details[0].message 
        });
      }

      // 验证验证码
      const isValid = await this.userService.verifyCode(email, code, type);
      
      if (isValid) {
        res.json({
          success: true,
          message: '验证码验证成功'
        });
      } else {
        res.status(400).json({
          success: false,
          message: '验证码错误或已过期'
        });
      }
    } catch (error) {
      this.logger.error('验证验证码失败:', error);
      res.status(400).json({
        success: false,
        message: error.message || '验证验证码失败'
      });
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
      const { email, code, newPassword } = req.body;

      // 数据验证
      const resetSchema = Joi.object({
        email: Joi.string().email().required(),
        code: Joi.string().length(6).required(),
        newPassword: Joi.string().min(6).required(),
      });

      const { error } = resetSchema.validate({ email, code, newPassword });
      if (error) {
        return res.status(400).json({ 
          success: false,
          message: error.details[0].message 
        });
      }

      // 重置密码
      await this.userService.resetPassword(email, code, newPassword);
      
      res.json({
        success: true,
        message: '密码重置成功'
      });
    } catch (error) {
      this.logger.error('重置密码失败:', error);
      res.status(400).json({
        success: false,
        message: error.message || '重置密码失败'
      });
    }
  }

}

module.exports = UserController; 