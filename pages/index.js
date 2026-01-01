import { useState, useEffect } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { getAllPosts, getAllCategories } from '../lib/blog';

// 友情链接配置
const friendLinks = [
  { name: 'CSDN主页', url: 'https://blog.csdn.net/m0_66818696?spm=1000.2115.3001.5343', desc: '加个关注' },
  { name: 'GitHub主页', url: 'https://github.com/zMuShui', desc: '请狠狠star' },
  { name: 'B站主页', url: 'https://space.bilibili.com/358472917?spm_id_from=333.1007.0.0', desc: '求三连' }
];

// 日期格式化
const formatDate = (dateString) => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${year}年${month}月${day}日`;
};

// 获取今天的日期
const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const weekday = weekdays[today.getDay()];
  return {
    date: `${year}年${month}月${day}日`,
    weekday,
    day: day,
    month: month,
    year: year,
  };
};

export default function Home({ blogCards, cocktailPost }) {
  // 名人名言状态
  const [quote, setQuote] = useState({ quote: '', author: '' });
  const [quoteLoading, setQuoteLoading] = useState(true);
  
  // 天气状态
  const [weather, setWeather] = useState({ city: '深圳', weather: '', temperature: '' });
  const [weatherLoading, setWeatherLoading] = useState(true);
  
  // 时间记录状态
  const [todayRecords, setTodayRecords] = useState({ hours: [] });
  const [recordsLoading, setRecordsLoading] = useState(true);
  
  // 滚动状态：控制左上角卡片的显示/隐藏
  const [isScrolled, setIsScrolled] = useState(false);
  
  // 今天的日期
  const todayInfo = getTodayDate();

  // 获取名人名言
  useEffect(() => {
    const fetchQuote = async () => {
      try {
        setQuoteLoading(true);
        const response = await axios.get('/api/get-quote', {
          timeout: 5000,
          headers: {
            'Cache-Control': 'no-cache',
          },
        });
        
        if (response.data && response.data.success) {
          setQuote(response.data.data);
        } else {
          setQuote({
            quote: '生活就像一盒巧克力，你永远不知道下一颗是什么味道。',
            author: '《阿甘正传》',
          });
        }
      } catch (error) {
        console.error('获取名言失败：', error);
        setQuote({
          quote: '生活就像一盒巧克力，你永远不知道下一颗是什么味道。',
          author: '《阿甘正传》',
        });
      } finally {
        setQuoteLoading(false);
      }
    };

    fetchQuote();
    const interval = setInterval(fetchQuote, 24 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // 获取天气
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setWeatherLoading(true);
        const response = await axios.get('/api/get-weather', {
          timeout: 5000,
          headers: {
            'Cache-Control': 'no-cache',
          },
        });
        
        if (response.data && response.data.success) {
          setWeather(response.data.data);
        } else {
          setWeather({
            city: '深圳',
            weather: '晴',
            temperature: '25°C',
          });
        }
      } catch (error) {
        console.error('获取天气失败：', error);
        setWeather({
          city: '深圳',
          weather: '晴',
          temperature: '25°C',
        });
      } finally {
        setWeatherLoading(false);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // 获取今天的时间记录
  useEffect(() => {
    const fetchTodayRecords = async () => {
      try {
        setRecordsLoading(true);
        const response = await axios.get('/api/get-today-records', {
          timeout: 5000,
          headers: {
            'Cache-Control': 'no-cache',
          },
        });
        
        if (response.data && response.data.success) {
          setTodayRecords(response.data.data);
        } else {
          setTodayRecords({ hours: Array(24).fill(null).map((_, i) => ({ hour: i, hasRecord: false, records: [] })) });
        }
      } catch (error) {
        console.error('获取时间记录失败：', error);
        // 即使失败也设置默认值，确保页面正常显示
        setTodayRecords({ 
          hours: Array(24).fill(null).map((_, i) => ({ 
            hour: i, 
            hasRecord: false, 
            records: [] 
          })) 
        });
      } finally {
        setRecordsLoading(false);
      }
    };

    fetchTodayRecords();
    
    // 每5分钟更新一次
    const interval = setInterval(fetchTodayRecords, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // 监听滚动事件，控制左上角卡片的显示/隐藏
  useEffect(() => {
    const handleScroll = () => {
      // 当滚动超过100px时隐藏，否则显示
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setIsScrolled(scrollTop > 100);
    };

    // 初始检查
    handleScroll();

    // 添加滚动监听
    window.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 无博客时显示
  if (blogCards.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        {/* 左上角：标题和名言（移动端包含导航按钮） */}
        <div className={`fixed top-4 left-4 right-4 md:top-6 md:left-6 md:right-auto z-30 md:max-w-xs bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-gray-100 transition-all duration-300 ${
          isScrolled ? 'opacity-0 pointer-events-none translate-y-[-20px]' : 'opacity-100 pointer-events-auto translate-y-0'
        }`}>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1">
              <h2 className="text-lg font-bold text-gray-800">
                Hi,
              </h2>
              <h2 className="text-lg font-bold text-gray-800">
                这里是木水的生活
              </h2>
            </div>
            {/* 移动端导航按钮 */}
            <div className="flex gap-2 md:hidden flex-shrink-0">
              <Link 
                href="/records" 
                className="bg-gray-900 text-white px-3 py-1.5 rounded-full text-xs font-medium hover:bg-gray-800 transition-all shadow-md whitespace-nowrap"
              >
                查看记录
              </Link>
            </div>
          </div>
          {quoteLoading ? (
            <p className="text-xs text-gray-400">加载中...</p>
          ) : (
            <div className="text-xs text-gray-600 leading-relaxed">
              <p className="italic">{quote.quote}</p>
              {quote.author && (
                <p className="mt-2 text-gray-400 text-[10px]">
                  —— {quote.author}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 桌面端导航链接 */}
        <div className="hidden md:flex fixed top-6 right-6 z-20 gap-2">
          <Link href="/records" className="bg-gray-900 text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-gray-800 transition-all shadow-md">
            查看记录
          </Link>
        </div>

        {/* 中间：日期和天气 */}
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="mb-8">
              <div className="text-8xl md:text-9xl font-black text-gray-900 mb-4 tracking-tight">
                {todayInfo.day}
              </div>
              <div className="text-2xl md:text-3xl text-gray-600 font-medium">
                {todayInfo.month}月 {todayInfo.year}
              </div>
              <div className="text-xl md:text-2xl text-gray-500 mt-2">
                {todayInfo.weekday}
              </div>
            </div>
            {weatherLoading ? (
              <div className="text-xl text-gray-400">加载天气中...</div>
            ) : (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="text-4xl md:text-5xl font-bold text-blue-600 mb-2">
                  {weather.weather}
                </div>
                <div className="text-3xl md:text-4xl font-semibold text-gray-700">
                  {weather.temperature}
                </div>
                <div className="text-sm text-gray-500 mt-2">
                  {weather.city}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 友情链接 - 移到页面底部（正常文档流） */}
        <div className="w-full bg-white/90 backdrop-blur-md border-t border-gray-200 p-6 mt-16">
          <div className="container mx-auto max-w-7xl">
            <h3 className="text-lg font-bold text-center mb-4 text-gray-900">友情链接</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {friendLinks.map((link, index) => (
                <a key={index} href={link.url} target="_blank" rel="noopener noreferrer" className="text-center p-3 rounded-lg hover:bg-gray-100 transition-colors">
                  <span className="block font-medium text-sm text-gray-900">{link.name}</span>
                  <span className="block text-xs text-gray-500 mt-1">{link.desc}</span>
                </a>
              ))}
            </div>
            <p className="text-center text-xs text-gray-500 mt-4">© {new Date().getFullYear()} 我的主页 | 友情链接持续更新中</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 左上角：标题和名言（移动端包含导航按钮） */}
      <div className={`fixed top-4 left-4 right-4 md:top-6 md:left-6 md:right-auto z-30 md:max-w-xs bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-gray-100 transition-all duration-300 ${
        isScrolled ? 'opacity-0 pointer-events-none translate-y-[-20px]' : 'opacity-100 pointer-events-auto translate-y-0'
      }`}>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-800">
              Hi,
            </h2>
            <h2 className="text-lg font-bold text-gray-800">
              这里是木水的生活
            </h2>
          </div>
          {/* 移动端导航按钮 */}
          <div className="flex gap-2 md:hidden flex-shrink-0">
            <Link 
              href="/records" 
              className="bg-gray-900 text-white px-3 py-1.5 rounded-full text-xs font-medium hover:bg-gray-800 transition-all shadow-md whitespace-nowrap"
            >
              查看记录
            </Link>
            <Link 
              href="/blog" 
              className="bg-gray-900 text-white px-3 py-1.5 rounded-full text-xs font-medium hover:bg-gray-800 transition-all shadow-md whitespace-nowrap"
            >
              全部博客
            </Link>
          </div>
        </div>
        {quoteLoading ? (
          <p className="text-xs text-gray-400">加载中...</p>
        ) : (
          <div className="text-xs text-gray-600 leading-relaxed">
            <p className="italic">{quote.quote}</p>
            {quote.author && (
              <p className="mt-2 text-gray-400 text-[10px]">
                —— {quote.author}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 桌面端导航链接 */}
      <div className="hidden md:flex fixed top-6 right-6 z-20 gap-2">
        <Link 
          href="/records" 
          className="bg-gray-900 text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-gray-800 transition-all shadow-md"
        >
          查看记录
        </Link>
        <Link 
          href="/blog" 
          className="bg-gray-900 text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-gray-800 transition-all shadow-md"
        >
          全部博客
        </Link>
      </div>

      {/* 主要内容区域 */}
      <div className="container mx-auto max-w-7xl pt-32 md:pt-24 pb-32 px-4">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* 左侧：3篇最新博客 */}
          <div className="xl:col-span-4 space-y-6 order-1">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1 h-8 bg-gradient-to-b from-blue-500 to-purple-500 rounded-full"></div>
              <h3 className="text-3xl font-bold text-gray-900">最新博客</h3>
        </div>
            {blogCards.slice(0, 3).map((blog, index) => (
              <Link key={index} href={`/blog/${blog.category.id}/${blog.slug}`}>
                <div className="group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-100">
            {/* 分类标签 */}
                  <div className="relative">
                    <div className="absolute top-4 left-4 z-0 md:z-10">
                      <span className={`text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 font-medium shadow-sm ${
                        `bg-${blog.category.color}-100 text-${blog.category.color}-800`
                      }`}>
                        <span>{blog.category.icon}</span>
                        <span>{blog.category.name}</span>
              </span>
            </div>

            {/* 封面图/分类图标 */}
                    <div className="h-48 w-full overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center relative">
                      {blog.coverImage ? (
                        <img
                          src={blog.coverImage}
                          alt={blog.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <span className="text-6xl text-gray-300">{blog.category.icon}</span>
                      )}
                    </div>
                  </div>

                  {/* 卡片文字内容 */}
                  <div className="p-5">
                    <div className="text-xs text-gray-500 mb-3 flex items-center gap-2">
                      <span>📅</span>
                      <span>{formatDate(blog.date)}</span>
                    </div>
                    <h3 className="text-xl font-bold mb-2 line-clamp-2 text-gray-900 group-hover:text-blue-600 transition-colors">
                      {blog.title}
                    </h3>
                    <p className="text-gray-600 text-sm line-clamp-2 mb-4 leading-relaxed">
                      {blog.excerpt}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        <span>👍</span>
                        <span>{blog.likes || 0} 人喜欢</span>
                      </div>
                      <span className="text-xs text-blue-600 font-medium group-hover:translate-x-1 transition-transform inline-block">
                        阅读更多 →
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* 中间：日期和天气（大字显示） */}
          <div className="xl:col-span-5 flex items-center justify-center min-h-[60vh] xl:min-h-[80vh] order-2">
            <div className="text-center w-full max-w-2xl">
              {/* 日期卡片 */}
              <div className="bg-white/90 backdrop-blur-md rounded-3xl p-12 shadow-2xl border border-gray-100 mb-8">
                <div className="mb-6">
                  <div className="text-9xl md:text-[12rem] font-black text-transparent bg-clip-text bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 mb-4 leading-none">
                    {todayInfo.day}
                  </div>
                  <div className="text-4xl md:text-5xl text-gray-700 font-bold mb-2">
                    {todayInfo.month}月 {todayInfo.year}
                  </div>
                  <div className="text-2xl md:text-3xl text-gray-500 font-medium">
                    {todayInfo.weekday}
                  </div>
                </div>
              </div>

              {/* 天气卡片 */}
              {weatherLoading ? (
                <div className="bg-white/90 backdrop-blur-md rounded-3xl p-8 shadow-2xl border border-gray-100">
                  <div className="text-xl text-gray-400">加载天气中...</div>
                </div>
              ) : (
                <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl p-10 shadow-2xl text-white">
                  <div className="text-5xl md:text-6xl font-bold mb-4">
                    {weather.weather}
                  </div>
                  <div className="text-6xl md:text-7xl font-black mb-4">
                    {weather.temperature}
                  </div>
                  <div className="text-xl md:text-2xl opacity-90 flex items-center justify-center gap-2">
                    <span>📍</span>
                    <span>{weather.city}</span>
                  </div>
                  {weather.humidity && (
                    <div className="mt-4 text-lg opacity-80">
                      {weather.humidity}
                    </div>
                  )}
                  {weather.wind && (
                    <div className="mt-2 text-lg opacity-80">
                      🌬️ {weather.wind}
                    </div>
                  )}
                </div>
              )}
            </div>
            </div>

          {/* 右侧：时间记录卡片和今日推荐酒单 */}
          <div className="xl:col-span-3 order-3 mt-8 xl:mt-0 space-y-6">
            {/* 今日时间记录卡片 */}
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-1 h-6 bg-gradient-to-b from-green-500 to-emerald-500 rounded-full"></div>
                <h3 className="text-lg font-bold text-gray-900">今日时间记录</h3>
              </div>
              
              {recordsLoading ? (
                <div className="text-center py-8 text-gray-400 text-sm">加载中...</div>
              ) : (
                <>
                  {/* 24小时时间轴 */}
                  <div className="mb-4">
                    <div className="text-xs text-gray-500 mb-2">24小时活动</div>
                    <div className="grid grid-cols-12 gap-1">
                      {todayRecords.hours && todayRecords.hours.length > 0 ? (
                        todayRecords.hours.map((hourData, index) => (
                          <div
                            key={index}
                            className={`aspect-square rounded transition-all hover:scale-110 cursor-pointer ${
                              hourData.hasRecord
                                ? 'bg-green-500 hover:bg-green-600 shadow-sm'
                                : 'bg-gray-200 hover:bg-gray-300'
                            }`}
                            title={`${String(hourData.hour).padStart(2, '0')}:00 - ${hourData.hasRecord ? '有记录' : '无记录'}`}
                          />
                        ))
                      ) : (
                        Array(24).fill(null).map((_, i) => (
                          <div
                            key={i}
                            className="aspect-square rounded bg-gray-200"
                            title={`${String(i).padStart(2, '0')}:00`}
                          />
                        ))
                      )}
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 mt-2">
                      <span>0时</span>
                      <span>12时</span>
                      <span>23时</span>
                    </div>
                  </div>

                  {/* 统计信息 */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between text-sm mb-3">
                      <span className="text-gray-600">有记录</span>
                      <span className="font-semibold text-gray-900">
                        {todayRecords.hours?.filter(h => h.hasRecord).length || 0} / 24 小时
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded bg-green-500"></div>
                        <span className="text-gray-500">有活动</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded bg-gray-200"></div>
                        <span className="text-gray-500">无活动</span>
                      </div>
                    </div>
                  </div>

                  {/* 记录详情（显示最近几个有记录的小时） */}
                  {todayRecords.hours && todayRecords.hours.some(h => h.hasRecord) && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="text-xs text-gray-500 mb-2 font-medium">最近活动</div>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {todayRecords.hours
                          .filter(h => h.hasRecord && h.records.length > 0)
                          .slice(-5)
                          .reverse()
                          .map((hourData, idx) => (
                            <div key={idx} className="text-xs">
                              <div className="font-medium text-gray-700 mb-1">
                                {String(hourData.hour).padStart(2, '0')}:00
                              </div>
                              {hourData.records.slice(0, 2).map((record, rIdx) => (
                                <div key={rIdx} className="text-gray-600 ml-2 truncate">
                                  • {record.content || record.tag || '记录'} ({record.duration}分钟)
                                </div>
                              ))}
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              
              {/* 查看全部记录链接 */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <Link
                  href="/records"
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 transition-colors"
                >
                  查看全部记录 →
                </Link>
              </div>
            </div>

            {/* 今日推荐酒单卡片 */}
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-gray-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-1 h-6 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></div>
                <h3 className="text-lg font-bold text-gray-900">今日推荐酒单</h3>
              </div>
              
              {cocktailPost ? (
                <Link href={`/blog/${cocktailPost.category.id}/${cocktailPost.slug}`}>
                  <div className="group bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-purple-100">
                    {/* 分类标签 */}
                    <div className="relative">
                      <div className="absolute top-3 left-3 z-0 md:z-10">
                        <span className="text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 font-medium shadow-sm bg-purple-100 text-purple-800">
                          <span>{cocktailPost.category.icon}</span>
                          <span>{cocktailPost.category.name}</span>
                        </span>
                      </div>

                      {/* 封面图/分类图标 */}
                      <div className="h-40 w-full overflow-hidden bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center relative">
                        {cocktailPost.coverImage ? (
                          <img
                            src={cocktailPost.coverImage}
                            alt={cocktailPost.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <span className="text-5xl text-purple-300">{cocktailPost.category.icon}</span>
                        )}
                      </div>
                    </div>

                    {/* 卡片文字内容 */}
                    <div className="p-4">
                      <div className="text-xs text-gray-500 mb-2 flex items-center gap-2">
                        <span>📅</span>
                        <span>{formatDate(cocktailPost.date)}</span>
                      </div>
                      <h3 className="text-lg font-bold mb-2 line-clamp-2 text-gray-900 group-hover:text-purple-600 transition-colors">
                        {cocktailPost.title}
                      </h3>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-3 leading-relaxed">
                        {cocktailPost.excerpt}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-500 flex items-center gap-1">
                          <span>👍</span>
                          <span>{cocktailPost.likes || 0} 人喜欢</span>
                        </div>
                        <span className="text-xs text-purple-600 font-medium group-hover:translate-x-1 transition-transform inline-block">
                          查看配方 →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="text-center py-8 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
                  <div className="text-4xl mb-2">🍸</div>
                  <p>暂无推荐酒单</p>
                  <Link href="/blog/cocktail" className="text-purple-600 hover:underline text-xs mt-2 inline-block">
                    查看全部调酒博客 →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 友情链接区域 - 移到页面底部（正常文档流） */}
      <div className="w-full bg-white/95 backdrop-blur-md border-t border-gray-200 p-6 mt-16 shadow-lg">
        <div className="container mx-auto max-w-7xl">
          <h3 className="text-lg font-bold text-center mb-4 text-gray-900">友情链接</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {friendLinks.map((link, index) => (
              <a
                key={index}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-center p-3 rounded-xl hover:bg-gray-100 transition-all hover:scale-105"
              >
                <span className="block font-medium text-sm text-gray-900">{link.name}</span>
                <span className="block text-xs text-gray-500 mt-1">{link.desc}</span>
              </a>
            ))}
          </div>
          <p className="text-center text-xs text-gray-500 mt-4">
            © {new Date().getFullYear()} 我的主页 | 友情链接持续更新中
          </p>
        </div>
      </div>
    </div>
  );
}

// 服务器端获取最新博客（取3篇）和调酒博客
export async function getStaticProps() {
  const allPosts = getAllPosts();
  const allCategories = getAllCategories();

  // 排序：按日期倒序，取最新3篇
  const latestBlogs = [...allPosts]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 3);

  // 获取调酒类别的博客（按日期倒序，取最新1篇作为今日推荐）
  const cocktailPosts = getAllPosts('cocktail')
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 1);

  return {
    props: {
      blogCards: latestBlogs,
      cocktailPost: cocktailPosts.length > 0 ? cocktailPosts[0] : null,
      allCategories,
    },
    revalidate: 60, // 每60秒更新一次数据
  };
}
