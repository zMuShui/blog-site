// PM2生态系统配置文件
module.exports = {
  apps: [{
    name: 'blog-site',
    script: 'node_modules/.bin/next',
    args: 'start',
    cwd: '/root/web-projects/blog-site',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: '/root/.pm2/logs/blog-site-error.log',
    out_file: '/root/.pm2/logs/blog-site-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    // 确保工作目录正确
    exec_mode: 'fork',
    // 环境变量
    env_production: {
      NODE_ENV: 'production',
      PORT: 3001
    }
  }]
};

