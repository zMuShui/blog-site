import axios from 'axios';

// 本地名言库（根据日期选择，每天固定显示一条）
const quotes = [
  { quote: '生活就像一盒巧克力，你永远不知道下一颗是什么味道。', author: '《阿甘正传》' },
  { quote: '路漫漫其修远兮，吾将上下而求索。', author: '屈原' },
  { quote: '不积跬步，无以至千里；不积小流，无以成江海。', author: '荀子' },
  { quote: '人生没有彩排，每一天都是现场直播。', author: '未知' },
  { quote: '今天的努力，是明天的幸运。', author: '未知' },
  { quote: '山重水复疑无路，柳暗花明又一村。', author: '陆游' },
  { quote: '宝剑锋从磨砺出，梅花香自苦寒来。', author: '《警世贤文》' },
  { quote: '海内存知己，天涯若比邻。', author: '王勃' },
  { quote: '会当凌绝顶，一览众山小。', author: '杜甫' },
  { quote: '长风破浪会有时，直挂云帆济沧海。', author: '李白' },
  { quote: '天生我材必有用，千金散尽还复来。', author: '李白' },
  { quote: '纸上得来终觉浅，绝知此事要躬行。', author: '陆游' },
  { quote: '问渠那得清如许，为有源头活水来。', author: '朱熹' },
  { quote: '沉舟侧畔千帆过，病树前头万木春。', author: '刘禹锡' },
  { quote: '不畏浮云遮望眼，自缘身在最高层。', author: '王安石' },
  { quote: '千磨万击还坚劲，任尔东西南北风。', author: '郑燮' },
  { quote: '落红不是无情物，化作春泥更护花。', author: '龚自珍' },
  { quote: '横看成岭侧成峰，远近高低各不同。', author: '苏轼' },
  { quote: '欲穷千里目，更上一层楼。', author: '王之涣' },
  { quote: '少壮不努力，老大徒伤悲。', author: '《长歌行》' },
  { quote: '业精于勤，荒于嬉；行成于思，毁于随。', author: '韩愈' },
  { quote: '读书破万卷，下笔如有神。', author: '杜甫' },
  { quote: '学而时习之，不亦说乎？', author: '孔子' },
  { quote: '三人行，必有我师焉。', author: '孔子' },
  { quote: '己所不欲，勿施于人。', author: '孔子' },
  { quote: '工欲善其事，必先利其器。', author: '孔子' },
  { quote: '千里之行，始于足下。', author: '老子' },
  { quote: '知者不惑，仁者不忧，勇者不惧。', author: '孔子' },
  { quote: '天行健，君子以自强不息。', author: '《周易》' },
  { quote: '地势坤，君子以厚德载物。', author: '《周易》' },
];

// 根据日期获取当天的名言（每天固定显示同一条）
function getDailyQuote() {
  const today = new Date();
  const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
  const index = dayOfYear % quotes.length;
  return quotes[index];
}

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
    // 首先尝试从外部API获取
    const apiEndpoints = [
      'https://uapis.cn/api/v1/saying',
      'https://api.uapis.cn/api/v1/saying',
    ];

    let externalQuote = null;

    for (const endpoint of apiEndpoints) {
      try {
        const response = await axios.get(endpoint, {
          timeout: 2000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'application/json',
          },
        });

        if (response.data) {
          let quote = '';
          let author = '';

          // 解析响应 - uapis.cn API返回格式: {"text":"名言内容"}
          if (response.data.text) {
            quote = response.data.text;
            author = response.data.author || response.data.from || '';
          } else if (typeof response.data === 'string') {
            quote = response.data;
          } else if (response.data.data) {
            quote = response.data.data.text || response.data.data.content || response.data.data.saying || response.data.data;
            author = response.data.data.author || response.data.data.from || '';
          } else if (response.data.content) {
            quote = response.data.content;
            author = response.data.author || response.data.from || '';
          } else if (response.data.saying) {
            quote = response.data.saying;
            author = response.data.author || response.data.from || '';
          }

          if (quote) {
            externalQuote = { quote, author: author || '未知' };
            break;
          }
        }
      } catch (error) {
        // 继续尝试下一个端点
        continue;
      }
    }

    // 如果外部API成功，使用外部API的结果；否则使用本地名言库
    const finalQuote = externalQuote || getDailyQuote();

    return res.status(200).json({
      success: true,
      data: finalQuote,
    });
  } catch (error) {
    console.error('获取名言失败：', error.message);
    
    // 如果所有方法都失败，使用本地名言库
    const fallbackQuote = getDailyQuote();
    
    return res.status(200).json({
      success: true,
      data: fallbackQuote,
    });
  }
}

