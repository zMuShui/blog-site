import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  // 设置CORS头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // 处理OPTIONS预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: '仅支持GET请求' });
  }

  try {
    const filePath = path.join(process.cwd(), 'data/records.json');
    
    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      return res.status(200).json({
        success: true,
        data: {
          hours: Array(24).fill(null).map((_, i) => ({
            hour: i,
            hasRecord: false,
            records: [],
          })),
        },
      });
    }

    const jsonData = fs.readFileSync(filePath, 'utf8');
    const records = JSON.parse(jsonData);

    // 获取今天的日期
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // 初始化24小时数组
    const hoursData = Array(24).fill(null).map((_, i) => ({
      hour: i,
      hasRecord: false,
      records: [],
    }));

    // 筛选今天的记录并按小时分组
    records.forEach(record => {
      if (!record.time) return;
      
      // 检查记录是否是今天的（支持多种时间格式）
      // 格式1: "2026-01-02 01:00"
      // 格式2: "2026-01-02 - 01:00"
      // 格式3: "01:00" (假设是今天的)
      const timeStr = record.time.trim();
      let isToday = false;
      let hourStr = '';

      // 检查是否包含今天的日期
      if (timeStr.includes(todayStr)) {
        isToday = true;
        // 提取小时（处理 "2026-01-02 - 01:00" 或 "2026-01-02 01:00" 格式）
        if (timeStr.includes(' - ')) {
          // 格式: "2026-01-02 - 01:00"
          const parts = timeStr.split(' - ');
          if (parts.length > 1) {
            hourStr = parts[1].split(':')[0] || '';
          }
        } else if (timeStr.includes(' ')) {
          // 格式: "2026-01-02 01:00"
          const parts = timeStr.split(' ');
          if (parts.length > 1) {
            hourStr = parts[parts.length - 1].split(':')[0] || '';
          }
        }
      } else if (timeStr.match(/^\d{1,2}:\d{2}/)) {
        // 格式: "01:00" (只有时间，假设是今天的)
        isToday = true;
        hourStr = timeStr.split(':')[0] || '';
      }

      if (isToday) {
        const hour = parseInt(hourStr, 10);
        
        if (!isNaN(hour) && hour >= 0 && hour < 24) {
          hoursData[hour].hasRecord = true;
          hoursData[hour].records.push({
            time: record.time,
            tag: record.tag || '',
            content: record.content || '',
            duration: record.duration || 0,
          });
        }
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        hours: hoursData,
        date: todayStr,
      },
    });
  } catch (error) {
    console.error('获取今日记录失败：', error);
    
    // 返回空的24小时数据
    return res.status(200).json({
      success: true,
      data: {
        hours: Array(24).fill(null).map((_, i) => ({
          hour: i,
          hasRecord: false,
          records: [],
        })),
      },
    });
  }
}

