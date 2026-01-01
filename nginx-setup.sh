#!/bin/bash
# Nginx配置安装脚本

echo "正在配置Nginx反向代理..."

# 检查Nginx是否安装
if ! command -v nginx &> /dev/null; then
    echo "错误: Nginx未安装，请先安装Nginx"
    exit 1
fi

# 项目目录
PROJECT_DIR="/root/web-projects/blog-site"
NGINX_CONF="$PROJECT_DIR/nginx.conf"
NGINX_SITES_DIR="/etc/nginx/sites-available"
NGINX_SITES_ENABLED="/etc/nginx/sites-enabled"
SITE_NAME="blog-site"

# 检查配置文件是否存在
if [ ! -f "$NGINX_CONF" ]; then
    echo "错误: 找不到Nginx配置文件 $NGINX_CONF"
    exit 1
fi

# 创建sites-available目录（如果不存在）
sudo mkdir -p "$NGINX_SITES_DIR"
sudo mkdir -p "$NGINX_SITES_ENABLED"

# 复制配置文件
echo "复制配置文件到 $NGINX_SITES_DIR/$SITE_NAME"
sudo cp "$NGINX_CONF" "$NGINX_SITES_DIR/$SITE_NAME"

# 创建符号链接
echo "创建符号链接..."
sudo ln -sf "$NGINX_SITES_DIR/$SITE_NAME" "$NGINX_SITES_ENABLED/$SITE_NAME"

# 测试Nginx配置
echo "测试Nginx配置..."
if sudo nginx -t; then
    echo "✓ Nginx配置测试通过"
    
    # 询问是否重载Nginx
    read -p "是否现在重载Nginx配置? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        sudo systemctl reload nginx
        echo "✓ Nginx配置已重载"
    else
        echo "请稍后手动执行: sudo systemctl reload nginx"
    fi
else
    echo "✗ Nginx配置测试失败，请检查配置文件"
    exit 1
fi

echo ""
echo "配置完成！"
echo ""
echo "下一步："
echo "1. 确保Next.js应用运行在端口3001: cd $PROJECT_DIR && npm run start"
echo "2. 如果使用不同端口，请编辑 $NGINX_SITES_DIR/$SITE_NAME 中的 upstream 配置"
echo "3. 检查Nginx状态: sudo systemctl status nginx"
echo "4. 查看Nginx日志: sudo tail -f /var/log/nginx/blog-site-error.log"

