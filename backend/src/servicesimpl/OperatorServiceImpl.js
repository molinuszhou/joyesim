const OperatorService = require('../services/OperatorService');
const { CitiesCode } = require('../config/cities');
const { BASE_URL } = require('../config/other');
const { getLogger } = require('../config/logger');
const OperatorPackageDb = require('../utils/operatorPackageDb');

class OperatorServiceImpl extends OperatorService {
  constructor() {
    super();
    this.logger = getLogger('operator-service');
  }

  buildImageUrl(imageName, directoryName = "city") {
    if (!imageName) return null;
    return `${BASE_URL}/images/${directoryName}/${imageName}`;
  }

  async buildPriceData(packageId) {
    const prices = await OperatorPackageDb.getPricesByPackageId(packageId);
    return OperatorPackageDb.buildPriceData(prices);
  }

  buildOperatorBaseData(operator) {
    return {
      id: operator.id,
      operator_id: operator.operator_id,
      city_slug: operator.city_slug,
      country_code: operator.country_code,
      style: operator.style,
      gradient_start: operator.gradient_start,
      gradient_end: operator.gradient_end,
      type: this.determineOperatorType(operator.city_slug),
      is_prepaid: operator.is_prepaid === 1,
      title: operator.title,
      esim_type: operator.esim_type,
      warning: operator.warning,
      apn_type: operator.apn_type,
      apn_value: operator.apn_value,
      is_roaming: operator.is_roaming === 1,
      info: operator.info ? operator.info.split(',') : [],
      image_url: this.buildImageUrl(operator.image_url, 'operators'),
      image_width: operator.image_width,
      image_height: operator.image_height,
      plan_type: operator.plan_type,
      activation_policy: operator.activation_policy,
      is_kyc_verify: operator.is_kyc_verify === 1,
      rechargeability: operator.rechargeability === 1,
      other_info: operator.other_info,
      install_window_days: operator.install_window_days,
      topup_grace_window_days: operator.topup_grace_window_days,
      apn_ios_type: operator.apn_ios_type,
      apn_ios_value: operator.apn_ios_value,
      apn_android_type: operator.apn_android_type,
      apn_android_value: operator.apn_android_value,
      is_active: operator.is_active === 1,
      packages: [],
      countries: [],
      coverages: []
    };
  }

  buildPackageData(pkg, prices = {}) {
    return {
      id: pkg.id,
      package_id: pkg.package_id,
      operator_id: pkg.operator_id,
      type: pkg.type,
      price: pkg.price,
      amount: pkg.amount,
      day: pkg.day,
      is_unlimited: pkg.is_unlimited === 1,
      title: pkg.title,
      short_info: pkg.short_info,
      qr_installation: pkg.qr_installation,
      manual_installation: pkg.manual_installation,
      is_fair_usage_policy: pkg.is_fair_usage_policy === 1,
      fair_usage_policy: pkg.fair_usage_policy,
      data: pkg.data,
      voice: pkg.voice,
      text: pkg.text,
      net_price: pkg.net_price,
      discount_rate: pkg.discount_rate,
      discounted_price: pkg.discounted_price,
      prices: prices,
      is_active: pkg.is_active === 1
    };
  }

  buildCountryData(country, language) {
    const cityNameByLanguage = CitiesCode.find(city => city.value === country.country_code)?.[language];
    return {
      country_code: country.country_code,
      title: language === 'en' ? country.title : cityNameByLanguage,
      image_url: this.buildImageUrl(country.image_url),
      image_width: country.image_width,
      image_height: country.image_height,
      city_name: country.title
    };
  }

  buildCoverageData(coverage, networks = []) {
    const networkList = networks.map(network => {
      const networkTypes = network.types.replace(/[[\]]/g, '').split(',');
      return {
        name: network.name,
        types: networkTypes,
      };
    });
    return {
      name: coverage.name,
      code: coverage.code,
      networks: networkList,
    };
  }

