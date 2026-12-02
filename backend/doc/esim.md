# 服务器部署信息

## 服务器依赖环境

服务器需要安装以下依赖环境：

- MySQL
- Nginx
- Node.js
- PM2
- Redis

以上依赖均可以根据服务器使用的 Linux 发行版，通过 `apt` 或 `yum` 安装。

## Nginx 配置

当前服务器的 Nginx 配置文件路径为：

```bash
/etc/nginx/nginx.conf
```

配置文件中需要设置以下内容：

- SSL 证书文件路径（`ssl_certificate`）。
- SSL 证书私钥路径（`ssl_certificate_key`）。
- 后端 API 代理地址（`proxy_pass`）。

如果部署后使用的域名不变，可以备份并继续使用当前服务的 SSL 证书文件及其配置。

Nginx 中的 SSL 证书和后端 API 地址配置示例如下：

![Nginx SSL 证书及后端 API 地址配置](./nginx-ssl-api-config.png)

Nginx 配置的后端代理地址除了用于转发接口请求，还包含一部分静态资源请求。例如，以下地址中的 `/h5/home.html` 页面及其相关资源也需要通过 Nginx 转发到后端服务：

```text
https://www.joyelleasia.com/h5/home.html
```

## 后端服务代码部署及配置

### 1. 修改后端配置文件

部署后端服务代码前，先在本地修改以下配置文件：

```text
src/config/constant.js
```

该文件包含后端服务使用的全部配置项。当前后端接口不存在打包流程，因此无法在打包阶段主动区分生产环境和开发环境，主要通过 `processEnv` 常量选择对应环境的配置。

### 2. 配置项说明

| 配置项 | 说明 |
| --- | --- |
| `processEnv` | 决定当前使用的配置环境。生产环境设置为 `production`，本地测试可以设置为 `development`。 |
| `BASE_URL` | 后端服务的访问地址，通常设置为 `http://服务器IP:3000`。更换服务器后需要修改对应的 IP 地址，也可以改为使用域名。 |
| `AIRALO_CLIENT_ID` | Airalo 服务的客户端 ID。现有数值正确，但需要注意在对应环境中使用对应的值。 |
| `AIRALO_CLIENT_SECRET` | Airalo 服务的客户端密钥。现有数值正确，但需要注意在对应环境中使用对应的值。 |
| `DB_CONFIG` | MySQL 数据库连接配置，包括数据库地址、端口、用户名和密码等信息。部署到新服务器时需要根据实际数据库环境进行修改。 |
| `WECOM_SMTP_USER` | 发送邮件功能使用的企业邮箱账号。 |
| `WECOM_SMTP_PASS` | 与 `WECOM_SMTP_USER` 对应的邮箱授权码。如果邮箱账号发生变更，该配置也必须替换；对应邮箱需要先开启授权功能。 |
| `REDIS_CONFIG` | Redis 连接配置，部署时通常只需要修改对应的 IP 地址。 |
| `STRIPE_SECRET_KEY` | Stripe 服务端密钥。现有数值正确，不同环境需要使用对应的密钥。 |
| `STRIPE_PUBLISHABLE_KEY` | Stripe 客户端公钥。现有数值正确，不同环境需要使用对应的密钥。 |
| `STRIPE_WEBHOOK_SECRET` | Stripe Webhook 签名密钥。现有数值正确，不同环境需要使用对应的密钥。 |

## 后端服务部署路径

后端服务部署在以下目录：

```bash
/home/ubuntu/workspace/After-end
```

## 部署服务

部署服务时，不需要将本地的 `node_modules` 目录复制到服务器。先将项目代码放到指定的后端服务部署路径，再切换到对应目录并安装依赖包：

```bash
cd /home/ubuntu/workspace/After-end
npm install
```

## 启动服务

先切换到后端服务目录，再通过 PM2 启动服务：

```bash
cd /home/ubuntu/workspace/After-end
pm2 start src/server.js --name esim-backend
```

启动服务后的终端信息如下：

![使用 PM2 启动后端服务](./server-start-pm2.png)

## 查看启动日志

服务启动后，可以执行以下命令查看启动日志：

```bash
pm2 logs 0
```

启动日志如下：

![使用 PM2 查看后端服务启动日志](./server-pm2-logs.png)

## 注意事项

启动服务并查看日志时，可能会出现数据同步错误。此类错误可以忽略，代码中已实现自动重试机制。

例如，数据同步过程中可能出现数据库死锁错误，随后程序会自动重试：

![数据同步错误及自动重试日志](./data-sync-retry.png)

# APP 端代码配置

APP 端代码只有一个配置项需要修改，即以下文件中的 `BASE_URL`：

```text
src/api/request.js
```

打包上线时，通常将 `BASE_URL` 直接设置为正式环境的域名即可。例如：

```javascript
const BASE_URL = 'https://www.joyelleasia.com/api'
```

`BASE_URL` 配置位置如下：

![APP 端 BASE_URL 配置](./app-base-url-config.png)
