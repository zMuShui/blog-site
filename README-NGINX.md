# Nginx反向代理配置说明

## 问题描述

在生产环境中，如果直接访问Next.js应用可能遇到API路由无法正常工作的问题。使用Nginx作为反向代理可以解决这个问题。

## 配置步骤

### 1. 检查Next.js运行端口

确认Next.js应用运行的端口（通常是3000或3001）：

```bash
cd /root/web-projects/blog-site
npm run start
# 查看输出，确认端口号
```

### 2. 修改Nginx配置

编辑 `nginx.conf` 文件，确保 `upstream nextjs_backend` 中的端口与Next.js运行端口一致：

```nginx
upstream nextjs_backend {
    server localhost:3001;  # 修改为你的Next.js端口
    keepalive 64;
}
```

### 3. 安装Nginx配置

运行安装脚本：

```bash
cd /root/web-projects/blog-site
./nginx-setup.sh
```

或者手动安装：

```bash
# 复制配置文件
sudo cp nginx.conf /etc/nginx/sites-available/blog-site

# 创建符号链接
sudo ln -s /etc/nginx/sites-available/blog-site /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重载Nginx
sudo systemctl reload nginx
```

### 4. 验证配置

- 检查Nginx状态：`sudo systemctl status nginx`
- 查看错误日志：`sudo tail -f /var/log/nginx/blog-site-error.log`
- 查看访问日志：`sudo tail -f /var/log/nginx/blog-site-access.log`

### 5. 防火墙配置

确保防火墙允许HTTP(80)和HTTPS(443)端口：

```bash
# Ubuntu/Debian
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# CentOS/RHEL
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

## 常见问题

### 问题1: 502 Bad Gateway

**原因**: Next.js应用未运行或端口不匹配

**解决**:
1. 检查Next.js是否运行：`ps aux | grep next`
2. 检查端口是否正确：`netstat -tlnp | grep 3001`
3. 确认Nginx配置中的端口与Next.js一致

### 问题2: API路由返回404

**原因**: Nginx未正确转发API请求

**解决**:
1. 检查Nginx配置中的 `/api/` location块
2. 确保 `proxy_pass` 指向正确的upstream
3. 查看Nginx错误日志

### 问题3: 静态资源无法加载

**原因**: 静态文件路径配置错误

**解决**:
1. 检查 `/_next/static/` location配置
2. 确保Next.js构建输出目录正确

## 使用PM2管理Next.js应用（推荐）

```bash
# 安装PM2
npm install -g pm2

# 启动Next.js应用
cd /root/web-projects/blog-site
pm2 start npm --name "blog-site" -- start

# 设置开机自启
pm2 startup
pm2 save
```

## SSL/HTTPS配置

如果需要配置HTTPS，请：

1. 获取SSL证书（Let's Encrypt推荐）
2. 取消 `nginx.conf` 中HTTPS server块的注释
3. 修改证书路径
4. 重载Nginx配置

使用Let's Encrypt：

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d www.senmiaozhang.life -d senmiaozhang.life
```

## 监控和维护

- 定期检查Nginx日志
- 监控Next.js应用状态
- 定期更新SSL证书（如果使用）

## 配置文件位置

- Nginx配置：`/etc/nginx/sites-available/blog-site`
- 日志文件：`/var/log/nginx/blog-site-*.log`
- Next.js项目：`/root/web-projects/blog-site`

