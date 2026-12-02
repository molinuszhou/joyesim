// 认证相关API服务
import { post, get, put, del } from './request.js'
import { t } from '../utils/i18n.js'

// Token存储键名
const TOKEN_KEY = 'user_token'
const USER_INFO_KEY = 'user_info'

/**
 * 保存token到本地存储
 * @param {string} token - 用户token
 */
export const saveToken = (token) => {
  try {
    uni.setStorageSync(TOKEN_KEY, token)
  } catch (error) {
    console.error(t('auth.saveTokenFailed'), error)
  }
}

/**
 * 获取本地存储的token
 * @returns {string|null} - 用户token
 */
export const getToken = () => {
  try {
    return uni.getStorageSync(TOKEN_KEY) || null
  } catch (error) {
    console.error(t('auth.getTokenFailed'), error)
    return null
  }
}

/**
 * 清除本地存储的token
 */
export const removeToken = () => {
  try {
    uni.removeStorageSync(TOKEN_KEY)
  } catch (error) {
    console.error(t('auth.removeTokenFailed'), error)
  }
}

/**
 * 保存用户信息到本地存储
 * @param {Object} userInfo - 用户信息
 */
export const saveUserInfo = (userInfo) => {
  try {
    uni.setStorageSync(USER_INFO_KEY, userInfo)
  } catch (error) {
    console.error(t('auth.saveUserInfoFailed'), error)
  }
}

/**
 * 获取本地存储的用户信息
 * @returns {Object|null} - 用户信息
 */
export const getUserInfo = () => {
  try {
    return uni.getStorageSync(USER_INFO_KEY) || null
  } catch (error) {
    console.error(t('auth.getUserInfoFailed'), error)
    return null
  }
}

/**
 * 清除本地存储的用户信息
 */
export const removeUserInfo = () => {
  try {
    uni.removeStorageSync(USER_INFO_KEY)
  } catch (error) {
    console.error(t('auth.removeUserInfoFailed'), error)
  }
}

/**
 * 检查登录状态
 * @returns {boolean} - 是否已登录
 */
export const checkLoginStatus = () => {
  try {
    const token = getToken()
    if (!token) {
      console.log('本地无Token，用户未登录')
      return false
    }
    
    // 检查Token是否过期（如果Token包含过期时间信息）
    const tokenInfo = parseToken(token)
    if (tokenInfo && tokenInfo.exp && Date.now() >= tokenInfo.exp * 1000) {
      console.log('Token已过期，清除本地数据')
      logout()
      return false
    }
    
    // 检查用户信息是否存在
    const userInfo = getUserInfo()
    if (!userInfo) {
      console.log('用户信息不存在，清除Token')
      removeToken()
      return false
    }
    
    console.log('登录状态检查通过，用户已登录')
    return true
  } catch (error) {
    console.error('检查登录状态失败:', error)
    // 出错时清除可能损坏的数据
    logout()
    return false
  }
}

/**
 * 解析JWT Token（如果Token是JWT格式）
 * @param {string} token - JWT Token
 * @returns {Object|null} - 解析后的Token信息
 */
const parseToken = (token) => {
  try {
    if (!token || typeof token !== 'string') {
      return null
    }
    
    // 检查是否是JWT格式（包含两个点）
    if (token.split('.').length !== 3) {
      return null
    }
    
    // 解析JWT payload部分
    const payload = token.split('.')[1]
    const decodedPayload = JSON.parse(atob(payload))
    return decodedPayload
  } catch (error) {
    console.log('Token解析失败，可能不是JWT格式:', error)
    return null
  }
}

/**
 * 验证Token有效性（可选，用于网络请求前的预检查）
 * @returns {Promise<boolean>} - Token是否有效
 */
export const validateToken = async () => {
  try {
    const token = getToken()
    if (!token) {
      return false
    }
    
    // 这里可以添加一个轻量级的API调用来验证Token
    // 例如调用一个简单的验证接口
    // const result = await get('/users/validate-token')
    // return result && result.success
    
    // 暂时返回true，避免额外的网络请求
    return true
  } catch (error) {
    console.error('验证Token失败:', error)
    return false
  }
}

/**
 * 用户登出
 */
export const logout = () => {
  removeToken()
  removeUserInfo()
}

/**
 * 发送邮箱验证码
 * @param {string} email - 邮箱地址
 * @returns {Promise<Object>} - 响应结果
 */
export const sendVerificationCode = async (email) => {
  return await post('/users/send-verification-code', { email })
}

/**
 * 发送重置密码验证码
 * @param {string} email - 邮箱地址
 * @returns {Promise<Object>} - 响应结果
 */
export const sendResetPasswordCode = async (email) => {
  return await post('/users/send-reset-password-code', { email })
}

/**
 * 验证验证码
 * @param {string} email - 邮箱地址
 * @param {string} code - 验证码
 * @param {string} type - 验证码类型 (register|reset_password)
 * @returns {Promise<Object>} - 响应结果
 */
