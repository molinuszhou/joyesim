const { airalo, API_REQUEST_URL, API_ENDPOINTS } = require('../config/airalo');
const Joi = require('joi');
const HttpClient = require('../../utils/httpClient');
const { getLogger } = require('../config/logger');
const logger = getLogger('airalo-controller');

// 验证schema
const esimOrderSchema = Joi.object({
  packageId: Joi.string().required(),
  quantity: Joi.number().required(),
  description: Joi.string().optional(),
  webhookUrl: Joi.string().optional(),

});

const packageSchema = Joi.object({
  country_code: Joi.string().optional(),
  region_code: Joi.string().optional(),
  flat: Joi.boolean().optional().default(false),
  limit: Joi.number().optional().default(null),
  page: Joi.number().optional().default(null)
});

// 获取所有套餐
exports.getAllPackages = async (req, res) => {
  try {
    logger.info('获取所有套餐请求参数:', req.query);
    const { error, value } = packageSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: '参数错误',
        error: error.details[0].message
      });
    }
    const { flat, limit, page } = value;
    const packages = await airalo.getAllPackages(flat, limit, page);

    res.json({
      success: true,
      data: packages,
      message: '获取所有套餐成功'
    });
  } catch (error) {
    logger.error('获取所有套餐失败:', error);
    res.status(500).json({
      success: false,
      message: '获取所有套餐失败',
      error: error.message
    });
  }
};

// 获取本地套餐
exports.getLocalPackages = async (req, res) => {
  try {
    const { error, value } = packageSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: '参数错误',
        error: error.details[0].message
      });
    }

    const { flat, limit, page} = value;
    const packages = await airalo.getLocalPackages(flat, limit, page);

    res.json({
      success: true,
      data: packages,
      message: '获取本地套餐成功'
    });
  } catch (error) {
    logger.error('获取本地套餐失败:', error);
    res.status(500).json({
      success: false,
      message: '获取本地套餐失败',
      error: error.message
    });
  }
};

// 获取全球套餐
exports.getGlobalPackages = async (req, res) => {
  try {
    const { error, value } = packageSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: '参数错误',
        error: error.details[0].message
      });
    }

    const { flat, limit, page} = value;
    const packages = await airalo.getGlobalPackages(flat, limit, page);

    res.json({
      success: true,
      data: packages,
      message: '获取全球套餐成功'
    });
  } catch (error) {
    logger.error('获取全球套餐失败:', error);
    res.status(500).json({
      success: false,
      message: '获取全球套餐失败',
      error: error.message
    });
  }
};

// 获取特定国家的套餐
exports.getCountryPackages = async (req, res) => {
  try {
    const { country_code } = req.params;
    const { error, value } = packageSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: '参数错误',
        error: error.details[0].message
      });
    }

//     limit默认情况下，如果为空，则不限制包的数量，
// 默认情况下它将对所有页面进行分页（多次调用），或者如果page提供，它将是起始分页索引。
    const {flat, limit} = value;
    const packages = await airalo.getCountryPackages(country_code, flat, limit);

    res.json({
      success: true,
      data: packages,
      message: `获取${country_code}套餐成功`
    });
  } catch (error) {
    logger.error('Error fetching country packages:', error);
    logger.error('获取国家套餐失败:', error);
    res.status(500).json({
      success: false,
      message: `获取${country_code}套餐失败`,
      error: error.message
    });
  }
};

// 获取 SIM 套餐：正在获取仅限 Sim 的 Airalo 套餐（无需充值）。
exports.getSimPackages = async (req, res) => {
  try {
    const { error, value } = packageSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: '参数错误',
        error: error.details[0].message
      });
    }

//     limit默认情况下，如果为空，则不限制包的数量，
// 默认情况下它将对所有页面进行分页（多次调用），或者如果page提供，它将是起始分页索引。
    const { flat, limit, page } = value;
    const packages = await airalo.getSimPackages(flat, limit, page);

    res.json({
      success: true,
      data: packages,
      message: `获取SIM套餐成功`
    });
  } catch (error) {
    logger.error('Error fetching country packages:', error);
    logger.error('获取国家套餐失败:', error);
    res.status(500).json({
      success: false,
      message: `获取SIM套餐失败`,
      error: error.message
    });
  }
};


