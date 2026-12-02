const { executeQuery } = require('../config/database');
const CityService = require('../services/CityService');
const { BASE_URL } = require('../config/other');
const { CitiesCode } = require('../config/cities');
const countryByContinent = require('../config/country-by-continent.json');
const { getLogger } = require('../config/logger');

/**
 * 城市服务实现类
 * 实现城市相关的业务逻辑
 */
class CityServiceImpl extends CityService {
  constructor() {
    super();
    this.logger = getLogger('city-service');
  }

  /**
   * 构建图片URL
   * @param {string} imageName - 图片名称
   * @returns {string} 完整的图片URL
   */
  buildImageUrl(imageName) {
    if (!imageName) {
      return null;
    }
    // 构建完整的图片URL
    return `${BASE_URL}/images/city/${imageName}`;
  }

  /**
   * 根据类型获取城市信息
   * @param {string} type - 城市类型 (popular, all, region)
   * @returns {Promise<Object>} 城市信息列表
   */
  async getCitiesByType(type, language = 'zh-CN') {
    try {
      let query = '';
      let params = [];

      switch (type) {
        case 'popular':
          // 只返回流行城市
          query = 'SELECT * FROM cities WHERE city_type = ? ORDER BY id ASC, id ASC';
          params = ['popular'];
          break;
        case 'all':
          // 返回类型为空字符串和popular类型的城市信息
          query = 'SELECT * FROM cities WHERE (city_type = ? OR city_type = ?) ORDER BY id ASC, id ASC';
          params = ['', 'popular'];
          break;
        case 'region':
          // 返回regions类型的数据
          query = 'SELECT * FROM cities WHERE city_type = ? ORDER BY id ASC, id ASC';
          params = ['regions'];
          break;
        case 'global':
          // 返回world类型的数据（global对应数据库中的world类型）
          query = 'SELECT * FROM cities WHERE city_type = ? ORDER BY id ASC, id ASC';
          params = ['world'];
          break;
        default:
          return {
            success: false,
            message: 'invalid_city_type',
            data: null
          };
      }

      const result = await executeQuery(query, params);
      // 获取语言对应的语言
      const formattedCities = await Promise.all(result.map(async (city) => {
        const priceQuery = `
          SELECT 
            p.price,
            p.discount_rate,
            p.discounted_price
          FROM packages p
          INNER JOIN operators o ON p.operator_id = o.id
          WHERE o.city_slug = ? 
            AND p.is_active = 1
            AND (p.discounted_price IS NOT NULL OR p.price IS NOT NULL)
          ORDER BY COALESCE(p.discounted_price, p.price) ASC
          LIMIT 1
        `;
        
        const priceResult = await executeQuery(priceQuery, [city.slug]);
        let price = null;
        let discount_rate = null;
        let discounted_price = null;
        
        if (priceResult && priceResult.length > 0) {
          const result = priceResult[0];
          price = result.price !== null && result.price !== undefined ? parseFloat(result.price) : null;
          discount_rate = result.discount_rate !== null && result.discount_rate !== undefined ? parseFloat(result.discount_rate) : null;
          discounted_price = result.discounted_price !== null && result.discounted_price !== undefined ? parseFloat(result.discounted_price) : null;
        }

        const cityData = {
          id: city.id,
          slug: city.slug,
          title: language === 'en' ? city.title_en : (language === 'zh-CN' ? city.title : city.title_zh_TW),
          image: {
            width: city.image_width || 132,
            height: city.image_height || 99,
            url: this.buildImageUrl(city.image_url)
          },
          seo: {
            title: city.seo_title,
            keywords: city.seo_keywords,
            description: city.seo_description
          },
          package_count: city.package_count || 0
        };
        cityData.price = price;
        cityData.discount_rate = discount_rate;
        cityData.discounted_price = discounted_price;

        return cityData;
      }));

      return {
        success: true,
        message: 'cities_get_success',
        data: formattedCities
      };
    } catch (error) {
      this.logger.error('获取城市信息失败:', error);
      return {
        success: false,
        message: 'cities_get_failed',
        data: null
      };
    }
  }

  /**
   * 获取所有城市信息
   * @returns {Promise<Object>} 所有城市信息
   */
  async getAllCities(language) {
    try {
      const query = 'SELECT * FROM cities ORDER BY id ASC, id ASC';
      const result = await executeQuery(query);
      
      // 格式化返回数据
      const formattedCities = result.map(city => ({
        id: city.id,
        slug: city.slug,
        title: language === 'en' ? city.title_en : (language === 'zh-CN' ? city.title : city.title_zh_TW),
        image: {
          width: city.image_width || 132,
          height: city.image_height || 99,
          url: this.buildImageUrl(city.image_url)
        },
        location_illustration: city.location_illustration,
        seo: {
          title: city.seo_title,
          keywords: city.seo_keywords,
          description: city.seo_description
        },
        package_count: city.package_count || 0
      }));

      return {
        success: true,
        message: 'cities_get_success',
        data: formattedCities
      };
    } catch (error) {
      this.logger.error('获取所有城市信息失败:', error);
      return {
        success: false,
        message: 'cities_get_failed',
        data: null
      };
    }
  }

