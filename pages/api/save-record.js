import fs from 'fs';
import path from 'path';

export default function handler(req, res) {
  // 设置CORS头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // 处理OPTIONS预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: '只允许POST请求' });
  }

  try {
    const { records } = req.body;

    if (!records || !Array.isArray(records)) {
      return res.status(400).json({ 
        success: false, 
        message: '请求数据格式错误：records 必须是数组' 
      });
    }

    const filePath = path.join(process.cwd(), 'data/records.json');
    const dataDir = path.dirname(filePath);

    // 确保 data 目录存在
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // 写入更新后的记录到JSON文件
    const jsonData = JSON.stringify(records, null, 2);
    fs.writeFileSync(filePath, jsonData, 'utf8');

    console.log(`记录已保存：${records.length} 条记录写入 ${filePath}`);

    return res.status(200).json({ 
      success: true,
      message: '保存成功',
      count: records.length,
    });
  } catch (error) {
    console.error('保存记录失败：', {
      error: error.message,
      stack: error.stack,
      body: req.body,
    });

    return res.status(500).json({ 
      success: false,
      message: `保存失败：${error.message}`,
    });
  }
}