// 单笔订单
exports.createSingleOrder = async (req, res) => {
  try {
    const { error, value } = esimOrderSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: '参数错误',
        error: error.details[0].message
      });
    }
    logger.info('请求参数:', value);
    logger.info('创建eSIM订单请求数据:', value);

    const order = await airalo.order(value.packageId,value.quantity,value.description);
    res.status(200).json({
      success: true,
      data: order,
      message: '创建单笔订单成功'
    });
  } catch (error) {
    logger.error('Error creating eSIM order:', error);
    logger.error('创建eSIM订单失败:', error);
    res.status(500).json({
      success: false,
      message: '创建单笔订单失败',
      error: error.message
    });
  }
};

// 异步订单
exports.createAsyncOrder = async (req, res) => {
  try {
    const { error, value } = esimOrderSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body',
        error: error.details[0].message
      });
    }

    const order = await airalo.orderAsync(value.packageId, value.quantity, value.webhookUrl,value.description);

    res.status(200).json({
      success: true,
      data: order,
      message: 'eSIM order created successfully'
    });
  } catch (error) {
    logger.error('Error creating async eSIM order:', error);
    logger.error('创建异步eSIM订单失败:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create async eSIM order',
      error: error.message
    });
  }
};
// 通过电子邮件订购 eSIM 分享
exports.orderWithEmailSimShare = async (req, res) => {
  try {
    const { packageId, quantity, esimCloud, description } = req.body;
    const order = await airalo.orderWithEmailSimShare(
      packageId,
      quantity,
      esimCloud,  
    //   esimCloud :{
    //     to_email: 'customer@example.com',
    //     sharing_option: ['link', 'pdf'],
    //     copy_address: ['support@example.com']
    // }
      description
    );

    res.json({
      success: true,
      data: order,
      message: '通过电子邮件订购eSIM分享成功'
    });
  } catch (error) {
    logger.error('Error creating email share eSIM order:', error);
    res.status(500).json({
      success: false,
      message: '通过电子邮件订购eSIM分享失败',
      error: error.message
    });
  }
};

// 批量订购
exports.orderBulk = async (req, res) => {
  try {
    const { packages} = req.body;
    // {
  //     'package_123': 2,  // package_id: quantity
  //     'package_456': 1
  // }
    const bulkOrders = await airalo.orderBulk(packages);
    res.json({
      success: true,
      data: bulkOrders,
      message: 'Bulk orders created successfully'
    });
  } catch (error) {
    logger.error('Error creating bulk orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create bulk orders',
      error: error.message
    });
  }
};

// 异步批量订单
exports.orderAsyncBulk = async (req, res) => {
  try {
    const { packages, webhookUrl} = req.body;
    // {
  //     'package_123': 2,  // package_id: quantity
  //     'package_456': 1
  // }
    const bulkOrders = await airalo.orderAsyncBulk(packages, webhookUrl);
    res.json({
      success: true,
      data: bulkOrders,
      message: 'Async bulk orders created successfully'
    });
  } catch (error) {
    logger.error('Error creating async bulk orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create async bulk orders',
      error: error.message
    });
  }
};

// Sim 使用情况
exports.simUsage = async (req, res) => {
  try {
    const { iccid } = req.params;
    const usage = await airalo.getSimUsage(iccid);

    res.json({
      success: true,
      data: usage,
      message: 'SIM usage retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching SIM usage:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SIM usage',
      error: error.message
    });
  }
};

// Sim 使用情况批量查询
exports.simUsageBulk = async (req, res) => {
  try {
    const { iccids } = req.params;
    const iccidArray = iccids.split(',');
    const usage = await airalo.getSimUsageBulk(iccidArray);

    res.json({
      success: true,
      data: usage,
      message: 'Bulk SIM usage retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching bulk SIM usage:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bulk SIM usage',
      error: error.message
    });
  }
};

