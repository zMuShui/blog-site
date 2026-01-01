import { useState, useEffect } from 'react';
import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import { useRouter } from 'next/router';

export default function Admin({ initialRecords }) {
  const [records, setRecords] = useState(initialRecords);
  const [editingId, setEditingId] = useState(null); // 标记正在编辑的记录ID
  const [formData, setFormData] = useState({
    time: '',
    content: '',
    duration: 60,
    tag: '开发'
  });
  const router = useRouter();

  // 点击“编辑”时，加载对应记录的数据到表单
  const handleEdit = (record) => {
    setEditingId(record.id);
    setFormData({
      time: record.time,
      content: record.content,
      duration: record.duration,
      tag: record.tag
    });
  };

  // 表单输入变化时更新
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'duration' ? Number(value) : value }));
  };

  // 添加新记录
  const handleAdd = async () => {
    try {
      const newRecord = {
        id: Date.now(), // 用时间戳当唯一ID（简单避免重复）
        ...formData
      };
      const updatedRecords = [...records, newRecord];
      
      const response = await fetch('/api/save-record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: updatedRecords })
      });

      const result = await response.json();
      
      if (result.success !== false) {
        setRecords(updatedRecords);
        resetForm();
        alert('记录添加成功！');
      } else {
        alert(`保存失败：${result.message || '未知错误'}`);
        console.error('保存失败：', result);
      }
    } catch (error) {
      alert(`保存失败：${error.message}`);
      console.error('保存记录错误：', error);
    }
  };

  // 保存编辑后的记录
  const handleSaveEdit = async () => {
    try {
      const updatedRecords = records.map(record => 
        record.id === editingId ? { ...record, ...formData } : record
      );
      
      const response = await fetch('/api/save-record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: updatedRecords })
      });

      const result = await response.json();
      
      if (result.success !== false) {
        setRecords(updatedRecords);
        resetForm();
        alert('记录修改成功！');
      } else {
        alert(`保存失败：${result.message || '未知错误'}`);
        console.error('保存失败：', result);
      }
    } catch (error) {
      alert(`保存失败：${error.message}`);
      console.error('保存记录错误：', error);
    }
  };

  // 删除记录
  const handleDelete = async (id) => {
    if (window.confirm('确定要删除吗？')) {
      try {
        const filteredRecords = records.filter(record => record.id !== id);
        
        const response = await fetch('/api/save-record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ records: filteredRecords })
        });

        const result = await response.json();
        
        if (result.success !== false) {
          setRecords(filteredRecords);
          alert('记录删除成功！');
        } else {
          alert(`删除失败：${result.message || '未知错误'}`);
          console.error('删除失败：', result);
        }
      } catch (error) {
        alert(`删除失败：${error.message}`);
        console.error('删除记录错误：', error);
      }
    }
  };

  // 重置表单
  const resetForm = () => {
    setEditingId(null);
    setFormData({ time: '', content: '', duration: 60, tag: '开发' });
  };

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <Link href="/records" className="text-blue-600 hover:underline">回到记录页</Link>
      </div>

      <h1 className="text-3xl font-bold mb-8">管理记录</h1>

      {/* 表单：添加/编辑记录 */}
      <div className="border rounded-lg p-6 mb-10 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">
          {editingId ? '编辑记录' : '添加新记录'}
        </h2>
        <div className="grid gap-4 max-w-2xl">
          <div>
            <label className="block text-sm font-medium mb-1">时间（格式：YYYY-MM-DD HH:00）</label>
            <input
              type="text"
              name="time"
              value={formData.time}
              onChange={handleInputChange}
              placeholder="例如：2025-11-09 14:00"
              className="w-full border p-2 rounded"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">内容</label>
            <input
              type="text"
              name="content"
              value={formData.content}
              onChange={handleInputChange}
              placeholder="这一小时做了什么"
              className="w-full border p-2 rounded"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">时长（分钟）</label>
              <input
                type="number"
                name="duration"
                value={formData.duration}
                onChange={handleInputChange}
                min="1"
                max="60"
                className="w-full border p-2 rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">标签</label>
              <select
                name="tag"
                value={formData.tag}
                onChange={handleInputChange}
                className="w-full border p-2 rounded"
              >
                <option value="开发">开发</option>
                <option value="学习">学习</option>
                <option value="休息">休息</option>
                <option value="其他">其他</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={editingId ? handleSaveEdit : handleAdd}
              className="bg-black text-white px-4 py-2 rounded hover:bg-gray-800"
            >
              {editingId ? '保存修改' : '添加记录'}
            </button>
            {editingId && (
              <button
                onClick={resetForm}
                className="border px-4 py-2 rounded hover:bg-gray-100"
              >
                取消
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 现有记录列表（带编辑/删除按钮） */}
      <div>
        <h2 className="text-xl font-semibold mb-4">现有记录</h2>
        <div className="grid gap-3">
          {records.map((record) => (
            <div 
              key={record.id} 
              className="flex flex-wrap items-center justify-between gap-2 border p-3 rounded"
            >
              <div>
                <span className="font-medium">{record.time}</span>：
                <span>{record.content}</span>
                <span className="ml-2 text-gray-600 text-sm">
                  （{record.duration}分钟 · {record.tag}）
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(record)}
                  className="text-blue-600 hover:underline text-sm"
                >
                  编辑
                </button>
                <button
                  onClick={() => handleDelete(record.id)}
                  className="text-red-600 hover:underline text-sm"
                >
                  删除
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 服务器端读取初始记录
export async function getStaticProps() {
  const filePath = path.join(process.cwd(), 'data/records.json');
  const jsonData = fs.readFileSync(filePath, 'utf8');
  const records = JSON.parse(jsonData);
  return { props: { initialRecords: records } };
}