export const verifyCode = async (email, verification_code, type = 'register') => {
  return await post('/users/verify-code', { email, verification_code, type })
}

/**
 * 用户注册
 * @param {Object} userData - 用户注册数据
 * @param {string} userData.username - 用户名
 * @param {string} userData.password - 密码
 * @param {string} [userData.phone] - 手机号（可选）
 * @param {string} [userData.email] - 邮箱（可选）
 * @param {string} userData.register_type - 注册方式 (phone|email)
 * @param {string} [userData.verification_code] - 验证码（邮箱注册时必填）
 * @returns {Promise<Object>} - 响应结果
 */
export const register = async (userData) => {
  const { data: result } = await post('/users/register', userData)
  
  if (result.success && result) {
    // 注册成功后保存token和用户信息
    saveToken(result.data.token)
    saveUserInfo(result.data)
  }
  
  return result
}

/**
 * 用户登录
 * @param {string} identifier - 用户名/手机号/邮箱
 * @param {string} password - 密码
 * @returns {Promise<Object>} - 响应结果
 */
export const login = async (identifier, password) => {
  // 先获取接口的数据，再赋值给result
  // const { data: result } = await post('/users/login', { identifier, password })
  const data = await post('/users/login', { identifier, password })
  const result = data.data
  if (result && result.success) {
    // 登录成功后保存token和用户信息
    saveToken(result.data.token)
    saveUserInfo(result.data)
    return result
  }else{
    return data
  }
}

/**
 * 重置密码
 * @param {string} email - 邮箱地址
 * @param {string} code - 验证码
 * @param {string} newPassword - 新密码
 * @returns {Promise<Object>} - 响应结果
 */
export const resetPassword = async (email, code, newPassword) => {
  return await post('/users/reset-password', { email, code, newPassword })
}

/**
 * 获取用户个人资料
 * @returns {Promise<Object>} - 响应结果
 */
export const getUserProfile = async () => {
  return await get('/users/profile')
}

/**
 * 更新用户信息
 * @param {Object} userData - 用户信息
 * @param {string} [userData.username] - 新用户名（可选）
 * @param {string} [userData.phone] - 新手机号（可选）
 * @param {string} [userData.email] - 新邮箱（可选）
 * @returns {Promise<Object>} - 响应结果
 */
export const updateUserProfile = async (userData) => {
  const { data: result } = await post('/users/profile', userData)
  
  if (result.success && result.data) {
    // 更新成功后更新本地用户信息
    saveUserInfo(result.data)
  }
  return result
}

/**
 * 用户登出（服务器端）
 * @returns {Promise<Object>} - 响应结果
 */
export const logoutServer = async () => {
  // 获取用户信息
  const userInfo = getUserInfo()
  if(!userInfo){
    logout()
    return
  }
  const result = await post('/users/logout', { uuid: userInfo.user_uuid })
  
  if (result.success) {
    // 登出成功后清除本地存储
    logout()
  }
  
  return result
}

/**
 * 根据UUID获取用户信息
 * @param {string} uuid - 用户UUID
 * @returns {Promise<Object>} - 响应结果
 */
export const getUserByUUID = async (uuid) => {
  return await get(`/users/uuid/${uuid}`)
}

/**
 * 获取所有用户列表（管理员）
 * @returns {Promise<Object>} - 响应结果
 */
export const getAllUsers = async () => {
  return await get('/users/all')
}

/**
 * 修改密码
 * @param {{ userId: string|number, currentPassword: string, newPassword: string, confirmPassword: string }} payload
 * @returns {Promise<Object>} - 响应结果
 */
export const changePassword = async (payload) => {
  return await post('/users/change-password', payload)
}

/**
 * 发送修改邮箱验证码（旧邮箱）
 * @param {{ userId: string|number, email: string }} payload
 */
export const sendChangeEmailCode = async (payload) => {
  return await post('/users/email/change/send-old', payload)
}

/**
 * 校验旧邮箱验证码
 * @param {{ userId: string|number, email: string, code: string }} payload
 */
export const verifyChangeEmailCode = async (payload) => {
  return await post('/users/email/change/verify-old', payload)
}

/**
 * 发送新邮箱确认验证码
 * @param {{ userId: string|number, newEmail: string }} payload
 */
export const sendNewEmailConfirmCode = async (payload) => {
  return await post('/users/email/change/send-new', payload)
}

/**
 * 确认并更新邮箱
 * @param {{ userId: string|number, newEmail: string, code: string }} payload
 */
export const confirmAndUpdateEmail = async (payload) => {
  const data = await post('/users/email/change/confirm-new', payload)
  const result = data.data
  if (result && result.success && result.data) {
    saveUserInfo(result.data)
  }
  if(!register) return data;
  return result
}

/**
 * 删除用户（管理员）
 * @param {number} userId - 用户ID
 * @returns {Promise<Object>} - 响应结果
 */
