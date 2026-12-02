// 表单验证工具函数

// 验证用户名
export const validateUsername = (username) => {
  if (!username) {
    return {
      valid: false,
      message: '请输入用户名'
    }
  }
  
  if (username.length < 3) {
    return {
      valid: false,
      message: '用户名至少3个字符'
    }
  }
  
  if (username.length > 30) {
    return {
      valid: false,
      message: '用户名不能超过30个字符'
    }
  }
  
  return {
    valid: true,
    message: ''
  }
}

// 验证手机号
export const validatePhone = (phone) => {
  if (!phone) {
    return {
      valid: false,
      message: '请输入手机号'
    }
  }
  
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(phone)) {
    return {
      valid: false,
      message: '请输入正确的手机号'
    }
  }
  
  return {
    valid: true,
    message: ''
  }
}

// 验证密码
export const validatePassword = (password) => {
  if (!password) {
    return {
      valid: false,
      message: '请输入密码'
    }
  }
  
  if (password.length < 6) {
    return {
      valid: false,
      message: '密码至少6个字符'
    }
  }
  
  if (password.length > 30) {
    return {
      valid: false,
      message: '密码不能超过30个字符'
    }
  }
  
  // 密码强度检查（可选）
  const hasLetter = /[a-zA-Z]/.test(password)
  const hasNumber = /\d/.test(password)
  
  if (!hasLetter || !hasNumber) {
    return {
      valid: true, // 仍然有效，但给出建议
      message: '建议密码包含字母和数字',
      strength: 'weak'
    }
  }
  
  return {
    valid: true,
    message: '',
    strength: 'strong'
  }
}

// 验证邮箱
export const validateEmail = (email) => {
  if (!email) {
    return {
      valid: false,
      message: '请输入邮箱'
    }
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return {
      valid: false,
      message: '请输入正确的邮箱格式'
    }
  }
  
  return {
    valid: true,
    message: ''
  }
}

// 通用验证函数
export const validateField = (value, type, options = {}) => {
  switch (type) {
    case 'username':
      return validateUsername(value)
    case 'phone':
      return validatePhone(value)
    case 'password':
      return validatePassword(value)
    case 'email':
      return validateEmail(value)
    case 'required':
      return {
        valid: !!value,
        message: value ? '' : (options.message || '此字段为必填项')
      }
    default:
      return {
        valid: true,
        message: ''
      }
  }
}

// 批量验证表单
export const validateForm = (formData, rules) => {
  const errors = {}
  let isValid = true
  
  Object.keys(rules).forEach(field => {
    const value = formData[field]
    const rule = rules[field]
    
    const result = validateField(value, rule.type, rule.options)
    
    if (!result.valid) {
      errors[field] = result.message
      isValid = false
    }
  })
  
  return {
    isValid,
    errors
  }
} 