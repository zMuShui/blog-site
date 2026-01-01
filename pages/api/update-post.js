import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

export default async function handler(req, res) {
  // 设置CORS头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // 处理OPTIONS预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: '仅支持POST请求' });
  }

  try {
    const { category, slug, type, data } = req.body;

    if (!category || !slug || !type) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数: category, slug, type',
      });
    }

    // 查找文件路径（使用与 getPostBySlugAndCategory 相同的逻辑）
    const cwd = process.cwd();
    const possiblePaths = [
      path.join(cwd, 'content', 'blog', category, `${slug}.md`),
      path.join(cwd, '..', 'content', 'blog', category, `${slug}.md`),
      path.join(__dirname, '..', '..', 'content', 'blog', category, `${slug}.md`),
    ];

    let filePath = null;
    for (const possiblePath of possiblePaths) {
      if (fs.existsSync(possiblePath)) {
        filePath = possiblePath;
        break;
      }
    }

    if (!filePath) {
      return res.status(404).json({
        success: false,
        message: `未找到博客文件: ${category}/${slug}.md`,
      });
    }

    // 读取文件内容
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const { data: frontmatter, content } = matter(fileContent);

    // 根据类型更新数据
    if (type === 'like') {
      frontmatter.likes = data || 0;
    } else if (type === 'comment') {
      frontmatter.comments = data || [];
    } else {
      return res.status(400).json({
        success: false,
        message: `不支持的操作类型: ${type}`,
      });
    }

    // 重新构建 frontmatter 字符串
    const formatValue = (key, value) => {
      // 特殊处理日期字段，确保格式为 YYYY-MM-DD
      if (key === 'date') {
        if (value instanceof Date) {
          const year = value.getFullYear();
          const month = String(value.getMonth() + 1).padStart(2, '0');
          const day = String(value.getDate()).padStart(2, '0');
          return `'${year}-${month}-${day}'`;
        }
        // 如果已经是字符串，尝试解析并标准化
        if (typeof value === 'string') {
          // 尝试解析日期字符串
          const dateObj = new Date(value);
          if (!isNaN(dateObj.getTime())) {
            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            return `'${year}-${month}-${day}'`;
          }
          // 如果已经是 YYYY-MM-DD 格式，直接返回
          if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return `'${value}'`;
          }
        }
      }
      
      if (Array.isArray(value)) {
        return value.map(item => 
          `  - id: ${item.id}\n    name: ${item.name}\n    content: ${JSON.stringify(item.content)}\n    date: '${item.date}'`
        ).join('\n');
      }
      if (typeof value === 'string') {
        // 如果包含单引号或特殊字符，使用 JSON.stringify
        if (value.includes("'") || value.includes('\n')) {
          return JSON.stringify(value);
        }
        return `'${value}'`;
      }
      if (value === null || value === undefined) {
        return 'null';
      }
      return value;
    };

    const frontmatterLines = Object.entries(frontmatter).map(([key, value]) => {
      if (key === 'comments' && Array.isArray(value)) {
        return `comments:\n${formatValue(key, value)}`;
      }
      return `${key}: ${formatValue(key, value)}`;
    });

    const frontmatterString = `---\n${frontmatterLines.join('\n')}\n---\n\n`;

    // 写入更新后的内容
    const updatedContent = frontmatterString + content;
    fs.writeFileSync(filePath, updatedContent, 'utf8');

    return res.status(200).json({
      success: true,
      message: '更新成功',
      data: {
        likes: frontmatter.likes,
        comments: frontmatter.comments,
      },
    });
  } catch (error) {
    console.error('更新博客失败：', {
      error: error.message,
      stack: error.stack,
      body: req.body,
    });

    return res.status(500).json({
      success: false,
      message: `服务器错误：${error.message}`,
    });
  }
}
