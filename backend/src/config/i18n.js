/**
 * 国际化配置文件
 * 定义支持的语言和默认语言设置
 */

const SUPPORTED_LANGUAGES = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文', 
  'en': 'English'
};

const DEFAULT_LANGUAGE = 'zh-CN';

const LANGUAGE_CODES = {
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  'en': 'en'
};

module.exports = {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  LANGUAGE_CODES
}; 