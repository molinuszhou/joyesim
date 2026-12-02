const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { executeQuery } = require('../config/database');
const UserService = require('../services/UserService');
const EmailServiceImpl = require('./EmailServiceImpl');
const { JWT_SECRET, APPLE_CLIENT_ID } = require('../config/other');
const appleAuthService = require('../services/AppleAuthService');
const { getLogger } = require('../config/logger');
/**
 * 用户服务实现类
 * 实现用户相关的业务逻辑
 */
class UserServiceImpl extends UserService {
  constructor() {
    super();
    this.logger = getLogger('user-service');
    this.emailService = new EmailServiceImpl();
  }
  
  /**
   * 根据用户ID获取用户信息
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 用户信息
   */
  async getUserById(userId) {
    try {
      const query = 'SELECT id, username, phone, email, register_type, user_uuid, is_admin, status, created_at, updated_at, apple_user_id, apple_email, apple_email_verified FROM users WHERE id = ? AND status = 1';
      const result = await executeQuery(query, [userId]);
      
      if (result.length > 0) {
        return {
          success: true,
          message: 'user_profile_success',
          data: result[0]
        };
      } else {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取用户信息失败:', error);
      return {
        success: false,
        message: 'user_info_get_failed',
        data: null
      };
    }
  }

  async getUserDataById(userId) {
    try {
      const query = 'SELECT id, username, phone, email, register_type, user_uuid, is_admin, status, created_at, updated_at, apple_user_id, apple_email, apple_email_verified FROM users WHERE id = ? AND status = 1';
      const result = await executeQuery(query, [userId]);
      
      if (result.length > 0) {
        return result[0];
      } else {
        return null;
      }
    } catch (error) {
      this.logger.error('获取用户信息失败:', error);
      return null;
    }
  }

  /**
   * 获取所有用户列表
   * @returns {Promise<Object>} 用户列表
   */
  async getAllUsers() {
    try {
      const query = 'SELECT id, username, phone, email, register_type, user_uuid, is_admin, status, created_at, updated_at FROM users WHERE status = 1';
      const result = await executeQuery(query);
      
      return {
        success: true,
        message: 'user_profile_success',
        data: result
      };
    } catch (error) {
      this.logger.error('获取用户列表失败:', error);
      return {
        success: false,
        message: 'user_list_get_failed',
        data: null
      };
    }
  }

  /**
   * 注册新用户
   * @param {Object} userData - 用户数据
   * @returns {Promise<Object>} 注册的用户信息
   */
  async createUser(userData) {
    try {
      const { username, password, phone, email, register_type, verification_code } = userData;
      
      // 验证注册方式
      if (register_type === 'phone' && !phone) {
        return {
          success: false,
          message: 'phone_required',
          data: null
        };
      }
      if (register_type === 'email' && !email) {
        return {
          success: false,
          message: 'email_required',
          data: null
        };
      }

      // 如果是邮箱注册，验证验证码
      if (register_type === 'email') {
        if (!verification_code) {
          return {
            success: false,
            message: 'verification_code_required',
            data: null
          };
        }
        
        const isValidCode = await this.verifyEmailCode(email, verification_code);
        if (!isValidCode) {
          return {
            success: false,
            message: 'verification_code_error',
            data: null
          };
        }
      }

      // 检查手机号是否已存在
      if (phone) {
        const existingPhone = await this.getUserByPhone(phone);
        if (existingPhone) {
          return {
            success: false,
            message: 'phone_already_exists',
            data: null
          };
        }
      }

      // 检查邮箱是否已存在
      if (email) {
        const existingEmail = await this.getUserByEmail(email);
        if (existingEmail) {
          return {
            success: false,
            message: 'email_already_exists',
            data: null
          };
        }
      }

      // 加密密码
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // 生成用户UUID
      const userUuid = this.generateUserUuid();

      // 生成JWT token
      const token = this.generateJwtToken({ username, userUuid });

      const query = `
        INSERT INTO users (username, phone, email, password, register_type, user_uuid, token) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      const params = [username, phone, email, hashedPassword, register_type, userUuid, token];

      const result = await executeQuery(query, params);
      
      // 返回用户信息（不包含密码）
      return {
        success: true,
        message: 'user_register_success',
        data: {
          id: result.insertId,
          username,
          phone,
          email,
          register_type,
          user_uuid: userUuid,
          token
        }
      };
    } catch (error) {
      this.logger.error('创建用户失败:', error);
      return {
        success: false,
        message: 'user_create_failed',
        data: null
      };
    }
  }

  /**
   * 更新用户信息
   * @param {number} userId - 用户ID
   * @param {Object} userData - 更新的用户数据
   * @returns {Promise<Object>} 更新后的用户信息
   */
  async updateUser(userData) {
    try {
      const { username, phone, email, userId } = userData;
      
      // 检查用户名是否已被其他用户使用
      if (username) {
        const existingUser = await this.getUserByUsername(username);
        if (existingUser && existingUser.id !== userId) {
          return {
            success: false,
            message: 'username_already_exists',
            data: null
          };
        }
      }

      // 检查手机号是否已被其他用户使用
      if (phone) {
        const existingPhone = await this.getUserByPhone(phone);
        if (existingPhone && existingPhone.id !== userId) {
          return {
            success: false,
            message: 'phone_already_exists',
            data: null
          };
        }
      }

      // 检查邮箱是否已被其他用户使用
      if (email) {
        const existingEmail = await this.getUserByEmail(email);
        if (existingEmail && existingEmail.id !== userId) {
          return {
            success: false,
            message: 'email_already_exists',
            data: null
          };
        }
      }

      const updateFields = [];
      const params = [];

      if (username) {
        updateFields.push('username = ?');
        params.push(username);
      }
      if (phone) {
        updateFields.push('phone = ?');
        params.push(phone);
      }
      if (email) {
        updateFields.push('email = ?');
        params.push(email);
      }

      if (updateFields.length === 0) {
        return {
          success: false,
          message: 'no_fields_to_update',
          data: null
        };
      }

      params.push(userId);
      const query = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
      
      await executeQuery(query, params);
      
      const updatedUser = await this.getUserDataById(userId);

      return {
        success: true,
        message: 'user_update_success',
        data: updatedUser
      };
    } catch (error) {
      this.logger.error('更新用户信息失败:', error);
      return {
        success: false,
        message: 'user_update_failed',
        data: null
      };
    }
  }

  /**
   * 删除用户
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteUser(userId) {
    try {
      const query = 'UPDATE users SET status = 0 WHERE id = ?';
      const result = await executeQuery(query, [userId]);
      
      if (result.affectedRows > 0) {
        return {
          success: true,
          message: 'user_delete_success',
          data: null
        };
      } else {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('删除用户失败:', error);
      return {
        success: false,
        message: 'user_delete_failed',
        data: null
      };
    }
  }

  /**
   * 根据用户名查找用户
   * @param {string} username - 用户名
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByUsername(username) {
    try {
      const query = 'SELECT * FROM users WHERE username = ? AND status = 1';
      const result = await executeQuery(query, [username]);
      return result.length > 0 ? result[0] : null;
    } catch (error) {
      this.logger.error('根据用户名查找用户失败:', error);
      return null;
    }
  }

  /**
   * 根据手机号查找用户
   * @param {string} phone - 手机号
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByPhone(phone) {
    try {
      const query = 'SELECT * FROM users WHERE phone = ? AND status = 1';
      const result = await executeQuery(query, [phone]);
      return result.length > 0 ? result[0] : null;
    } catch (error) {
      this.logger.error('根据手机号查找用户失败:', error);
      return null;
    }
  }

  /**
   * 根据邮箱查找用户
   * @param {string} email - 邮箱
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByEmail(email) {
    try {
      const query = 'SELECT * FROM users WHERE email = ? AND status = 1';
      const result = await executeQuery(query, [email]);
      return result.length > 0 ? result[0] : null;
    } catch (error) {
      this.logger.error('根据邮箱查找用户失败:', error);
      return null;
    }
  }

  /**
   * 根据UUID查找用户
   * @param {string} userUuid - 用户UUID
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByUuid(userUuid) {
    try {
      const query = 'SELECT * FROM users WHERE user_uuid = ? AND status = 1';
      const result = await executeQuery(query, [userUuid]);
      
      if (result.length > 0) {
        return {
          success: true,
          message: 'user_profile_success',
          data: result[0]
        };
      } else {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('根据UUID查找用户失败:', error);
      return {
        success: false,
        message: 'user_search_failed',
        data: null
      };
    }
  }

  /**
   * 验证用户密码
   * @param {string} password - 明文密码
   * @param {string} hashedPassword - 加密后的密码
   * @returns {Promise<boolean>} 验证结果
   */
  async validatePassword(password, hashedPassword) {
    try {
      return await bcrypt.compare(password, hashedPassword);
    } catch (error) {
      this.logger.error('密码验证失败:', error);
      return false;
    }
  }

  /**
   * 用户登录
   * @param {string} identifier - 用户名/手机号/邮箱
   * @param {string} password - 密码
   * @returns {Promise<Object>} 登录结果
   */
  async login(identifier, password) {
    try {
      // 尝试通过用户名、手机号或邮箱查找用户
      let user = await this.getUserByUsername(identifier);
      
      if (!user) {
        user = await this.getUserByPhone(identifier);
      }
      
      if (!user) {
        user = await this.getUserByEmail(identifier);
      }

      if (!user) {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }

      // 验证密码
      const isValidPassword = await this.validatePassword(password, user.password);
      if (!isValidPassword) {
        return {
          success: false,
          message: 'password_incorrect',
          data: null
        };
      }

      // 生成新的JWT token
      const token = this.generateJwtToken({
        id: user.id,
        username: user.username,
        userUuid: user.user_uuid
      });

      // 更新用户token
      await this.updateToken(user.user_uuid, token);

      // 返回用户信息（不包含密码）
      const { password: _, ...userInfo } = user;
      return {
        success: true,
        message: 'user_login_success',
        data: {
          ...userInfo,
          token
        }
      };
    } catch (error) {
      this.logger.error('用户登录失败:', error);
      return {
        success: false,
        message: 'user_login_failed',
        data: null
      };
    }
  }

  /**
   * 更新用户token
   * @param {number} userId - 用户ID
   * @param {string} token - 新token
   * @returns {Promise<boolean>} 更新结果
   */
  async updateToken(uuid, token) {
    try {
      const query = 'UPDATE users SET token = ? WHERE user_uuid = ?';
      const result = await executeQuery(query, [token, uuid]);
      return result.affectedRows > 0;
    } catch (error) {
      this.logger.error('更新用户token失败:', error);
      throw new Error('更新token失败');
    }
  }

  /**
   * 清除用户token
   * @param {number} userId - 用户ID
   * @returns {Promise<boolean>} 清除结果
   */
  async clearToken(userId) {
    try {
      const query = 'UPDATE users SET token = NULL WHERE id = ?';
      const result = await executeQuery(query, [userId]);
      return result.affectedRows > 0;
    } catch (error) {
      this.logger.error('清除用户token失败:', error);
      throw new Error('清除token失败');
    }
  }

  /**
   * 验证token
   * @param {string} token - 用户token
   * @returns {Promise<Object>} 用户信息
   */
  async validateToken(token) {
    try {
      const query = 'SELECT * FROM users WHERE token = ? AND status = 1';
      const result = await executeQuery(query, [token]);
      return result.length > 0 ? result[0] : null;
    } catch (error) {
      this.logger.error('验证token失败:', error);
      throw new Error('验证token失败');
    }
  }

  /**
   * 生成用户UUID
   * @returns {string} 用户UUID
   */
  generateUserUuid() {
    return uuidv4();
  }

  /**
   * 生成JWT token
   * @param {Object} userData - 用户数据
   * @returns {string} JWT token
   */
  generateJwtToken(userData) {
    const secret = JWT_SECRET;
    const expiresIn = '24h';
    return jwt.sign(userData, secret, { expiresIn });
  }

  async loginWithApple(appleUserInfo) {
    try {
      const { openId, identityToken, fullName, email, authorizationCode } = appleUserInfo;
      
      if (!openId || !identityToken) {
        return {
          success: false,
          message: 'apple_login_data_invalid',
          data: null
        };
      }
      
      const verifyResult = await appleAuthService.verifyAppleLogin(identityToken, APPLE_CLIENT_ID);
      if (!verifyResult.success) {
        return {
          success: false,
          message: 'apple_token_verify_failed',
          data: null
        };
      }

      const verifiedData = verifyResult.data;
      if (verifiedData.sub !== openId) {
        return {
          success: false,
          message: 'apple_user_id_mismatch',
          data: null
        };
      }

      let user = await this.getUserByAppleId(openId);
      
      if (!user) {
        const appleEmail = email || verifiedData.email || null;
        const appleEmailVerified = verifiedData.email_verified || false;
        
        let username = `apple_${openId.substring(0, 8)}`;
        if (fullName && (fullName.givenName || fullName.familyName)) {
          const nameParts = [];
          if (fullName.givenName) nameParts.push(fullName.givenName);
          if (fullName.familyName) nameParts.push(fullName.familyName);
          if (nameParts.length > 0) {
            username = nameParts.join('_').toLowerCase().replace(/[^a-z0-9_]/g, '');
          }
        }
        
        if (appleEmail) {
          const existingEmail = await this.getUserByEmail(appleEmail);
          if (existingEmail) {
            return {
              success: false,
              message: 'email_already_exists',
              data: null
            };
          }
        }

        let finalUsername = username;
        let counter = 1;
        while (await this.getUserByUsername(finalUsername)) {
          finalUsername = `${username}_${counter}`;
          counter++;
        }

        const userUuid = this.generateUserUuid();
        const token = this.generateJwtToken({
          id: null,
          username: finalUsername,
          userUuid: userUuid
        });

        const query = `
          INSERT INTO users (username, email, password, register_type, user_uuid, token, apple_user_id, apple_email, apple_email_verified) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [finalUsername, appleEmail, null, 'apple', userUuid, token, openId, appleEmail, appleEmailVerified ? 1 : 0];

        const result = await executeQuery(query, params);
        
        user = await this.getUserById(result.insertId);
        
        const newToken = this.generateJwtToken({
          id: user.id,
          username: user.username,
          userUuid: user.user_uuid
        });
        
        await this.updateToken(user.user_uuid, newToken);
        
        const { password: _, ...userInfo } = user;
        return {
          success: true,
          message: 'apple_login_success',
          data: {
            ...userInfo,
            token: newToken
          }
        };
      } else {
        if (email || verifiedData.email) {
          const appleEmail = email || verifiedData.email;
          const appleEmailVerified = verifiedData.email_verified || false;
          
          if (appleEmail && appleEmail !== user.apple_email) {
            await executeQuery(
              'UPDATE users SET apple_email = ?, apple_email_verified = ? WHERE id = ?',
              [appleEmail, appleEmailVerified ? 1 : 0, user.id]
            );
          }
        }

        const token = this.generateJwtToken({
          id: user.id,
          username: user.username,
          userUuid: user.user_uuid
        });

        await this.updateToken(user.user_uuid, token);

        const { password: _, ...userInfo } = user;
        return {
          success: true,
          message: 'apple_login_success',
          data: {
            ...userInfo,
            token
          }
        };
      }
    } catch (error) {
      this.logger.error('Apple登录失败:', error);
      return {
        success: false,
        message: 'apple_login_failed',
        data: null
      };
    }
  }

