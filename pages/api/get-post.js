import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
// 修正：导入已导出的 getPostBySlugAndCategory（不再导入 mdToHtmlWithToc）
import { getPostBySlugAndCategory } from '../../lib/blog';

export default async function handler(req, res) {
  // 设置CORS头，允许跨域请求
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
    const { category, slug } = req.query;
    
    // 解码URL参数（处理中文slug）
    const decodedCategory = decodeURIComponent(category || '');
    const decodedSlug = decodeURIComponent(slug || '');
    
    console.log('API请求参数:', { 
      category: decodedCategory, 
      slug: decodedSlug,
      rawCategory: category,
      rawSlug: slug,
      method: req.method,
      url: req.url,
      cwd: process.cwd(),
      nodeEnv: process.env.NODE_ENV
    });
    
    if (!decodedCategory || !decodedSlug) {
      return res.status(400).json({ 
        success: false, 
        message: `缺少必要参数: category=${decodedCategory}, slug=${decodedSlug}` 
      });
    }

    // 核心修正：调用已导出的函数，直接获取解析后的完整博客数据（含HTML、公式、目录）
    // 使用解码后的参数
    const postData = getPostBySlugAndCategory(decodedSlug, decodedCategory);

    if (!postData || !postData.title) {
      return res.status(404).json({
        success: false,
        message: `未找到博客文章: ${decodedCategory}/${decodedSlug}`,
      });
    }

    return res.status(200).json({
      success: true,
      data: postData // 直接返回完整数据，无需自己解析
    });
  } catch (error) {
    // 详细错误日志
    const errorDetails = {
      error: error.message,
      stack: error.stack,
      category: req.query?.category,
      slug: req.query?.slug,
      cwd: process.cwd(),
      nodeEnv: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    };
    
    console.error('获取博客数据失败：', errorDetails);
    
    // 根据错误类型返回不同的状态码
    let statusCode = 500;
    if (error.message.includes('不存在') || error.message.includes('not found')) {
      statusCode = 404;
    } else if (error.message.includes('权限') || error.message.includes('permission')) {
      statusCode = 403;
    }
    
    // 在生产环境中也返回基本错误信息，但不包含堆栈
    const errorResponse = {
      success: false,
      message: `服务器错误：${error.message}`,
    };
    
    // 开发环境返回详细信息
    if (process.env.NODE_ENV === 'development') {
      errorResponse.details = errorDetails;
    } else {
      // 生产环境只返回简化的错误信息，但记录完整日志
      console.error('生产环境错误详情（已记录到日志）:', errorDetails);
    }
    
    return res.status(statusCode).json(errorResponse);
  }
}