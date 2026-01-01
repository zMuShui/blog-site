# HTTPS 开发服务器配置

本项目已配置支持 HTTPS 开发服务器。

## 快速开始

### 1. 生成 SSL 证书（首次使用）

如果 `certs/` 目录下还没有证书文件，运行以下命令生成自签名证书：

```bash
mkdir -p certs
openssl req -x509 -newkey rsa:4096 -nodes \
  -keyout certs/localhost-key.pem \
  -out certs/localhost-cert.pem \
  -days 365 \
  -subj "/C=CN/ST=State/L=City/O=Organization/CN=localhost"
```

### 2. 启动 HTTPS 开发服务器

```bash
npm run dev
```

服务器将在 `https://localhost:3000` 启动。

### 3. 浏览器访问

由于使用的是自签名证书，浏览器会显示安全警告：

- **Chrome/Edge**: 点击"高级" → "继续访问 localhost（不安全）"
- **Firefox**: 点击"高级" → "接受风险并继续"
- **Safari**: 点击"显示详细信息" → "访问此网站"

## 配置选项

### 自定义端口

```bash
PORT=3001 npm run dev
```

### 自定义主机名

```bash
HOSTNAME=0.0.0.0 npm run dev
```

### 使用 HTTP（不使用 HTTPS）

如果需要使用普通的 HTTP 服务器：

```bash
npm run dev:http
```

## 证书说明

- 证书文件存储在 `certs/` 目录
- 证书有效期为 365 天
- 证书仅用于开发环境，**不要在生产环境使用**
- 证书文件已添加到 `.gitignore`，不会被提交到版本控制

## 生产环境

生产环境建议使用：
- Nginx 反向代理 + Let's Encrypt 证书
- 云服务商的负载均衡器 + SSL 证书
- 或其他专业的 SSL/TLS 解决方案

## 故障排除

### 证书文件不存在

如果看到 "SSL 证书文件不存在" 错误，请按照"快速开始"部分的步骤 1 生成证书。

### 端口被占用

```bash
# 查看端口占用
lsof -i :3000

# 使用其他端口
PORT=3001 npm run dev
```

### 清除缓存

```bash
rm -rf .next
npm run dev
```

