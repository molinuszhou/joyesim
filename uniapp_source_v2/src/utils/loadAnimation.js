//加载本地Lottie JSON文件(适配iOS和Android)
export async function loadLocalAnimation(path) {
  try {
    console.log('开始加载本地文件:', path)
    
    // 区分平台:H5用uni.request, App端用plus.io
    const platform = uni.getSystemInfoSync().platform
    let data
    
    if (platform === 'h5') {
      // H5端:可直接用uni.request访问相对路径
      data = await new Promise((resolve, reject) => {
        uni.request({
          url: path, // H5路径如:'/static/lottie/anim.json'
          method: 'GET',
          success: (res) => res.statusCode === 200 ? resolve(res.data) : reject(res),
          fail: reject
        })
      })
    } else {
      // App端(iOS/Android) : 用plus.io读取本地文件
      data = await new Promise((resolve, reject) => {
        // 1.转换路径为应用沙盒内的真实路径(关键步骤)
        // 注意: Uniapp打包后,static目录会映射到沙盒的"_www/static"
        const realPath = plus.io.convertLocalFileSystemURL(path)
        console.log('转换后的真实路径:', realPath)
        
        // 2.解析本地文件系统
        plus.io.resolveLocalFileSystemURL(realPath, (entry) => {
          // 3.读取文件内容
          entry.file((file) => {
            const fileReader = new plus.io.FileReader()
            fileReader.onloadend = (e) => {
              // 读取结果为JSON字符串,需解析为对象
              resolve(JSON.parse(e.target.result))
            }
            fileReader.readAsText(file) // 以文本形式读取
          }, reject)
        }, reject)
      })
    }
    
    // 修复图片路径(保持原逻辑)
    const fixedData = fixAnimationDataPaths(data, path)
    
    // 缓存数据
    animationDataCache.set(path, fixedData)
    
    return fixedData
  } catch (error) {
    console.error('加载动画数据失败:', path, '错误信息:', error)
    return null
  }
}

// 修复动画数据中的图片路径
function fixAnimationDataPaths(data, basePath) {
  if (!data || !data.assets) return data
  
  // 获取基础路径
  const baseDir = basePath.substring(0, basePath.lastIndexOf('/') + 1)
  
  // 修复assets中的图片路径
  data.assets.forEach(asset => {
    if (asset.p && asset.u) {
      // 将相对路径转换为绝对路径
      asset.u = baseDir + asset.u
    }
  })
  
  return data
}

export function readFileContentOnIOS(animPath) {
  return new Promise((resolve, reject) => {
    try {
      // 1. 转换为iOS沙盒中的真实路径
      const realPath = plus.io.convertLocalFileSystemURL(animPath);
      console.log('iOS真实文件路径:', realPath);

      // 2. 解析本地文件系统路径
      plus.io.resolveLocalFileSystemURL(realPath, (entry) => {
        console.log('文件入口解析成功:', entry.name);

        // 3. 确认是文件类型
        if (entry.isFile) {
          // 4. 获取文件对象
          entry.file((file) => {
            console.log('文件信息:', `大小: ${file.size}字节, 类型: ${file.type}`);

            // 5. 创建文件读取器
            const fileReader = new plus.io.FileReader();

            // 6. 读取完成回调
            fileReader.onloadend = (e) => {
              try {
                // 7. 解析为JSON（Lottie文件为JSON格式）
                const content = JSON.parse(e.target.result);
                resolve(content);
              } catch (parseError) {
                // 非JSON文件处理（如文本）
                resolve(e.target.result);
              }
            };

            // 8. 读取失败回调
            fileReader.onerror = (error) => {
              reject(new Error(`文件读取失败: ${error.message}`));
            };

            // 9. 以文本形式读取文件（Lottie JSON需要文本解析）
            fileReader.readAsText(file);
          }, (fileError) => {
            reject(new Error(`获取文件对象失败: ${fileError.message}`));
          });
        } else {
          reject(new Error('路径指向的不是文件'));
        }
      }, (resolveError) => {
        reject(new Error(`路径解析失败: ${resolveError.message}`));
      });
    } catch (error) {
      reject(new Error(`读取文件异常: ${error.message}`));
    }
  });
}

// 缓存对象
const animationDataCache = new Map()

// 导出缓存对象供外部使用
export { animationDataCache } 