  async getUserByAppleId(appleUserId) {
    try {
      const query = 'SELECT id, username, phone, email, register_type, user_uuid, is_admin, status, created_at, updated_at, apple_user_id, apple_email, apple_email_verified FROM users WHERE apple_user_id = ? AND status = 1';
      const rows = await executeQuery(query, [appleUserId]);
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      this.logger.error('根据Apple ID查询用户失败:', error);
      return null;
    }
  }

  /**
   * 发送邮箱验证码
   * @param {string} email - 邮箱地址
   * @param {string} language - 语言代码
   * @returns {Promise<Object>} 发送结果
   */
  async sendEmailVerificationCode(email, language = 'zh-CN') {
    try {
      // 验证邮箱格式
      if (!this.emailService.validateEmail(email)) {
        return {
          success: false,
          message: 'email_format_invalid',
          data: null
        };
      }

      // 检查邮箱是否已被注册
      const existingUser = await this.getUserByEmail(email);
      if (existingUser) {
        return {
          success: false,
          message: 'email_already_registered',
          data: null
        };
      }

      // 生成验证码
      const code = this.emailService.generateVerificationCode();

      // 发送验证码邮件
      const sent = await this.emailService.sendVerificationCode(email, code, 'register', language);
      if (!sent) {
        return {
          success: false,
          message: 'verification_code_send_failed',
          data: null
        };
      }
      // 保存验证码到数据库
      const saved = await this.emailService.saveVerificationCode(email, code, 'register');
      if (!saved) {
        return {
          success: false,
          message: 'verification_code_save_failed',
          data: null
        };
      }
      return {
        success: true,
        message: 'verification_code_sent',
        data: null
      };
    } catch (error) {
      this.logger.error('发送邮箱验证码失败:', error);
      return {
        success: false,
        message: 'verification_code_failed',
        data: null
      };
    }
  }

