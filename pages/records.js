import fs from 'fs';
import path from 'path';
import Link from 'next/link';

export default function Records({ records, rankedTags }) {
  return (
    <div className="container mx-auto p-6">
      {/* 导航：回到主页 + 去管理页 */}
      <div className="mb-6 flex gap-4">
        <Link href="/" className="text-blue-600 hover:underline">回到主页</Link>
        <Link href="/admin" className="text-green-600 hover:underline">管理记录</Link>
      </div>

      <h1 className="text-3xl font-bold mb-8">每小时活动记录</h1>

      {/* 记录列表 */}
      <div className="mb-12">
        <h2 className="text-xl font-semibold mb-4">记录明细</h2>
        <div className="grid gap-4">
          {records.map((item) => (
            <div 
              key={item.id} 
              className="border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-center">
                <span className="font-medium">{item.time}</span>
                <span className="px-2 py-1 bg-gray-100 rounded-full text-sm">{item.tag}</span>
              </div>
              <p className="mt-2">{item.content}（{item.duration}分钟）</p>
            </div>
          ))}
        </div>
      </div>

      {/* 标签排行（按总时长） */}
      <div>
        <h2 className="text-xl font-semibold mb-4">标签时长排行</h2>
        <div className="grid gap-2">
          {rankedTags.map((tag, index) => (
            <div key={tag.name} className="flex items-center gap-4 p-2">
              <span className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
                {index + 1}
              </span>
              <span className="font-medium">{tag.name}</span>
              <span className="ml-auto text-gray-600">总时长：{tag.totalDuration}分钟</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 服务器端读取数据并计算排行
export async function getStaticProps() {
  const filePath = path.join(process.cwd(), 'data/records.json');
  const jsonData = fs.readFileSync(filePath, 'utf8');
  const records = JSON.parse(jsonData);

  // 计算每个标签的总时长（用于排行）
  const tagStats = {};
  records.forEach(item => {
    if (!tagStats[item.tag]) {
      tagStats[item.tag] = { totalDuration: 0, count: 0 };
    }
    tagStats[item.tag].totalDuration += item.duration;
    tagStats[item.tag].count += 1;
  });

  // 按总时长排序（从高到低）
  const rankedTags = Object.entries(tagStats)
    .map(([name, stats]) => ({ name, totalDuration: stats.totalDuration }))
    .sort((a, b) => b.totalDuration - a.totalDuration);

  return { props: { records, rankedTags } };
}