//Sim充值选项
exports.getSimTopups = async (req, res) => {
  try {
    const { iccid } = req.params;
    const topups = await airalo.getSimTopups(iccid);

    res.json({
      success: true,
      data: topups,
      message: '获取SIM可充值项目成功'
    });
  } catch (error) {
    logger.error('Error fetching SIM topups:', error);
    res.status(500).json({
      success: false,
      message: '获取SIM可充值项目失败',  
      error: error.message
    });
  }
};
// Sim 包历史记录
exports.getSimPackageHistory = async (req, res) => {
  try {
    const { iccid } = req.params;
    const history = await airalo.getSimPackageHistory(iccid);

    res.json({
      success: true,
      data: history,
      message: 'SIM package history retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching SIM package history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SIM package history',
      error: error.message
    });
  }
};

// 语言编码
// https://airalopartners.zendesk.com/hc/en-us/articles/23655407853981-What-are-the-supported-languages-in-sandbox-and-production

// sim充值
exports.simTopup = async (req, res) => {
  try {
    // postman测试
    // var request = require('request');
    // var options = {
    //   'method': 'POST',
    //   'url': 'https://partners-api.airalo.com/v2/orders/topups',
    //   'headers': {
    //     'Accept': 'application/json',
    //     'Authorization': 'Bearer eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiIxODI2MCIsImp0aSI6ImI0NTFhYzU0MTdmNDRjNzY4Y2VmZThhZGY0YzQzOTQwYTJkMmQyZDFlZDY3OWFhNWJhY2IxOWEzMTU1ZDYzYmQwNGU0Njg1YTQ3MzMyMGZlIiwiaWF0IjoxNzUzMTAyNjc0LjA4OTE0MywibmJmIjoxNzUzMTAyNjc0LjA4OTE0NSwiZXhwIjoxNzUzMTg5MDc0LjA4NTc5MSwic3ViIjoiIiwic2NvcGVzIjpbXX0.3muEGP7LuBTtUO-guuznxFbxFFxdhyP-ILt-KRuQvMKOK3zfJfFQNBWYmu2xeAStTYEKxm37P25rjbiSFsAFY9oQRuUbmHpWyFkwHOa2x9qpZggd7fqE90eKFf43qsb5yv3a6qrG4gR47H30MQBrCSOmrs81v99j59mQQbBPnY0bio5PvsBZGWc67dhfZ3RKt0U7X_rXNRVlVHjUL6buSWgN2dimSQ_DsF0fPwXPFzivakavLPgg7eD3yIsk4Ce0TwkWwCUVafiooalcCs-962YwF6odUTplwms-G-7GUT8kv4ScKAgfQia4N87UvBFCZspDZ1IaHEmVy_VF8pDruOllUETTHfx77281AETpKGxWvD_ExODCXUD0QQsbi1kLS0r-S3yD9R6vgldPiO3E_QncRms8Ws5WVZt4qMonokhfN9MQPiok95WqjHSAtXXnS1JrO-004jM4SV2yv7V_R9eaaJMJBt__iiydRwCcaVYNwcU_1hTjM1XITXfeRZ4yudJalUoRaesNOQsIQmi_TK2GAg0LDMiWbN51nGopmYAGwOSgvsQkiwPuVGJ6iqgWrCt2HjtASCfg7YJPKuUTd8-mU6pLguDvNIMSVyv75C6FNi7VEGsuYJNZiFDi6ZnZXtOMqw3Ew3ZEgqd7azlfNB8pi9RYCY0H7Ck3kQLMJkM',
    //     'Cookie': '__cf_bm=PhmbryFLhgaqZ.6pMixkrDU2xN8R256fOGLFwWstWi4-1753150277-1.0.1.1-nWbEJfnypmBqgagy1OsPOe3ahil_uNbUUXqXOs9OkUUZGJeL_oALnMQ61LXZAFRmEa8sZcVY8CbQYX_ATwWp_w7DsovxEOAGsZ6yoW.GMG0; _cfuvid=fLLjIaUrjEH_iJmklazrwUAVkyIPOsbj3GoGuUKtdGQ-1753076733574-0.0.1.1-604800000'
    //   },
    //   formData: {
    //     'package_id': 'hkmobile-7days-1gb-topup',
    //     'iccid': '873000000000012508',
    //     'description': 'Test topup'
    //   }
    // };
    // request(options, function (error, response) {
    //   if (error) throw new Error(error);
    //   logger.info('响应体:', response.body);
    // });

    // API形式调用
    const apiUrl = API_REQUEST_URL + API_ENDPOINTS.TOPUPS_SLUG;
    // // 发送请求
    const { tokenManager } = require('../config/airalo');
    const token = await tokenManager.getToken();
    const { packageId, iccid, description } = req.body;
    const apiRes = await HttpClient.post(apiUrl, {
      headers: {
        Authorization: 'Bearer ' + token,
        'Accept': 'application/json',
        // 'Accept-Language': 'zh'
      },
      formData: {
        package_id: packageId,
        iccid: iccid,
        description: description
      }
    });
    //  sdk形式调用
    //  const { packageId, iccid, description } = req.body;
    //  const topup = await airalo.topup(packageId, iccid, description);
    res.json({
      success: true,
      data: apiRes.data,
      message: 'SIM充值成功(通过HttpClient)'
    });
  } catch (error) {
    logger.error('错误:', error);
    res.status(500).json({
      success: false,
      message: 'SIM充值失败(通过HttpClient)',
      error: error.message
    });
  }
};
// 获取优惠券
exports.voucher = async (req, res) => {
  try {
    const {usageLimit, amount, quantity, isPaid = false, voucherCode = null} = req.body;
    const vouchers = await airalo.voucher(usageLimit, amount, quantity, isPaid, voucherCode);

    res.json({
      success: true,
      data: vouchers,
      message: 'Vouchers retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching vouchers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vouchers',
      error: error.message
    });
  }
};