export const deleteUser = async (userId) => {
  return await del('/users/delete', { id: userId })
}

/**
 * 发送注销账户验证码
 * @param {string} email - 邮箱地址
 * @returns {Promise<Object>} - 响应结果
 */
export const sendDeleteAccountCode = async (email) => {
  return await post('/users/send-account-deletion-code', { email })
}

/**
 * 验证注销账户验证码并删除账户
 * @param {string} email - 邮箱地址
 * @param {string} code - 验证码
 * @returns {Promise<Object>} - 响应结果
 */
export const verifyAndDeleteAccount = async (email, code) => {
  return await post('/users/delete-account', { email, code })
}

/**
 * 微信登录（保留原有接口）
 * @returns {Promise<Object>} - 响应结果
 */
export const wechatLogin = async () => {
  // 这里可以调用微信登录接口
  // 暂时返回模拟数据
  return new Promise((resolve) => {
    setTimeout(() => {
      const mockUserInfo = {
        id: 1,
        username: 'wechat_user',
        phone: '',
        email: '',
        register_type: 'wechat',
        user_uuid: '550e8400-e29b-41d4-a716-446655440000',
        token: 'mock_wechat_token_123456'
      }
      
      saveToken(mockUserInfo.token)
      saveUserInfo(mockUserInfo)
      
      resolve({
        success: true,
        message: t('auth.wechatLoginSuccess'),
        data: mockUserInfo
      })
    }, 1000)
  })
}

/**
 * Apple登录
 * @returns {Promise<Object>} - 响应结果
 */
const logoutAppleBeforeLogin = () => {
  return new Promise((resolve) => {
    const isPlusReady = typeof plus !== 'undefined' && plus?.oauth && typeof plus.oauth.getServices === 'function'

    if (!isPlusReady) {
      resolve()
      return
    }

    plus.oauth.getServices((services) => {
      const appleService = services?.find?.((service) => service.id === 'apple')
      if (!appleService) {
        resolve()
        return
      }

      appleService.logout(
        (res) => {
          console.log('Apple注销登录成功：' + JSON.stringify(res))
          resolve()
        },
        (err) => {
          console.warn('Apple注销登录失败：' + JSON.stringify(err))
          resolve()
        }
      )
    }, (err) => {
      console.warn('获取Apple OAuth服务失败：' + JSON.stringify(err))
      resolve()
    })
  })
}

export const appleLogin = async () => {
  return new Promise((resolve, reject) => {
    const doAppleLogin = () => {
      uni.login({
        provider: 'apple',
        success: async (loginRes) => {
          try {
            uni.getUserInfo({
              provider: 'apple',
              success: async (infoRes) => {
                try {
                  const resp = await post('/users/login/apple', {...infoRes})
                  console.log("苹果登录响应", resp)
                  const data = resp?.data

                  if (data && data.success) {
                    if (data.data) {
                      if (data.data.token) {
                        saveToken(data.data.token)
                      }
                      saveUserInfo(data.data)
                    }
                    resolve({
                      success: true,
                      message: t('auth.appleLoginSuccess') || 'Apple登录成功',
                      data: data.data
                    })
                  } else {
                    resolve({
                      success: false,
                      message: (data && data.message) || t('auth.appleLoginFailed') || 'Apple登录失败'
                    })
                  }
                } catch (error) {
                  console.error('Apple登录获取用户信息后处理失败:', error)
                  reject({
                    success: false,
                    message: t('auth.appleLoginFailed') || 'Apple登录失败',
                    error
                  })
                }
              },
              fail: (err) => {
                console.error('Apple登录获取用户信息失败:', err)
                reject({
                  success: false,
                  message: t('auth.appleLoginFailed') || 'Apple登录失败',
                  code: err.code,
                  errMsg: err.errMsg
                })
              }
            })
          } catch (error) {
            console.error('Apple登录处理失败:', error)
            reject({
              success: false,
              message: t('auth.appleLoginFailed') || 'Apple登录失败',
              error
            })
          }
        },
        fail: (err) => {
          console.error('Apple登录授权失败:', err)
          // 根据错误码返回不同的提示信息
          let message = t('auth.appleLoginFailed') || 'Apple登录失败'
          if (err.code === 1001) {
            message = t('auth.appleLoginCanceled') || '用户取消授权'
          } else if (err.code === 1002) {
            message = t('auth.appleLoginInvalidResponse') || '返回值无效'
          } else if (err.code === 1003) {
            message = t('auth.appleLoginNotHandled') || '请求未处理'
          } else if (err.code === 1004) {
            message = t('auth.appleLoginAuthFailed') || '授权失败'
          }
          
          reject({
            success: false,
            message,
            code: err.code,
            errMsg: err.errMsg
          })
        }
      })
    }

    logoutAppleBeforeLogin()
      .catch((err) => {
        console.warn('调用Apple注销接口失败，继续执行登录：' + JSON.stringify(err))
      })
      .finally(() => {
        doAppleLogin()
      })
  })
}


