const express = require('express');
const UserControllerI18n = require('../controllers/UserControllerI18n');
const AuthMiddleware = require('../middleware/AuthMiddleware');
const { cacheMiddleware, invalidateCache } = require('../redis/RedisCache');

/**
 * 用户路由（国际化版本）
 * 处理用户相关的路由，支持多语言
 */
class UserRoutesI18n {
  constructor() {
    this.router = express.Router();
    this.userController = new UserControllerI18n();
    this.authMiddleware = new AuthMiddleware();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    // 公开路由
    this.router.post('/register', invalidateCache(['users:*']), (req, res, next) => this.userController.register(req, res, next));
    this.router.post('/login', invalidateCache(['users:sessions:*']), (req, res, next) => this.userController.login(req, res, next));
    this.router.post('/login/apple', invalidateCache(['users:sessions:*']), (req, res, next) => this.userController.loginWithApple(req, res, next));
    this.router.post('/send-verification-code', invalidateCache(['users:verification:*']), (req, res, next) => this.userController.sendEmailVerificationCode(req, res, next));
    this.router.post('/send-reset-password-code', invalidateCache(['users:verification:*']), (req, res, next) => this.userController.sendResetPasswordCode(req, res, next));
    this.router.post('/verify-code', invalidateCache(['users:verification:*']), (req, res, next) => this.userController.verifyCode(req, res, next));
    this.router.post('/reset-password', invalidateCache(['users:*']), (req, res, next) => this.userController.resetPassword(req, res, next));

    this.router.get('/profile', this.authMiddleware.authenticateToken.bind(this.authMiddleware), cacheMiddleware({ keyPrefix: 'users:profile', ttl: 20, varyByUser: true }), (req, res, next) => this.userController.getProfile(req, res, next));
    this.router.post('/profile', this.authMiddleware.authenticateToken.bind(this.authMiddleware), invalidateCache(['users:profile:*', 'users:all:*']), (req, res, next) => this.userController.updateUser(req, res, next));
    this.router.post('/logout', this.authMiddleware.authenticateToken.bind(this.authMiddleware), invalidateCache(['users:sessions:*', 'users:profile:*']), (req, res, next) => this.userController.logout(req, res, next));

    // 修改密码
    this.router.post('/change-password', this.authMiddleware.authenticateToken.bind(this.authMiddleware), invalidateCache(['users:profile:*']), (req, res, next) => this.userController.changePassword(req, res, next));

    this.router.get('/all', this.authMiddleware.authenticateToken.bind(this.authMiddleware), this.authMiddleware.requireAdmin.bind(this.authMiddleware), cacheMiddleware({ keyPrefix: 'users:all', ttl: 20, includeQuery: true }), (req, res, next) => this.userController.getAllUsers(req, res, next));
    this.router.delete('/:userId', this.authMiddleware.authenticateToken.bind(this.authMiddleware), this.authMiddleware.requireAdmin.bind(this.authMiddleware), invalidateCache(['users:*']), (req, res, next) => this.userController.deleteUser(req, res, next));

    this.router.get('/uuid/:uuid', this.authMiddleware.optionalAuth.bind(this.authMiddleware), cacheMiddleware({ keyPrefix: 'users:uuid', ttl: 30 }), (req, res, next) => this.userController.getUserByUuid(req, res, next));

    // 修改邮箱流程
    this.router.post('/email/change/send-old', this.authMiddleware.authenticateToken.bind(this.authMiddleware), invalidateCache(['users:verification:*']), (req, res, next) => this.userController.sendChangeEmailCode(req, res, next));
    this.router.post('/email/change/verify-old', this.authMiddleware.authenticateToken.bind(this.authMiddleware), invalidateCache(['users:verification:*']), (req, res, next) => this.userController.verifyChangeEmailCode(req, res, next));
    this.router.post('/email/change/send-new', this.authMiddleware.authenticateToken.bind(this.authMiddleware), invalidateCache(['users:verification:*']), (req, res, next) => this.userController.sendNewEmailConfirmCode(req, res, next));
    this.router.post('/email/change/confirm-new', this.authMiddleware.authenticateToken.bind(this.authMiddleware), invalidateCache(['users:*']), (req, res, next) => this.userController.confirmAndUpdateEmail(req, res, next));

    // 用户注销相关
    this.router.post('/send-account-deletion-code', invalidateCache(['users:verification:*']), (req, res, next) => this.userController.sendAccountDeletionCode(req, res, next));
    this.router.post('/delete-account', invalidateCache(['users:*']), (req, res, next) => this.userController.deleteAccount(req, res, next));
  }

  /**
   * 获取路由实例
   * @returns {Object} Express路由实例
   */
  getRouter() {
    return this.router;
  }
}

module.exports = UserRoutesI18n; 