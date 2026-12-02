/**
 * 城市服务接口
 * 定义城市相关的业务逻辑方法
 */
class CityService {
  /**
   * 根据类型获取城市信息
   * @param {string} type - 城市类型 (popular, all, region)
   * @returns {Promise<Object>} 城市信息列表
   */
  async getCitiesByType(type, language) {
    throw new Error('方法未实现');
  }

  /**
   * 获取所有城市信息
   * @returns {Promise<Object>} 所有城市信息
   */
  async getAllCities(language) {
    throw new Error('方法未实现');
  }

  /**
   * 根据城市ID获取城市信息
   * @param {number} cityId - 城市ID
   * @returns {Promise<Object>} 城市信息
   */
  async getCityById(cityId, language) {
    throw new Error('方法未实现');
  }

  /**
   * 根据城市slug获取城市信息
   * @param {string} slug - 城市slug
   * @returns {Promise<Object>} 城市信息
   */
  async getCityBySlug(slug, language) {
    throw new Error('方法未实现');
  }
}

module.exports = CityService; 