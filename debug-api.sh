#!/bin/bash
# API调试脚本 - 帮助诊断500错误

echo "=== API调试工具 ==="
echo ""

# 检查Next.js进程
echo "1. 检查Next.js进程:"
ps aux | grep -E "next|node" | grep -v grep || echo "未找到Next.js进程"
echo ""

# 检查端口占用
echo "2. 检查端口占用:"
netstat -tlnp 2>/dev/null | grep -E ":300[01]|:80|:443" || ss -tlnp | grep -E ":300[01]|:80|:443"
echo ""

# 检查文件是否存在
echo "3. 检查博客文件:"
PROJECT_DIR="/root/web-projects/blog-site"
CATEGORY="technical"
SLUG="2025-11-23-机器学习笔记"

if [ -f "$PROJECT_DIR/content/blog/$CATEGORY/$SLUG.md" ]; then
    echo "✓ 文件存在: $PROJECT_DIR/content/blog/$CATEGORY/$SLUG.md"
    ls -lh "$PROJECT_DIR/content/blog/$CATEGORY/$SLUG.md"
else
    echo "✗ 文件不存在: $PROJECT_DIR/content/blog/$CATEGORY/$SLUG.md"
    echo "目录中的文件:"
    ls -la "$PROJECT_DIR/content/blog/$CATEGORY/" 2>/dev/null || echo "目录不存在"
fi
echo ""

# 检查工作目录
echo "4. 当前工作目录:"
pwd
echo ""

# 检查Nginx配置
echo "5. 检查Nginx配置:"
if [ -f "/etc/nginx/sites-enabled/blog-site" ]; then
    echo "✓ Nginx配置存在"
    echo "检查upstream配置:"
    grep -A 2 "upstream nextjs_backend" /etc/nginx/sites-enabled/blog-site || echo "未找到upstream配置"
else
    echo "✗ Nginx配置不存在"
fi
echo ""

# 检查Nginx日志（最近10行）
echo "6. Nginx错误日志（最近10行）:"
if [ -f "/var/log/nginx/blog-site-error.log" ]; then
    tail -10 /var/log/nginx/blog-site-error.log
else
    echo "日志文件不存在"
    echo "尝试查看通用错误日志:"
    tail -10 /var/log/nginx/error.log 2>/dev/null || echo "无法访问日志"
fi
echo ""

# 测试API端点（本地）
echo "7. 测试本地API端点:"
curl -s "http://localhost:3001/api/get-post?category=technical&slug=2025-11-23-%E6%9C%BA%E5%99%A8%E5%AD%A6%E4%B9%A0%E7%AC%94%E8%AE%B0" | head -20 || echo "API请求失败"
echo ""

# 检查文件权限
echo "8. 检查文件权限:"
if [ -d "$PROJECT_DIR/content" ]; then
    ls -ld "$PROJECT_DIR/content"
    ls -ld "$PROJECT_DIR/content/blog" 2>/dev/null
    ls -ld "$PROJECT_DIR/content/blog/$CATEGORY" 2>/dev/null
else
    echo "content目录不存在"
fi
echo ""

echo "=== 调试完成 ==="
echo ""
echo "如果看到文件不存在或权限问题，请检查："
echo "1. 文件路径是否正确"
echo "2. Next.js的工作目录是否正确"
echo "3. 文件权限是否允许读取"

