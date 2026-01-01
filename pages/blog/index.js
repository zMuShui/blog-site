import { useState } from 'react';
import Link from 'next/link';
import { getAllPosts, getAllCategories } from '../../lib/blog';

// 日期格式化函数
const formatDate = (dateString) => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${year}年${month}月${day}日`;
};

export default function BlogList({ allPosts, allCategories }) {
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const filteredPosts = activeCategoryId === 'all'
    ? allPosts
    : allPosts.filter(post => post.category.id === activeCategoryId);

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-7xl">
      {/* 导航 */}
      <div className="mb-8">
        <Link href="/" className="text-blue-600 hover:underline text-base">
          回到主页
        </Link>
      </div>

      {/* 标题 */}
      <h1 className="text-3xl sm:text-4xl font-bold mb-8 text-center text-gray-900">
        我的博客
      </h1>

      {/* 分类标签 */}
      <div className="flex flex-wrap gap-2 mb-8 justify-center px-2">
        <button
          onClick={() => setActiveCategoryId('all')}
          className={`px-4 py-2 rounded-full text-sm flex items-center gap-1 whitespace-nowrap transition-colors ${
            activeCategoryId === 'all' ? 'bg-black text-white' : 'bg-gray-100 hover:bg-gray-200'
          }`}
        >
          <span>📊 全部</span>
        </button>
        {allCategories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategoryId(cat.id)}
            className={`px-4 py-2 rounded-full text-sm flex items-center gap-1 whitespace-nowrap transition-colors ${
              activeCategoryId === cat.id 
                ? `bg-${cat.color}-600 text-white` 
                : `bg-${cat.color}-50 text-${cat.color}-800 hover:bg-${cat.color}-100`
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      {/* 博客卡片网格 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPosts.map((post) => (
          <Link
            href={`/blog/${post.category.id}/${post.slug}`}
            key={`${post.category.id}-${post.slug}`}
            className="group"
          >
            {/* 卡片容器 */}
            <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 group-hover:-translate-y-1 relative z-10 min-h-[380px] flex flex-col">
              {/* 分类标签 */}
              <div className="absolute top-3 left-3 z-20">
                <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${
                  `bg-${post.category.color}-100 text-${post.category.color}-800`
                }`}>
                  <span>{post.category.icon}</span>
                  <span>{post.category.name}</span>
                </span>
              </div>

              {/* 图片区域（修复条件渲染语法） */}
              <div className="h-48 w-full overflow-hidden bg-gray-50">
                {post.coverImage ? (
                  // 有图时显示图片
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  // 无图时显示占位图标
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <span className="text-4xl">{post.category.icon}</span>
                  </div>
                )}
              </div>

              {/* 文字内容区 */}
              <div className="p-5 flex flex-col flex-grow">
                <div className="text-sm text-gray-500 mb-3 flex items-center gap-1">
                  <span>📅</span>
                  <span>{formatDate(post.date)}</span>
                </div>

                <h2 className="text-xl font-bold mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors">
                  {post.title}
                </h2>

                <p className="text-gray-600 text-base line-clamp-3 mb-4 flex-grow">
                  {post.excerpt}
                </p>

                <div className="text-sm text-gray-500 mt-auto">
                  <span>👍 {post.likes || 0} 人喜欢</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* 无数据提示 */}
      {filteredPosts.length === 0 && (
        <div className="col-span-full text-center py-16 text-gray-500">
          该分类下暂无博客，敬请期待～
        </div>
      )}
    </div>
  );
}

export async function getStaticProps() {
  const allPosts = getAllPosts();
  const allCategories = getAllCategories();
  return { props: { allPosts, allCategories } };
}