  /**
   * 验证邮箱验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyEmailCode(email, code) {
    try {
      return await this.emailService.verifyCode(email, code, 'register');
    } catch (error) {
      this.logger.error('验证邮箱验证码失败:', error);
      throw error;
    }
  }

  /**
   * 发送重置密码验证码
   * @param {string} email - 邮箱地址
   * @param {string} language - 语言代码
   * @returns {Promise<Object>} 发送结果
   */
  async sendResetPasswordCode(email, language = 'zh-CN') {
    try {
      // 验证邮箱格式
      if (!this.emailService.validateEmail(email)) {
        return {
          success: false,
          message: 'email_format_invalid',
          data: null
        };
      }

      // 检查邮箱是否存在
      const existingUser = await this.getUserByEmail(email);
      if (!existingUser) {
        return {
          success: false,
          message: 'email_not_registered',
          data: null
        };
      }

      // 生成验证码
      const code = this.emailService.generateVerificationCode();

      // 保存验证码到数据库
      const saved = await this.emailService.saveVerificationCode(email, code, 'reset_password');
      if (!saved) {
        return {
          success: false,
          message: 'verification_code_save_failed',
          data: null
        };
      }

      // 发送验证码邮件
      const sent = await this.emailService.sendVerificationCode(email, code, 'reset_password', language);
      if (!sent) {
        return {
          success: false,
          message: 'verification_code_send_failed',
          data: null
        };
      }

      return {
        success: true,
        message: 'verification_code_sent',
        data: null
      };
    } catch (error) {
      this.logger.error('发送重置密码验证码失败:', error);
      return {
        success: false,
        message: 'verification_code_failed',
        data: null
      };
    }
  }

