import axios from 'axios';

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
    // 调用 uapis.cn API 获取天气
    // 深圳的adcode是440300
    const response = await axios.get('https://uapis.cn/api/v1/misc/weather', {
      params: {
        city: '深圳',
        adcode: '440300',
      },
      timeout: 5000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
      },
    });

    // 解析API响应
    // API返回格式: {"province":"广东省","city":"深圳市","adcode":"440300","weather":"晴","temperature":14,"wind_direction":"东北风","wind_power":"3","humidity":59,"report_time":"2026-01-02 00:48:00"}
    let weatherData = response.data;

    // 提取天气信息
    const weather = {
      city: weatherData?.city || '深圳',
      weather: weatherData?.weather || '未知',
      temperature: weatherData?.temperature ? `${weatherData.temperature}°C` : '',
      humidity: weatherData?.humidity ? `湿度 ${weatherData.humidity}%` : '',
      wind: weatherData?.wind_direction && weatherData?.wind_power 
        ? `${weatherData.wind_direction} ${weatherData.wind_power}级` 
        : weatherData?.wind_direction || '',
    };

    return res.status(200).json({
      success: true,
      data: weather,
    });
  } catch (error) {
    console.error('获取天气失败：', error.message);
    
    // 返回默认天气信息
    return res.status(200).json({
      success: true,
      data: {
        city: '深圳',
        weather: '晴',
        temperature: '25°C',
        humidity: '',
        wind: '',
      },
    });
  }
}

