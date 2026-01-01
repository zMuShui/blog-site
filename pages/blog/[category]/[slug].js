import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import axios from 'axios';
import { getPostBySlugAndCategory } from '../../../lib/blog';

// 日期格式化
const formatDate = (dateString) => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${year}年${month}月${day}日`;
};

export default function BlogPost({ initialPostData, categoryId, slug }) {
  // 初始化默认值，避免undefined报错
  const defaultPostData = {
    title: '',
    content: '',
    date: '',
    category: { id: '', name: '', color: 'gray', icon: '📝' },
    likes: 0,
    comments: [],
    slug: '',
    toc: null,
  };

  const [postData, setPostData] = useState({ ...defaultPostData, ...initialPostData });
  const [likeCount, setLikeCount] = useState(postData.likes || 0);
  const [hasLiked, setHasLiked] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [commentsList, setCommentsList] = useState(postData.comments || []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const mathJaxReadyRef = useRef(false);
  const contentRef = useRef(null);
  const mathJaxLoadAttemptedRef = useRef(false);

  // MathJax加载处理函数
  const handleMathJaxLoad = () => {
    if (mathJaxLoadAttemptedRef.current) return;
    mathJaxLoadAttemptedRef.current = true;

    // 等待MathJax完全初始化
    const initMathJax = () => {
      if (typeof window === 'undefined' || !window.MathJax) {
        console.warn('MathJax未定义，延迟重试...');
        setTimeout(initMathJax, 200);
        return;
      }

      if (window.MathJax.startup && window.MathJax.startup.promise) {
        window.MathJax.startup.promise
          .then(() => {
            mathJaxReadyRef.current = true;
            console.log('MathJax加载完成');
            // 如果内容已加载，立即渲染公式
            if (postData.content) {
              setTimeout(() => {
                renderMath();
              }, 300);
            }
          })
          .catch(err => {
            console.error('MathJax初始化失败：', err);
            // 即使失败也标记为就绪，尝试渲染
            mathJaxReadyRef.current = true;
            setTimeout(() => {
              renderMath();
            }, 500);
          });
      } else {
        // 如果startup不存在，直接尝试
        mathJaxReadyRef.current = true;
        console.log('MathJax已加载（无startup）');
        setTimeout(() => {
          if (postData.content) {
            renderMath();
          }
        }, 500);
      }
    };

    // 延迟初始化，确保MathJax完全加载
    setTimeout(initMathJax, 100);
  };

  // 备用CDN加载函数
  const loadMathJaxFallback = () => {
    if (mathJaxLoadAttemptedRef.current) return;
    
    const fallbackCDNs = [
      'https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-chtml-full.js',
      'https://unpkg.com/mathjax@3/es5/tex-chtml-full.js',
      'https://polyfill.io/v3/polyfill.min.js?features=es6',
    ];

    let currentCDN = 0;
    
    const tryLoadCDN = () => {
      if (currentCDN >= fallbackCDNs.length) {
        console.error('所有MathJax CDN都加载失败');
        return;
      }

      const script = document.createElement('script');
      script.src = fallbackCDNs[currentCDN];
      script.async = true;
      script.onload = () => {
        console.log(`MathJax从备用CDN ${currentCDN + 1} 加载成功`);
        handleMathJaxLoad();
      };
      script.onerror = () => {
        console.warn(`备用CDN ${currentCDN + 1} 加载失败，尝试下一个...`);
        currentCDN++;
        tryLoadCDN();
      };
      document.head.appendChild(script);
    };

    tryLoadCDN();
  };

  // 加载最新数据
  const fetchLatestPostData = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      // 构建API URL，确保使用正确的路径
      const apiUrl = `/api/get-post?category=${encodeURIComponent(categoryId)}&slug=${encodeURIComponent(slug)}`;
      console.log('请求API:', apiUrl);
      
      const res = await axios.get(apiUrl, {
        timeout: 10000, // 10秒超时
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (res.data && res.data.success) {
        setPostData(res.data.data);
        setLikeCount(res.data.data.likes || 0);
        setCommentsList(res.data.data.comments || []);
        setError('');
      } else {
        const errorMsg = res.data?.message || '获取最新数据失败';
        console.error('API返回错误:', errorMsg);
        setError(errorMsg);
      }
    } catch (err) {
      console.error('客户端请求失败详情：', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        url: err.config?.url,
      });
      
      // 提供更详细的错误信息
      let errorMessage = '网络错误，无法获取最新数据';
      if (err.response) {
        // 服务器返回了错误响应
        const status = err.response.status;
        const serverMessage = err.response.data?.message || err.message;
        
        if (status === 500) {
          errorMessage = `服务器内部错误 (500): ${serverMessage}\n请检查服务器日志或联系管理员`;
        } else if (status === 404) {
          errorMessage = `未找到资源 (404): ${serverMessage}`;
        } else if (status === 403) {
          errorMessage = `访问被拒绝 (403): ${serverMessage}`;
        } else {
          errorMessage = `服务器错误 (${status}): ${serverMessage}`;
        }
        
        // 在控制台输出完整错误信息用于调试
        console.error('服务器错误详情:', {
          status,
          data: err.response.data,
          url: err.config?.url,
        });
      } else if (err.request) {
        // 请求已发出但没有收到响应
        errorMessage = '无法连接到服务器，请检查网络连接';
      } else if (err.code === 'ECONNABORTED') {
        errorMessage = '请求超时，请稍后重试';
      } else {
        errorMessage = `请求失败: ${err.message}`;
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // MathJax公式渲染函数（改进版，支持所有浏览器）
  const renderMath = () => {
    if (typeof window === 'undefined') return;
    
    if (window.MathJax) {
      // 方法1: 使用 typesetPromise (MathJax 3.x 推荐)
      if (typeof window.MathJax.typesetPromise === 'function') {
        window.MathJax.typesetPromise()
          .then(() => {
            console.log('公式渲染成功 (typesetPromise)');
          })
          .catch((err) => {
            console.error('公式渲染失败：', err);
            // 降级到其他方法
            tryRenderMathFallback();
          });
        return;
      }
      
      // 方法2: 使用 typeset (同步方法，兼容性更好)
      if (typeof window.MathJax.typeset === 'function') {
        try {
          window.MathJax.typeset();
          console.log('公式渲染成功 (typeset)');
          return;
        } catch (err) {
          console.error('公式渲染失败 (typeset)：', err);
        }
      }
      
      // 方法3: 等待 startup.promise
      if (window.MathJax.startup && window.MathJax.startup.promise) {
        window.MathJax.startup.promise
          .then(() => {
            if (window.MathJax.typesetPromise) {
              window.MathJax.typesetPromise()
                .then(() => console.log('公式渲染成功 (startup.promise)'))
                .catch(err => {
                  console.error('公式渲染失败：', err);
                  tryRenderMathFallback();
                });
            } else if (window.MathJax.typeset) {
              try {
                window.MathJax.typeset();
                console.log('公式渲染成功 (startup后typeset)');
              } catch (err) {
                console.error('公式渲染失败：', err);
              }
            }
          })
          .catch(err => {
            console.error('MathJax startup失败：', err);
            tryRenderMathFallback();
          });
        return;
      }
      
      // 方法4: 直接调用 typeset (最后尝试)
      tryRenderMathFallback();
    } else {
      console.warn('MathJax未加载，尝试重新加载...');
      // 如果 MathJax 未加载，延迟后重试
      setTimeout(() => {
        if (window.MathJax) {
          renderMath();
        }
      }, 1000);
    }
  };

  // 降级渲染方法
  const tryRenderMathFallback = () => {
    if (window.MathJax && window.MathJax.typeset) {
      try {
        window.MathJax.typeset();
        console.log('公式渲染成功 (降级方法)');
      } catch (err) {
        console.error('所有渲染方法都失败：', err);
      }
    }
  };

  // 初始化时加载数据（仅在客户端，且如果没有初始数据时）
  useEffect(() => {
    // 如果初始数据无效或为空，尝试从API获取
    if (!initialPostData || !initialPostData.title) {
      console.log('初始数据无效，从API获取数据');
      fetchLatestPostData();
    } else {
      // 即使有初始数据，也尝试获取最新数据（用于点赞数、评论等实时更新）
      fetchLatestPostData();
    }
  }, [categoryId, slug]);

  // 当内容更新且MathJax已准备好时，重新渲染公式
  useEffect(() => {
    if (mathJaxReadyRef.current && postData.content) {
      // 延迟一下确保DOM已更新
      setTimeout(() => {
        renderMath();
      }, 300);
    } else if (postData.content && !mathJaxReadyRef.current) {
      // 如果内容已加载但MathJax未就绪，等待MathJax加载
      const checkMathJax = setInterval(() => {
        if (mathJaxReadyRef.current || (window.MathJax && window.MathJax.startup)) {
          clearInterval(checkMathJax);
          mathJaxReadyRef.current = true;
          setTimeout(() => {
            renderMath();
          }, 300);
        }
      }, 200);
      
      // 10秒后停止检查
      setTimeout(() => {
        clearInterval(checkMathJax);
      }, 10000);
      
      return () => clearInterval(checkMathJax);
    }
  }, [postData.content]);

  // 点赞功能
  const handleLike = async () => {
    if (hasLiked || isLoading) return;
    const newLikeCount = likeCount + 1;
    setLikeCount(newLikeCount);
    setHasLiked(true);

    try {
      await axios.post('/api/update-post', {
        category: categoryId,
        slug,
        type: 'like',
        data: newLikeCount,
      });
      fetchLatestPostData();
    } catch (error) {
      setLikeCount(likeCount);
      setHasLiked(false);
      setSubmitMessage(`点赞失败：${error.response?.data?.message || '网络错误'}`);
      setTimeout(() => setSubmitMessage(''), 3000);
    }
  };

  // 评论提交功能
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentName.trim()) {
      setSubmitMessage('请输入昵称');
      setTimeout(() => setSubmitMessage(''), 3000);
      return;
    }
    if (!commentContent.trim()) {
      setSubmitMessage('请输入评论内容');
      setTimeout(() => setSubmitMessage(''), 3000);
      return;
    }
    if (isSubmitting || isLoading) return;

    const newComment = {
      id: Date.now(),
      name: commentName.trim(),
      content: commentContent.trim(),
      date: new Date().toISOString().split('T')[0],
    };
    const newComments = [...commentsList, newComment];

    setCommentsList(newComments);
    setIsSubmitting(true);
    setSubmitMessage('提交中...');
    setCommentName('');
    setCommentContent('');

    try {
      await axios.post('/api/update-post', {
        category: categoryId,
        slug,
        type: 'comment',
        data: newComments,
      });
      fetchLatestPostData();
      setSubmitMessage('评论提交成功！');
    } catch (error) {
      setCommentsList(postData.comments || []);
      const errMsg = error.response?.data?.message || '网络错误';
      setSubmitMessage(`提交失败：${errMsg}`);
      setCommentName(newComment.name);
      setCommentContent(newComment.content);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSubmitMessage(''), 3000);
    }
  };

  // 如果既没有初始数据也没有加载到数据，且没有错误，显示加载中
  // 如果有错误但没有数据，显示错误页面
  // 如果有数据（即使有错误），仍然显示内容，但显示错误提示

  // 生成目录HTML
  const renderToc = () => {
    if (!postData.toc || postData.toc.length === 0) return null;
    return (
      <nav className="toc my-6 p-4 bg-gray-50 border rounded-lg">
        <h2 className="text-lg font-bold mb-3 text-blue-600">目录</h2>
        <ul className="space-y-2">
          {postData.toc.map((item, index) => (
            <li key={index} style={{ paddingLeft: `${(item.level - 1) * 16}px` }}>
              <a 
                href={`#${item.id}`} 
                className="text-gray-700 hover:text-blue-600 hover:underline text-sm"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(item.id).scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-4xl">
      {/* 1. 在MathJax加载前设置配置 */}
      <Script
        id="mathjax-config"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.MathJax = {
              tex: {
                inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],
                displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']],
                processEscapes: true,
                tags: 'ams'
              },
              options: {
                skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
                ignoreHtmlClass: 'tex2jax_ignore',
                processHtmlClass: 'tex2jax_process'
              },
              startup: {
                ready: function() {
                  if (window.MathJax && window.MathJax.startup) {
                    window.MathJax.startup.defaultReady();
                    console.log('MathJax配置完成');
                  }
                }
              }
            };
          `
        }}
      />
      
      {/* 2. 加载MathJax（公式渲染）- 支持多个CDN备用源 */}
      <Script
        id="mathjax-loader"
        src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml-full.js"
        strategy="afterInteractive"
        onLoad={() => {
          handleMathJaxLoad();
        }}
        onError={(e) => {
          console.warn('主CDN加载失败，尝试备用CDN：', e);
          // 如果主CDN失败，尝试备用CDN
          loadMathJaxFallback();
        }}
      />
      
      {/* 2. 加载Mermaid（流程图） */}
      <Script
        src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"
        strategy="afterInteractive"
        onLoad={() => {
          if (window.mermaid) {
            window.mermaid.initialize({
              startOnLoad: true,
              theme: 'default',
              flowchart: { useMaxWidth: true, htmlLabels: true },
              themeVariables: { fontSize: '11px', fontFamily: 'Consolas, Arial' }
            });
          }
        }}
      />

      {/* 3. 紧凑排版CSS（支持打印） */}
      <style dangerouslySetInnerHTML={{ __html: `
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Microsoft YaHei', 'SimSun', Arial, sans-serif;
          font-size: 10.5pt; line-height: 1.5;
          max-width: 180mm; margin: 0 auto;
          color: #333;
        }
        /* 目录样式 */
        .toc { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; }
        .toc h2 { font-size: 16pt; margin-bottom: 10px; color: #2c3e50; border: none; }
        .toc ul { list-style: none; padding-left: 0; }
        .toc li { margin: 3px 0; line-height: 1.4; }
        /* 标题样式 */
        h1 { font-size: 18pt; color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 8px; margin: 25px 0 15px 0; }
        h2 { font-size: 14pt; color: #34495e; border-bottom: 1px solid #95a5a6; padding-bottom: 5px; margin: 20px 0 12px 0; }
        h3 { font-size: 12pt; color: #555; margin: 15px 0 10px 0; }
        h4 { font-size: 11pt; color: #666; margin: 12px 0 8px 0; }
        /* 段落样式 */
        p { margin: 8px 0; text-align: justify; line-height: 1.5; }
        /* 公式样式 */
        .math-display { margin: 10px 0; overflow-x: auto; text-align: center; }
        mjx-container { overflow-x: auto !important; }
        mjx-container[display="true"] { margin: 8px 0 !important; }
        /* 代码块样式 */
        pre { background: #f5f5f5; padding: 10px; border-radius: 3px; overflow-x: auto; margin: 10px 0; border-left: 3px solid #3498db; font-size: 9pt; }
        code { background: #f5f5f5; padding: 1px 4px; border-radius: 2px; font-family: 'Consolas', monospace; font-size: 9pt; color: #c7254e; }
        /* 表格样式 */
        table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 9.5pt; }
        th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
        th { background: #3498db; color: white; font-weight: bold; }
        tr:nth-child(even) { background: #f8f9fa; }
        /* 列表样式 */
        ul, ol { margin: 8px 0; padding-left: 25px; }
        li { margin: 4px 0; line-height: 1.4; }
        /* 引用样式 */
        blockquote { border-left: 3px solid #3498db; padding: 8px 15px; margin: 10px 0; background: #f9f9f9; font-style: italic; color: #555; }
        /* 链接样式 */
        a { color: #3498db; text-decoration: none; }
        a:hover { text-decoration: underline; }
        /* 图片样式 */
        img { max-width: 100%; height: auto; display: block; margin: 10px auto; }
        /* 打印样式（A4） */
        @media print {
          body { max-width: 100%; padding: 0; font-size: 10pt; }
          .toc { page-break-after: always; background: white; }
          h1, h2, h3, h4 { page-break-after: avoid; }
          table, pre, .math-display { page-break-inside: avoid; }
          a { color: #000; }
          a[href^="#"]::after { content: ""; }
        }
        @page { size: A4; margin: 20mm 25mm; }
        /* 返回顶部按钮 */
        .back-to-top {
          position: fixed; bottom: 20px; right: 20px;
          background: #3498db; color: white; padding: 10px 15px;
          border-radius: 5px; text-decoration: none; box-shadow: 0 2px 5px rgba(0,0,0,0.2);
          display: none; z-index: 100;
        }
        .back-to-top:hover { background: #2980b9; color: white; }
      `}} />

      {/* 返回顶部按钮 */}
      <a href="#" className="back-to-top" id="backToTop" onClick={(e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}>↑ 返回顶部</a>

      {/* 导航栏 */}
      <div className="mb-8 flex flex-wrap gap-4">
        <Link href="/" className="text-blue-600 hover:underline">
          回到主页
        </Link>
        <Link href="/blog" className="text-blue-600 hover:underline">
          博客列表
        </Link>
      </div>

      {/* 错误提示（如果有错误但仍有数据显示） */}
      {error && postData.title && (
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-yellow-800 text-sm">
            ⚠️ {error}
            <button
              onClick={fetchLatestPostData}
              className="ml-2 text-yellow-600 hover:text-yellow-800 underline"
            >
              重试
            </button>
          </p>
        </div>
      )}

      {/* 如果没有任何数据且没有在加载，显示错误 */}
      {!isLoading && !postData.title && error && (
        <div className="container mx-auto p-8 text-center">
          <div className="max-w-md mx-auto">
            <p className="text-red-500 mb-4 text-lg">{error}</p>
            <p className="text-gray-600 mb-6 text-sm">
              请检查网络连接或稍后重试
            </p>
            <button
              onClick={fetchLatestPostData}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              重试
            </button>
          </div>
        </div>
      )}

      {/* 加载状态 */}
      {isLoading && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-gray-600">加载中...</p>
        </div>
      )}

      {/* 博客内容 */}
      {!isLoading && postData.title && (
        <>
          <header className="mb-8">
            <span className={`inline-block px-3 py-1 rounded-full text-sm mb-4 ${
              `bg-${postData.category.color}-100 text-${postData.category.color}-800`
            }`}>
              {postData.category.icon} {postData.category.name}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold mb-4 text-gray-900">{postData.title}</h1>
            <div className="flex items-center gap-4 text-gray-500 text-sm">
              <span>📅 {formatDate(postData.date)}</span>
              <button
                onClick={handleLike}
                className="flex items-center gap-1 hover:text-red-500 transition-colors"
                disabled={hasLiked || isLoading}
              >
                <span>{hasLiked ? '❤️' : '👍'}</span>
                <span>{likeCount} 人喜欢</span>
              </button>
            </div>
          </header>

          {/* 目录（有标题才显示） */}
          {renderToc()}

          {/* 博客主体内容（含公式、表格、Mermaid） */}
          <article className="mb-12" ref={contentRef}>
            <div dangerouslySetInnerHTML={{ __html: postData.content || '<p>暂无内容</p>' }} />
          </article>

          {/* 评论区 */}
          <section className="border-t border-gray-200 pt-8">
            <h2 className="text-2xl font-bold mb-6">评论区</h2>

            <form onSubmit={handleCommentSubmit} className="mb-8 p-6 border border-gray-200 rounded-xl">
              <h3 className="text-lg font-semibold mb-4">发表评论</h3>
              
              <div className="mb-4">
                <label htmlFor="commentName" className="block text-sm font-medium text-gray-700 mb-1">
                  昵称
                </label>
                <input
                  type="text"
                  id="commentName"
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="请输入你的昵称"
                  disabled={isSubmitting || isLoading}
                />
              </div>

              <div className="mb-4">
                <label htmlFor="commentContent" className="block text-sm font-medium text-gray-700 mb-1">
                  评论内容
                </label>
                <textarea
                  id="commentContent"
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                  placeholder="分享你的想法..."
                  disabled={isSubmitting || isLoading}
                />
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  className="bg-black text-white px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors"
                  disabled={isSubmitting || isLoading}
                >
                  {isSubmitting ? '提交中...' : '提交评论'}
                </button>
                {submitMessage && (
                  <span className={`text-sm ${
                    submitMessage.includes('成功') ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {submitMessage}
                  </span>
                )}
              </div>
            </form>

            <div>
              <h3 className="text-lg font-semibold mb-4">
                {commentsList.length} 条评论
              </h3>
              {commentsList.length > 0 ? (
                <div className="space-y-6">
                  {Array.isArray(commentsList) && commentsList.map((comment) => (
                    <div key={comment.id} className="p-4 border border-gray-100 rounded-lg bg-gray-50">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{comment.name}</span>
                        <span className="text-xs text-gray-500">{formatDate(comment.date)}</span>
                      </div>
                      <p className="text-gray-700">{comment.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  暂无评论，快来沙发～
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* 平滑滚动+返回顶部显示逻辑 */}
      <script dangerouslySetInnerHTML={{ __html: `
        // 滚动显示返回顶部按钮
        window.addEventListener('scroll', function() {
          const backToTop = document.getElementById('backToTop');
          backToTop.style.display = window.pageYOffset > 300 ? 'block' : 'none';
        });
        // 目录平滑跳转
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
          anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          });
        });
      `}} />
    </div>
  );
}

// 服务端获取初始数据
export async function getServerSideProps({ params }) {
  try {
    const { category, slug } = params;
    
    if (!category || !slug) {
      console.error('缺少必要参数:', { category, slug });
      return { notFound: true };
    }
    
    const initialPostData = getPostBySlugAndCategory(slug, category);
    
    // 如果获取的数据无效，返回404
    if (!initialPostData || !initialPostData.title) {
      console.error('未找到博客文章:', { category, slug });
      return { notFound: true };
    }
    
    return {
      props: {
        initialPostData,
        categoryId: category,
        slug,
      },
    };
  } catch (error) {
    console.error('获取初始博客数据失败：', {
      error: error.message,
      stack: error.stack,
      params,
    });
    
    // 在生产环境中，如果服务端获取失败，仍然返回页面，让客户端尝试获取
    // 这样可以避免因为服务端文件系统问题导致整个页面无法访问
    return {
      props: {
        initialPostData: null,
        categoryId: params?.category || '',
        slug: params?.slug || '',
      },
    };
  }
}