  async buildOperatorData(operator, packageType, language = 'zh') {
    const operatorData = this.buildOperatorBaseData(operator);
    const [packages, countries, coverages] = await Promise.all([
      OperatorPackageDb.getPackagesByOperatorIdAndType(operator.id, packageType),
      OperatorPackageDb.getCountriesByOperatorId(operator.id, operator.city_slug),
      OperatorPackageDb.getCoveragesByOperatorId(operator.id, operator.city_slug)
    ]);

    const coverageIds = coverages.map(c => c.id);
    const networks = coverageIds.length > 0 ? await OperatorPackageDb.getNetworksByCoverageIds(coverageIds) : [];
    const networksByCoverage = OperatorPackageDb.groupByCoverageId(networks);

    for (const pkg of packages) {
      // const prices = await this.buildPriceData(pkg.id);
      operatorData.packages.push(this.buildPackageData(pkg, {}));
    }

    for (const country of countries) {
      operatorData.countries.push(this.buildCountryData(country, language));
    }

    for (const coverage of coverages) {
      const coverageNetworks = networksByCoverage[coverage.id] || [];
      operatorData.coverages.push(this.buildCoverageData(coverage, coverageNetworks));
    }

    return operatorData;
  }

  async getOperatorById(packageId, language = 'zh') {
    try {
      const packageData = await OperatorPackageDb.getPackageByPackageId(packageId);
      if (!packageData) {
        return {
          success: false,
          message: 'package_not_found',
          data: null
        };
      }

      const operator = await OperatorPackageDb.getOperatorById(packageData.operator_id);
      if (!operator) {
        return {
          success: false,
          message: 'operator_not_found',
          data: null
        };
      }

      const operatorData = await this.buildOperatorData(operator, 'topup', language);
      return {
        success: true,
        message: 'operator_query_success',
        data: operatorData
      };
    } catch (error) {
      this.logger.error('查询运营商失败:', error);
      return {
        success: false,
        message: 'operator_query_failed',
        data: null
      };
    }
  }

  async getOperatorsByQuery(query, language = 'zh-CN') {
    try {
      const operators = await OperatorPackageDb.getOperatorsByCitySlug(query);
      if (operators.length === 0) {
        return {
          success: true,
          message: 'operators_query_success',
          data: {}
        };
      }

      const operatorIds = operators.map(op => op.id);
      const [packages, countries, coverages] = await Promise.all([
        OperatorPackageDb.getPackagesByOperatorIdsAndType(operatorIds, 'sim'),
        OperatorPackageDb.getCountriesByOperatorIds(operatorIds),
        OperatorPackageDb.getCoveragesByOperatorIds(operatorIds)
      ]);

      const packageIds = packages.map(p => p.id);
      const coverageIds = coverages.map(c => c.id);
      const [prices, networks] = await Promise.all([
        OperatorPackageDb.getPricesByPackageIds(packageIds),
        OperatorPackageDb.getNetworksByCoverageIds(coverageIds)
      ]);

      const packagesByOperator = OperatorPackageDb.groupByOperatorId(packages);
      const pricesByPackage = OperatorPackageDb.groupByPackageId(prices);
      const countriesByOperator = OperatorPackageDb.groupByOperatorId(countries);
      const coveragesByOperator = OperatorPackageDb.groupByOperatorId(coverages);
      const networksByCoverage = OperatorPackageDb.groupByCoverageId(networks);

      const groupedResult = {};
      for (const operator of operators) {
        const operatorData = this.buildOperatorBaseData(operator);
        const operatorPackages = packagesByOperator[operator.id] || [];
        for (const pkg of operatorPackages) {
          operatorData.packages.push(this.buildPackageData(pkg, pricesByPackage[pkg.id] || {}));
        }

        const operatorCountries = countriesByOperator[operator.id] || [];
        for (const country of operatorCountries) {
          operatorData.countries.push(this.buildCountryData(country, language));
        }

        const operatorCoverages = coveragesByOperator[operator.id] || [];
        for (const coverage of operatorCoverages) {
          const coverageNetworks = networksByCoverage[coverage.id] || [];
          operatorData.coverages.push(this.buildCoverageData(coverage, coverageNetworks));
        }

        const planType = operator.plan_type || 'default';
        if (!groupedResult[planType]) {
          groupedResult[planType] = [];
        }
        groupedResult[planType].push(operatorData);
      }

      return {
        success: true,
        message: 'operators_query_success',
        data: groupedResult
      };
    } catch (error) {
      this.logger.error('查询运营商失败:', error);
      return {
        success: false,
        message: 'operators_query_failed',
        data: null
      };
    }
  }