  /**
   * 验证重置密码验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyResetPasswordCode(email, code) {
    try {
      return await this.emailService.verifyCode(email, code, 'reset_password');
    } catch (error) {
      this.logger.error('验证重置密码验证码失败:', error);
      throw error;
    }
  }
  /**
   * 重置密码
   * @param {string} email - 邮箱地址
   * @param {string} newPassword - 新密码
   * @returns {Promise<Object>} 重置结果
   */
  async resetPassword(email, newPassword) {
    try {
      // 检查用户是否存在
      const user = await this.getUserByEmail(email);
      if (!user) {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }

      // 加密新密码
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

      // 更新密码
      const query = 'UPDATE users SET password = ? WHERE email = ?';
      const result = await executeQuery(query, [hashedPassword, email]);

      if (result.affectedRows === 0) {
        return {
          success: false,
          message: 'password_update_failed',
          data: null
        };
      }

      return {
        success: true,
        message: 'password_reset_success',
        data: null
      };
    } catch (error) {
      this.logger.error('重置密码失败:', error);
      return {
        success: false,
        message: 'password_reset_failed',
        data: null
      };
    }
  }

  /**
   * 验证前端输入的验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型 (register|reset_password)
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyCode(email, code, type = 'register') {
    try {
      return await this.emailService.verifyCode(email, code, type);
    } catch (error) {
      this.logger.error('验证验证码失败:', error);
      throw error;
    }
  }

  async changePassword(userId, currentPassword, newPassword) {
    try {
      // 读取用户密码哈希
      const rows = await executeQuery('SELECT id, password FROM users WHERE id = ? AND status = 1', [userId]);
      if (!rows || rows.length === 0) {
        return { success: false, message: 'user_not_found', data: null };
      }
      const userRow = rows[0];

      // 校验当前密码
      const ok = await bcrypt.compare(currentPassword, userRow.password);
      if (!ok) {
        return { success: false, message: 'password_incorrect', data: null };
      }

      // 更新为新密码
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
      const result = await executeQuery('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);
      if (result.affectedRows === 0) {
        return { success: false, message: 'password_update_failed', data: null };
      }

      return { success: true, message: 'password_update_success', data: null };
    } catch (error) {
      this.logger.error('修改密码失败:', error);
      return { success: false, message: 'password_update_failed', data: null };
    }
  }

  async sendChangeEmailCode(userId, email) {
    try {
      // 校验当前邮箱是否匹配账号
      const user = await this.getUserDataById(userId);
      if (!user || user.email !== email) {
        return { success: false, message: 'email_not_match', data: null };
      }

      const code = this.emailService.generateVerificationCode();
      const type = 'change_email_old';
      const okMail = await this.emailService.sendVerificationCode(email, code, type);
      const okSave = await this.emailService.saveVerificationCode(email, code, type);
      if (!okMail || !okSave) {
        return { success: false, message: 'verification_code_send_failed', data: null };
      }
      return { success: true, message: 'verification_code_sent', data: null };
    } catch (e) {
      this.logger.error('发送修改邮箱验证码失败:', e);
      return { success: false, message: 'verification_code_send_failed', data: null };
    }
  }

  async verifyChangeEmailCode(userId, email, code) {
    try {
      const user = await this.getUserDataById(userId);
      if (!user || user.email !== email) {
        return { success: false, message: 'email_not_match', data: null };
      }
      const ok = await this.emailService.verifyCode(email, code, 'change_email_old');
      if (!ok) {
        return { success: false, message: 'verification_code_invalid', data: null };
      }
      return { success: true, message: 'verification_code_verified', data: null };
    } catch (e) {
      this.logger.error('校验修改邮箱验证码失败:', e);
      return { success: false, message: 'verification_code_failed', data: null };
    }
  }

  async sendNewEmailConfirmCode(userId, newEmail) {
    try {
      // 新邮箱不能被其他用户占用
      const existed = await this.getUserByEmail(newEmail);
      if (existed) {
        return { success: false, message: 'email_already_exists', data: null };
      }
      const code = this.emailService.generateVerificationCode();
      const type = 'change_email_new';
      const okMail = await this.emailService.sendVerificationCode(newEmail, code, type);
      const okSave = await this.emailService.saveVerificationCode(newEmail, code, type);
      if (!okMail || !okSave) {
        return { success: false, message: 'verification_code_send_failed', data: null };
      }
      return { success: true, message: 'verification_code_sent', data: null };
    } catch (e) {
      this.logger.error('发送新邮箱验证码失败:', e);
      return { success: false, message: 'verification_code_send_failed', data: null };
    }
  }

  async confirmAndUpdateEmail(userId, newEmail, code) {
    try {
      // 校验验证码
      const ok = await this.emailService.verifyCode(newEmail, code, 'change_email_new');
      if (!ok) {
        return { success: false, message: 'verification_code_invalid', data: null };
      }
      // 更新邮箱
      const result = await executeQuery('UPDATE users SET email = ? WHERE id = ?', [newEmail, userId]);
      if (result.affectedRows === 0) {
        return { success: false, message: 'user_update_failed', data: null };
      }
      // 获取更新后的用户信息
      const user = await this.getUserDataById(userId);
      return { success: true, message: 'user_update_success', data: user };
    } catch (e) {
      this.logger.error('确认并更新邮箱失败:', e);
      return { success: false, message: 'user_update_failed', data: null };
    }
  }

  /**
   * 发送用户注销验证码
   * @param {string} email - 邮箱地址
   * @param {string} language - 语言代码
   * @returns {Promise<Object>} 发送结果
   */
  async sendAccountDeletionCode(email, language = 'zh-CN') {
    try {
      // 验证邮箱格式
      if (!this.emailService.validateEmail(email)) {
        return {
          success: false,
          message: 'email_format_invalid',
          data: null
        };
      }

      // 检查邮箱是否存在
      const existingUser = await this.getUserByEmail(email);
      if (!existingUser) {
        return {
          success: false,
          message: 'email_not_registered',
          data: null
        };
      }

      // 生成验证码
      const code = this.emailService.generateVerificationCode();

      // 保存验证码到数据库
      const saved = await this.emailService.saveVerificationCode(email, code, 'account_deletion');
      if (!saved) {
        return {
          success: false,
          message: 'verification_code_save_failed',
          data: null
        };
      }

      // 发送验证码邮件
      const sent = await this.emailService.sendVerificationCode(email, code, 'account_deletion', language);
      if (!sent) {
        return {
          success: false,
          message: 'verification_code_send_failed',
          data: null
        };
      }

      return {
        success: true,
        message: 'account_deletion_code_sent',
        data: null
      };
    } catch (error) {
      this.logger.error('发送用户注销验证码失败:', error);
      return {
        success: false,
        message: 'verification_code_failed',
        data: null
      };
    }
  }


