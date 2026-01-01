import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

// 生成标题唯一ID（用于目录锚点）
function generateId(text) {
  return text
    .replace(/[^\w\s-]/g, '') // 移除特殊字符
    .replace(/[-\s]+/g, '-')  // 空格/连字符替换为单连字符
    .toLowerCase()
    .slice(0, 50); // 限制长度
}

// 处理行内格式（关键：保护公式不被转义）
function processInline(text) {
  // 1. 保护公式：用占位符替换，避免被其他MD语法解析干扰
  const formulaPlaceholders = [];

  // 保护行内公式 $...$
  text = text.replace(/\$([^\$\n]+?)\$/g, (match, formula) => {
    const placeholder = `___INLINE_FORMULA_${formulaPlaceholders.length}___`;
    formulaPlaceholders.push({ placeholder, content: `$${formula}$` });
    return placeholder;
  });

  // 保护块级公式 $$...$$（行内紧凑格式）
  text = text.replace(/\$\$([^\$\n]+?)\$\$/g, (match, formula) => {
    const placeholder = `___BLOCK_FORMULA_${formulaPlaceholders.length}___`;
    formulaPlaceholders.push({ placeholder, content: `$$${formula}$$` });
    return placeholder;
  });

  // 2. 处理其他Markdown行内语法
  // 外部链接 [text](url)
  text = text.replace(/\[([^\]]+)\]\(([^\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  // 内部锚点跳转 [text](#anchor)
  text = text.replace(/\[([^\]]+)\]\(\#([^\)]+)\)/g, '<a href="#$2">$1</a>');
  // 图片 ![alt](url)
  text = text.replace(/!\[([^\]]*)\]\(([^\)]+)\)/g, '<img src="$2" alt="$1" class="max-w-full my-4 mx-auto">');
  // 粗体 **...**
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // 斜体 *...*
  text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
  // 行内代码 `...`
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');

  // 3. 恢复公式（关键：替换回原始公式格式，让MathJax识别）
  formulaPlaceholders.forEach(({ placeholder, content }) => {
    text = text.replace(placeholder, content);
  });

  return text;
}

// 转换表格
function convertTable(tableLines) {
  if (tableLines.length < 2) return '';
  const headers = tableLines[0].split('|').slice(1, -1).map(h => processInline(h.trim()));
  const rows = tableLines.slice(2).filter(line => line.includes('|')).map(line => 
    line.split('|').slice(1, -1).map(c => processInline(c.trim()))
  );

  return `
    <table class="w-full border-collapse my-4">
      <thead>
        <tr>
          ${headers.map(h => `<th class="border px-3 py-2 bg-blue-600 text-white">${h}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${rows.map(row => `
          <tr class="even:bg-gray-50">
            ${row.map(cell => `<td class="border px-3 py-2">${cell}</td>`).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// 核心：MD转HTML+生成目录（支持公式、表格、Mermaid）
function mdToHtmlWithToc(mdContent) {
  const lines = mdContent.split('\n');
  const htmlBody = [];
  const toc = []; // 目录：[{ level, text, id }]
  let inCodeBlock = false;
  let codeLang = '';
  let inMathBlock = false;
  let mathLines = [];
  let inList = false;
  let inOrderedList = false;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trimEnd();

    // 代码块（支持Mermaid）
    if (line.startsWith('```')) {
      if (!inCodeBlock) {
        codeLang = line.slice(3).trim();
        htmlBody.push(codeLang === 'mermaid' 
          ? '<div class="mermaid my-4 p-3 bg-gray-50 border rounded">' 
          : `<pre class="my-4 p-3 bg-gray-50 border rounded"><code class="language-${codeLang}">`);
        inCodeBlock = true;
      } else {
        htmlBody.push(codeLang === 'mermaid' ? '</div>' : '</code></pre>');
        inCodeBlock = false;
      }
      i++;
      continue;
    }

    if (inCodeBlock) {
      htmlBody.push(line.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
      i++;
      continue;
    }

    // 块级公式（多行 $$...$$）
    if (line === '$$' || (line.startsWith('$$') && !line.endsWith('$$') && !inMathBlock)) {
      inMathBlock = true;
      mathLines = [];
      i++;
      continue;
    }
    if (inMathBlock) {
      if (line === '$$' || line.endsWith('$$')) {
        const formula = mathLines.join('\n').trim();
        htmlBody.push(`<div class="math-display my-4 text-center">$$${formula}$$</div>`);
        inMathBlock = false;
        mathLines = [];
      } else {
        mathLines.push(line);
      }
      i++;
      continue;
    }

    // 标题（生成锚点+目录）
    if (line.startsWith('# ')) {
      const text = line.slice(2).trim();
      const id = generateId(text);
      htmlBody.push(`<h1 id="${id}" class="text-2xl font-bold mt-8 mb-4 border-b-2 border-blue-600 pb-2">${processInline(text)}</h1>`);
      toc.push({ level: 1, text, id });
      i++;
      continue;
    } else if (line.startsWith('## ')) {
      const text = line.slice(3).trim();
      const id = generateId(text);
      htmlBody.push(`<h2 id="${id}" class="text-xl font-bold mt-6 mb-3 border-b border-gray-300 pb-1">${processInline(text)}</h2>`);
      toc.push({ level: 2, text, id });
      i++;
      continue;
    } else if (line.startsWith('### ')) {
      const text = line.slice(4).trim();
      const id = generateId(text);
      htmlBody.push(`<h3 id="${id}" class="text-lg font-bold mt-5 mb-2">${processInline(text)}</h3>`);
      toc.push({ level: 3, text, id });
      i++;
      continue;
    } else if (line.startsWith('#### ')) {
      const text = line.slice(5).trim();
      const id = generateId(text);
      htmlBody.push(`<h4 id="${id}" class="text-base font-bold mt-4 mb-2">${processInline(text)}</h4>`);
      toc.push({ level: 4, text, id });
      i++;
      continue;
    }

    // 水平线
    if (['---', '***', '___'].includes(line)) {
      htmlBody.push('<hr class="my-6 border-gray-300">');
      i++;
      continue;
    }

    // 表格
    if (line.includes('|') && line.startsWith('|')) {
      const tableLines = [line];
      i++;
      while (i < lines.length && lines[i].includes('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      htmlBody.push(convertTable(tableLines));
      continue;
    }

    // 无序列表
    if (line.startsWith(('- ', '* ', '+ '))) {
      if (!inList) {
        htmlBody.push('<ul class="list-disc pl-6 my-3 space-y-1">');
        inList = true;
      }
      const content = line.slice(2).trim();
      htmlBody.push(`<li>${processInline(content)}</li>`);
      i++;
      continue;
    }

    // 有序列表
    if (/^\d+\.\s/.test(line)) {
      if (!inOrderedList) {
        htmlBody.push('<ol class="list-decimal pl-6 my-3 space-y-1">');
        inOrderedList = true;
      }
      const content = line.replace(/^\d+\.\s/, '').trim();
      htmlBody.push(`<li>${processInline(content)}</li>`);
      i++;
      continue;
    }

    // 列表结束
    if (inList && !line.startsWith(('- ', '* ', '+ '))) {
      htmlBody.push('</ul>');
      inList = false;
    }
    if (inOrderedList && !/^\d+\.\s/.test(line)) {
      htmlBody.push('</ol>');
      inOrderedList = false;
    }

    // 引用
    if (line.startsWith('>')) {
      const content = line.slice(1).trim();
      htmlBody.push(`<blockquote class="pl-4 border-l-4 border-blue-600 my-4 italic text-gray-700">${processInline(content)}</blockquote>`);
      i++;
      continue;
    }

    // 空行
    if (!line) {
      htmlBody.push('<br>');
      i++;
      continue;
    }

    // 检查是否是图片行 ![alt](url)
    const imageMatch = line.match(/^!\[([^\]]*)\]\(([^\)]+)\)$/);
    if (imageMatch) {
      const [, alt, src] = imageMatch;
      htmlBody.push(`<div class="my-6 text-center"><img src="${src}" alt="${alt}" class="max-w-full mx-auto rounded-lg shadow-lg"></div>`);
      i++;
      continue;
    }

    // 普通段落
    htmlBody.push(`<p class="my-3 text-justify">${processInline(line)}</p>`);
    i++;
  }

  // 关闭未闭合的标签
  if (inList) htmlBody.push('</ul>');
  if (inOrderedList) htmlBody.push('</ol>');
  if (inMathBlock) htmlBody.push(`<div class="math-display my-4 text-center">$$${mathLines.join('\n')}$$</div>`);

  return {
    html: htmlBody.join('\n'),
    toc: toc.length > 0 ? toc : null
  };
}

// 获取单篇博客（含公式解析+目录）
export function getPostBySlugAndCategory(slug, categoryId) {
  // 获取工作目录，兼容生产环境
  const cwd = process.cwd();
  
  // 尝试多个可能的路径（兼容不同的部署环境）
  const possiblePaths = [
    path.join(cwd, 'content', 'blog', categoryId, `${slug}.md`),
    path.join(cwd, '..', 'content', 'blog', categoryId, `${slug}.md`),
    path.join(__dirname, '..', '..', 'content', 'blog', categoryId, `${slug}.md`),
  ];
  
  let filePath = null;
  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      filePath = possiblePath;
      break;
    }
  }
  
  // 如果所有路径都不存在，尝试列出目录内容来调试
  if (!filePath) {
    const expectedPath = path.join(cwd, 'content', 'blog', categoryId, `${slug}.md`);
    const errorInfo = {
      message: '文件不存在',
      triedPaths: possiblePaths,
      currentWorkingDirectory: cwd,
      __dirname: __dirname,
      categoryId,
      slug,
      expectedFilename: `${slug}.md`,
    };
    
    console.error('文件查找失败:', errorInfo);
    
    // 尝试列出目录内容来帮助调试
    try {
      const categoryDir = path.join(cwd, 'content', 'blog', categoryId);
      if (fs.existsSync(categoryDir)) {
        const files = fs.readdirSync(categoryDir);
        errorInfo.filesInDirectory = files;
        console.error('目录中的文件:', files);
        console.error('查找的文件名:', `${slug}.md`);
        
        // 尝试模糊匹配（处理编码问题）
        const matchingFiles = files.filter(f => 
          f.includes(slug) || 
          decodeURIComponent(encodeURIComponent(slug)) === slug ||
          f.replace('.md', '') === slug
        );
        if (matchingFiles.length > 0) {
          console.error('找到可能的匹配文件:', matchingFiles);
          // 尝试使用第一个匹配的文件
          const matchedPath = path.join(categoryDir, matchingFiles[0]);
          if (fs.existsSync(matchedPath)) {
            filePath = matchedPath;
            console.log('使用匹配的文件:', filePath);
          }
        }
      } else {
        console.error('分类目录不存在:', categoryDir);
        errorInfo.categoryDirExists = false;
      }
    } catch (listError) {
      console.error('无法列出目录:', listError.message);
      errorInfo.listError = listError.message;
    }
    
    if (!filePath) {
      throw new Error(`博客文件不存在: ${categoryId}/${slug}.md\n详细信息: ${JSON.stringify(errorInfo, null, 2)}`);
    }
  }
  
  console.log('找到文件:', filePath);
  
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const { data: frontmatter, content: mdContent } = matter(fileContent);

  // 解析MD为HTML+生成目录
  const { html: contentHtml, toc } = mdToHtmlWithToc(mdContent);

  // 获取分类信息
  const categoryFilePath = path.join(cwd, 'content', 'blog', categoryId, 'category.json');
  
  if (!fs.existsSync(categoryFilePath)) {
    console.error('分类文件不存在:', categoryFilePath);
    throw new Error(`分类配置文件不存在: ${categoryId}/category.json`);
  }
  
  const category = JSON.parse(fs.readFileSync(categoryFilePath, 'utf8'));

  // 确保日期是字符串格式（gray-matter 可能会将日期解析为 Date 对象）
  let dateString = frontmatter.date;
  if (dateString instanceof Date) {
    // 如果是 Date 对象，转换为 YYYY-MM-DD 格式
    const year = dateString.getFullYear();
    const month = String(dateString.getMonth() + 1).padStart(2, '0');
    const day = String(dateString.getDate()).padStart(2, '0');
    dateString = `${year}-${month}-${day}`;
  } else if (typeof dateString !== 'string') {
    // 如果既不是字符串也不是 Date，尝试转换为字符串
    dateString = String(dateString);
  }

  return {
    slug,
    title: frontmatter.title,
    date: dateString,
    excerpt: frontmatter.excerpt || '',
    coverImage: frontmatter.coverImage || '',
    likes: frontmatter.likes || 0,
    comments: frontmatter.comments || [],
    content: contentHtml,
    toc,
    category: {
      id: categoryId,
      name: category.name,
      color: category.color,
      icon: category.icon,
    },
  };
}

// 获取所有博客
export function getAllPosts(categoryId = '') {
  let posts = [];
  const basePath = path.join(process.cwd(), 'content', 'blog');

  // 检查基础路径是否存在
  if (!fs.existsSync(basePath)) {
    console.error('博客内容目录不存在:', basePath);
    console.error('当前工作目录:', process.cwd());
    return [];
  }

  if (categoryId) {
    const categoryPath = path.join(basePath, categoryId);
    if (fs.existsSync(categoryPath)) {
      const files = fs.readdirSync(categoryPath).filter(file => file.endsWith('.md'));
      posts = files.map(file => {
        try {
          const slug = file.replace('.md', '');
          return getPostBySlugAndCategory(slug, categoryId);
        } catch (error) {
          console.error(`加载博客失败 ${categoryId}/${file}:`, error.message);
          return null;
        }
      }).filter(post => post !== null);
    }
  } else {
    const categories = fs.readdirSync(basePath).filter(dir => 
      fs.statSync(path.join(basePath, dir)).isDirectory()
    );
    categories.forEach(cat => {
      try {
        const catPosts = getAllPosts(cat);
        posts = [...posts, ...catPosts];
      } catch (error) {
        console.error(`加载分类 ${cat} 失败:`, error.message);
      }
    });
  }

  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

// 获取所有分类
export function getAllCategories() {
  const basePath = path.join(process.cwd(), 'content', 'blog');
  
  // 检查基础路径是否存在
  if (!fs.existsSync(basePath)) {
    console.error('博客内容目录不存在:', basePath);
    console.error('当前工作目录:', process.cwd());
    return [];
  }
  
  const categories = fs.readdirSync(basePath).filter(dir => 
    fs.statSync(path.join(basePath, dir)).isDirectory()
  );

  return categories.map(cat => {
    try {
      const catPath = path.join(basePath, cat, 'category.json');
      if (!fs.existsSync(catPath)) {
        console.warn(`分类配置文件不存在: ${cat}/category.json`);
        return null;
      }
      const catData = JSON.parse(fs.readFileSync(catPath, 'utf8'));
      return {
        id: cat,
        name: catData.name,
        color: catData.color,
        icon: catData.icon,
        description: catData.description || '',
      };
    } catch (error) {
      console.error(`加载分类 ${cat} 失败:`, error.message);
      return null;
    }
  }).filter(cat => cat !== null);
}