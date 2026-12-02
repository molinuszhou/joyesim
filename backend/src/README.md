# ESIM后端项目 - 重构版本

## 项目结构

本项目已按照Java开发规则重构，采用分层架构设计：

```
src/
├── config/           # 配置层
│   ├── database.js   # MySQL数据库配置
│   └── initDatabase.js # 数据库初始化脚本
├── controllers/      # 控制器层
│   └── UserController.js # 用户控制器
├── services/         # 服务接口层
│   └── UserService.js # 用户服务接口
├── serviceimpl/      # 服务实现层
│   └── UserServiceImpl.js # 用户服务实现
├── middleware/       # 中间件层
│   └── AuthMiddleware.js # 认证中间件
├── routes/           # 路由层
│   └── UserRoutes.js # 用户路由
├── utils/            # 工具类
└── server.js         # 主服务器文件
```

## 架构说明

### 1. 分层架构
- **控制器层 (Controllers)**: 处理HTTP请求和响应，进行数据验证
- **服务接口层 (Services)**: 定义业务逻辑接口
- **服务实现层 (ServiceImpl)**: 实现具体的业务逻辑
- **中间件层 (Middleware)**: 处理认证、授权等横切关注点
- **路由层 (Routes)**: 定义API路由和端点
- **配置层 (Config)**: 数据库配置和初始化

### 2. 数据库变更
- **原数据库**: SQLite
- **新数据库**: MySQL
- **连接信息**: `jdbc:mysql://localhost:3306/esim_db`
- **用户名/密码**: `root/123456`

### 3. 主要特性
- ✅ 分层架构设计
- ✅ MySQL数据库支持
- ✅ JWT认证
- ✅ 数据验证
- ✅ 错误处理
- ✅ 日志记录
- ✅ CORS支持

## 安装和运行

### 1. 安装依赖
```bash
npm install
```

### 2. 配置MySQL数据库
确保MySQL服务正在运行，并创建数据库：
```sql
CREATE DATABASE esim_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. 初始化数据库
```bash
npm run init:db
```

### 4. 启动服务器
```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

## API接口

### 用户相关接口

#### 注册用户
```
POST /api/v1/users/register
Content-Type: application/json

{
  "username": "testuser",
  "password": "password123",
  "email": "test@example.com"
}
```

#### 用户登录
```
POST /api/v1/users/login
Content-Type: application/json

{
  "username": "testuser",
  "password": "password123"
}
```

#### 获取用户资料
```
GET /api/v1/users/profile
Authorization: Bearer <token>
```

#### 更新用户资料
```
PUT /api/v1/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "newusername",
  "email": "newemail@example.com"
}
```

#### 获取所有用户（管理员）
```
GET /api/v1/users/all
Authorization: Bearer <admin_token>
```

#### 删除用户（管理员）
```
DELETE /api/v1/users/delete
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "id": 1
}
```

## 默认管理员账户
- **用户名**: admin
- **密码**: admin123
- **邮箱**: admin@esim.com

## 开发规范

### 1. 代码风格
- 使用ES6+语法
- 遵循Java开发规范
- 使用JSDoc注释
- 统一的错误处理

### 2. 数据库操作
- 使用参数化查询防止SQL注入
- 使用连接池管理数据库连接
- 支持事务操作

### 3. 安全措施
- JWT令牌认证
- 密码加密存储
- 输入数据验证
- CORS配置

## 故障排除

### 1. 数据库连接失败
- 检查MySQL服务是否运行
- 验证数据库连接信息
- 确认数据库是否存在

### 2. 依赖安装失败
- 清除node_modules并重新安装
- 检查Node.js版本兼容性

### 3. 端口冲突
- 修改环境变量PORT
- 检查端口占用情况

## 扩展指南

### 添加新的业务模块
1. 在`services/`目录创建服务接口
2. 在`serviceimpl/`目录实现服务
3. 在`controllers/`目录创建控制器
4. 在`routes/`目录定义路由
5. 在`server.js`中注册路由

### 数据库迁移
- 修改`config/initDatabase.js`中的表结构
- 运行`npm run reset:db`重置数据库
- 运行`npm run init:db`重新初始化 