  /**
   * 根据城市ID获取城市信息
   * @param {number} cityId - 城市ID
   * @returns {Promise<Object>} 城市信息
   */
  async getCityById(cityId, language) {
    try {
      const query = 'SELECT * FROM cities WHERE id = ?';
      const result = await executeQuery(query, [cityId]);
      
      if (result.length > 0) {
        const city = result[0];
        const formattedCity = {
          id: city.id,
          slug: city.slug,
          title: language === 'en' ? city.title_en : (language === 'zh-CN' ? city.title : city.title_zh_TW),
          image: {
            width: city.image_width || 132,
            height: city.image_height || 99,
            url: this.buildImageUrl(city.image_url)
          },
          location_illustration: city.location_illustration,
          seo: {
            title: city.seo_title,
            keywords: city.seo_keywords,
            description: city.seo_description
          },
          package_count: city.package_count || 0
        };

        return {
          success: true,
          message: 'city_get_success',
          data: formattedCity
        };
      } else {
        return {
          success: false,
          message: 'city_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取城市信息失败:', error);
      return {
        success: false,
        message: 'city_get_failed',
        data: null
      };
    }
  }

  /**
   * 根据城市slug获取城市信息
   * @param {string} slug - 城市slug
   * @returns {Promise<Object>} 城市信息
   */
  async getCityBySlug(slug, language) {
    try {
      const query = 'SELECT * FROM cities WHERE slug = ?';
      const result = await executeQuery(query, [slug]);
      
      if (result.length > 0) {
        const city = result[0];
        const formattedCity = {
          id: city.id,
          slug: city.slug,
          title: language === 'en' ? city.title_en : (language === 'zh-CN' ? city.title : city.title_zh_TW),
          image: {
            width: city.image_width || 132,
            height: city.image_height || 99,
            url: this.buildImageUrl(city.image_url)
          },
          location_illustration: city.location_illustration,
          seo: {
            title: city.seo_title,
            keywords: city.seo_keywords,
            description: city.seo_description
          },
          package_count: city.package_count || 0
        };

        return {
          success: true,
          message: 'city_get_success',
          data: formattedCity
        };
      } else {
        return {
          success: false,
          message: 'city_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取城市信息失败:', error);
      return {
        success: false,
        message: 'city_get_failed',
        data: null
      };
    }
  }

  /**
   * 搜索城市和区域
   * @param {string} keyword - 搜索关键字
   * @returns {Promise<Object>} 搜索结果
   */
  async searchCities(keyword, language = 'zh-CN') {
    try {
      const normalizedKeyword = keyword.replace(/\s+/g, '');
      
      const searchQuery = `
        SELECT * FROM cities 
        WHERE (
          REPLACE(title, ' ', '') LIKE ? OR 
          REPLACE(title_en, ' ', '') LIKE ? OR 
          REPLACE(title_zh_TW, ' ', '') LIKE ?
        )
      `;
      
      const searchPattern = `%${normalizedKeyword}%`;
      const result = await executeQuery(searchQuery, [searchPattern, searchPattern, searchPattern]);
      let response = {
        success: true,
        message: 'search_no_results',
        data: {
          countries: [],
          regions: [],
          globals: []
        }
      }
      if (result.length === 0) {
        return response;
      }
      let countries = result.filter(city => city.city_type === '' || city.city_type === 'popular');
      let regions = result.filter(city => city.city_type === 'regions');

      if(countries.length > 0){
        countries.forEach(async item => {
          item.languageName = language === 'en' ? 
          item.title_en : (language === 'zh-CN' ? item.title : item.title_zh_TW);
          item.image_url = this.buildImageUrl(item.image_url);
          response.data.countries.push(item);
  
          let { title_en } = item;
          let regionTitle = "";
          const country = countryByContinent.find(item => item.country === title_en);
          if(country){
            regionTitle = country.continent;
          }
          // 根据regionTitle查询cities表 title_en字段包含regionTitle的数据且city_type为regions的数据
          const regionQuerySql = `
            SELECT * FROM cities WHERE title_en LIKE ? AND city_type = ?
          `;
          const regionQueryResults = await executeQuery(regionQuerySql, [regionTitle, 'regions']);
          regionQueryResults.forEach(regionQueryResult => {

            let regionsTitleEns = response.data.regions.map(item => item.title_en);
            if(regionsTitleEns.includes(regionQueryResult.title_en)){
              return;
            }

            regionQueryResult.languageName = language === 'en' ? 
            regionQueryResult.title_en : (language === 'zh-CN' ? regionQueryResult.title : regionQueryResult.title_zh_TW);
            regionQueryResult.image_url = this.buildImageUrl(regionQueryResult.image_url);
            response.data.regions.push(regionQueryResult);
          });
        });
      }else{
        regions.forEach(async item => {
          item.languageName = language === 'en' ? 
          item.title_en : (language === 'zh-CN' ? item.title : item.title_zh_TW);
          item.image_url = this.buildImageUrl(item.image_url);
          response.data.regions.push(item);
        });
      }

      const worldQuerySql = `
        SELECT * FROM cities WHERE city_type = ?
      `;
      const worldQueryResult = await executeQuery(worldQuerySql, ['world']);
      if(worldQueryResult.length > 0){
        worldQueryResult[0].languageName = language === 'en' ? 
        worldQueryResult[0].title_en : (language === 'zh-CN' ? worldQueryResult[0].title : worldQueryResult[0].title_zh_TW);
        response.data.globals.push(worldQueryResult[0]);
      }
      return response;
    } catch (error) {
      this.logger.error('搜索城市失败:', error);
      return {
        success: false,
        message: 'search_failed',
        data: null
      };
    }
  }
}

module.exports = CityServiceImpl; 