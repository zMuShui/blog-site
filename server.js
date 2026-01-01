const { createServer } = require('https');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');
const path = require('path');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || 'localhost';
// 默认使用 3001 端口（匹配 nginx 配置），可通过环境变量覆盖
const port = process.env.PORT || 3001;

// 证书路径
const certPath = path.join(__dirname, 'certs');
const keyPath = path.join(certPath, 'localhost-key.pem');
const certFilePath = path.join(certPath, 'localhost-cert.pem');

// 检查证书是否存在
if (!fs.existsSync(keyPath) || !fs.existsSync(certFilePath)) {
  console.error('❌ SSL 证书文件不存在！');
  console.error(`请确保以下文件存在：`);
  console.error(`  - ${keyPath}`);
  console.error(`  - ${certFilePath}`);
  console.error('\n可以运行以下命令生成证书：');
  console.error('mkdir -p certs');
  console.error('openssl req -x509 -newkey rsa:4096 -nodes -keyout certs/localhost-key.pem -out certs/localhost-cert.pem -days 365 -subj "/C=CN/ST=State/L=City/O=Organization/CN=localhost"');
  process.exit(1);
}

const app = next({ 
  dev, 
  hostname, 
  port,
  // 支持 webpack 模式（如果需要）
  webpack: process.env.USE_WEBPACK === 'true' ? {} : undefined,
});
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpsOptions = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certFilePath),
  };

  const server = createServer(httpsOptions, async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ 端口 ${port} 已被占用！`);
      console.error(`\n解决方案：`);
      console.error(`1. 终止占用端口的进程：`);
      console.error(`   lsof -ti:${port} | xargs kill -9`);
      console.error(`2. 或使用其他端口：`);
      console.error(`   PORT=3001 npm run dev\n`);
      process.exit(1);
    } else {
      throw err;
    }
  });

  server.listen(port, (err) => {
    if (err) {
      if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ 端口 ${port} 已被占用！`);
        console.error(`\n解决方案：`);
        console.error(`1. 终止占用端口的进程：`);
        console.error(`   lsof -ti:${port} | xargs kill -9`);
        console.error(`2. 或使用其他端口：`);
        console.error(`   PORT=3001 npm run dev\n`);
        process.exit(1);
      }
      throw err;
    }
    console.log(`> Ready on https://${hostname}:${port}`);
    console.log(`> Network: https://${process.env.NETWORK_HOST || hostname}:${port}`);
    console.log('\n⚠️  注意：这是自签名证书，浏览器会显示安全警告。');
    console.log('   在 Chrome/Edge 中，点击"高级" -> "继续访问"即可。\n');
  });
});

