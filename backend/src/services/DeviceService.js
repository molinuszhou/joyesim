class DeviceService {
  /**
   * 批量保存兼容设备列表（去重）
   * @param {Array<{os:string, brand:string, name:string}>} devices
   * @returns {Promise<{inserted:number, total:number}>}
   */
  async saveCompatibleDevices(devices) {
    throw new Error('方法未实现');
  }

  /**
   * 获取所有兼容设备列表
   * @returns {Promise<Array<{id:number, os:string, brand:string, name:string}>>}
   */
  async getAllCompatibleDevices() {
    throw new Error('方法未实现');
  }
}

module.exports = DeviceService; 