//Esim 代金券
exports.esimVouchers = async (req, res) => {
  try {
    const {package_id, quantity} = req.body;
    const vouchers = await airalo.esimVouchers({
      vouchers: [
          {
              package_id: package_id,
              quantity: quantity
          }
      ]
  });

    res.json({
      success: true,
      data: vouchers,
      message: 'eSIM vouchers created successfully'
    });
  } catch (error) {
    logger.error('Error creating eSIM vouchers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create eSIM vouchers',
      error: error.message
    });
  }
};

// 获取汇率  -- resource not found
exports.getExchangeRates = async (req, res) => {
  try {
//     date：YYYY-MM-DD 格式的日期（可选）
// source：始终为空
// from：始终美元
// to：要转换的货币代码的逗号分隔列表（例如，'AUD、GBP、EUR'）
    const {date, to} = req.params;
    logger.info('日期范围:', { date, to });
    const rates = await airalo.getExchangeRates(date, null, null, to);

    res.json({
      success: true,
      data: rates.data,
      message: '获取汇率成功'
    });
  } catch (error) {
    logger.error('Error fetching exchange rates:', error);
    res.status(500).json({
      success: false,
      message: '获取汇率失败',
      error: error.message
    });
  }
};

// 安装说明
exports.getSimInstructions = async (req, res) => {
  try {
    const {iccid, language} = req.params;
    const instructions = await airalo.getSimInstructions(iccid, language);

    res.json({
      success: true,
      data: instructions,
      message: '获取安装说明成功'
    });
  } catch (error) {
    logger.error('Error fetching SIM instructions:', error);
    res.status(500).json({
      success: false,
      message: '获取安装说明失败',
      error: error.message
    });
  }
};

// 创建未来订单
exports.createFutureOrder = async (req, res) => {
  try {
    const {packageId, quantity, dueDate, webhookUrl = null, description = null, brandSettingsName = null, 
      toEmail = null, sharingOption = null, copyAddress = null} = req.body;
    const futureOrder = await airalo.createFutureOrder(
      packageId, // mandatory
      quantity, // mandatory
      dueDate, // mandatory
      webhookUrl,
      description,
      brandSettingsName,
      toEmail,
      sharingOption,
      copyAddress
    );

    res.json({
      success: true,
      data: futureOrder,
      message: 'Future order created successfully'
    });
  } catch (error) {
    logger.error('Error creating future order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create future order',
      error: error.message
    });
  }
};

// 取消未来订单
exports.cancelFutureOrder = async (req, res) => {
  try {
    const {requestIds} = req.body;
    const cancelFutureOrders = await airalo.cancelFutureOrder(requestIds);

    res.json({
      success: true,
      data: cancelFutureOrders,
      message: 'Future orders cancelled successfully'
    });
  } catch (error) {
    logger.error('Error cancelling future orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel future orders',
      error: error.message
    });
  }
};