  /**
   * 执行用户注销（删除用户及其相关数据）
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @returns {Promise<Object>} 注销结果
   */
  async deleteAccount(email, code) {
    try {
      // 验证邮箱格式
      if (!this.emailService.validateEmail(email)) {
        return {
          success: false,
          message: 'email_format_invalid',
          data: null
        };
      }

      // 检查用户是否存在
      const user = await this.getUserByEmail(email);
      if (!user) {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }

      // 验证验证码
      const isValidCode = await this.emailService.verifyCode(email, code, 'account_deletion');
      if (!isValidCode) {
        return {
          success: false,
          message: 'verification_code_error',
          data: null
        };
      }

      // 开始事务处理
      const connection = await require('../config/database').getConnection();
      await connection.beginTransaction();

      try {
        // 删除用户相关的订单数据
        await connection.execute('DELETE FROM orders WHERE user_id = ?', [user.id]);
        
        // 删除用户相关的充值套餐数据
        await connection.execute('DELETE FROM sim_topups WHERE user_id = ?', [user.id]);
        
        // 删除orders表中关联的其他表数据
        

        // 删除用户账号
        const deleteResult = await connection.execute('DELETE FROM users WHERE id = ?', [user.id]);
        
        if (deleteResult.affectedRows === 0) {
          await connection.rollback();
          return {
            success: false,
            message: 'account_deletion_failed',
            data: null
          };
        }

        // 提交事务
        await connection.commit();
        
        return {
          success: true,
          message: 'account_deletion_success',
          data: null
        };
      } catch (error) {
        // 回滚事务
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      this.logger.error('用户注销失败:', error);
      return {
        success: false,
        message: 'account_deletion_failed',
        data: null
      };
    }
  }
}

module.exports = UserServiceImpl; 