  async getPackageById(packageId, language = 'zh') {
    try {
      const packageData = await OperatorPackageDb.getPackageByPackageIdWithOperator(packageId);
      if (!packageData) {
        return {
          success: false,
          message: 'package_not_found',
          data: null
        };
      }

      const priceData = await this.buildPriceData(packageData.id);
      const result = {
        id: packageData.id,
        package_id: packageData.package_id,
        operator_id: packageData.operator_id,
        operator_title: packageData.operator_title,
        city_slug: packageData.city_slug,
        country_code: packageData.country_code,
        type: packageData.type,
        price: packageData.price,
        amount: packageData.amount,
        day: packageData.day,
        is_unlimited: packageData.is_unlimited === 1,
        title: packageData.title,
        short_info: packageData.short_info,
        qr_installation: packageData.qr_installation,
        manual_installation: packageData.manual_installation,
        is_fair_usage_policy: packageData.is_fair_usage_policy === 1,
        fair_usage_policy: packageData.fair_usage_policy,
        data: packageData.data,
        voice: packageData.voice,
        text: packageData.text,
        net_price: packageData.net_price,
        discount_rate: packageData.discount_rate,
        discounted_price: packageData.discounted_price,
        prices: priceData,
        is_active: packageData.is_active === 1
      };

      return {
        success: true,
        message: 'package_detail_success',
        data: result
      };
    } catch (error) {
      this.logger.error('查询套餐详情失败:', error);
      return {
        success: false,
        message: 'package_detail_failed',
        data: null
      };
    }
  }

  async getPackagesByOperatorAndType(operatorId, packageType, language = 'zh') {
    try {
      const packages = await OperatorPackageDb.getPackagesByOperatorIdAndTypeWithOperator(operatorId, packageType);
      if (packages.length === 0) {
        return {
          success: true,
          message: 'packages_not_found',
          data: []
        };
      }

      const result = [];
      for (const packageData of packages) {
        const priceData = await this.buildPriceData(packageData.id);
        result.push({
          id: packageData.id,
          package_id: packageData.package_id,
          operator_id: packageData.operator_id,
          operator_title: packageData.operator_title,
          city_slug: packageData.city_slug,
          country_code: packageData.country_code,
          type: packageData.type,
          price: packageData.price,
          amount: packageData.amount,
          day: packageData.day,
          is_unlimited: packageData.is_unlimited === 1,
          title: packageData.title,
          short_info: packageData.short_info,
          qr_installation: packageData.qr_installation,
          manual_installation: packageData.manual_installation,
          is_fair_usage_policy: packageData.is_fair_usage_policy === 1,
          fair_usage_policy: packageData.fair_usage_policy,
          data: packageData.data,
          voice: packageData.voice,
          text: packageData.text,
          net_price: packageData.net_price,
          discount_rate: packageData.discount_rate,
          discounted_price: packageData.discounted_price,
          prices: priceData,
          is_active: packageData.is_active === 1
        });
      }

      return {
        success: true,
        message: 'packages_query_success',
        data: result
      };
    } catch (error) {
      this.logger.error('查询套餐列表失败:', error);
      return {
        success: false,
        message: 'packages_query_failed',
        data: null
      };
    }
  }

  determineOperatorType(citySlug) {
    if (citySlug === 'world') {
      return 'global';
    } else if (citySlug.includes('europe') || citySlug.includes('asia') || citySlug.includes('africa') || citySlug.includes('america') || citySlug.includes('oceania')) {
      return 'regional';
    } else {
      return 'local';
    }
  }
}

module.exports = OperatorServiceImpl;
