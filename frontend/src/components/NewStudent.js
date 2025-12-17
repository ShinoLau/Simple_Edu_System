import React, { useState } from 'react';
import { createStudent } from '../services/api';

const NewStudent = ({ admin }) => {
  const [form, setForm] = useState({
    id: '',
    name: '',
    class: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.id || !form.name) {
      setMessage({ type: 'error', text: '请输入学号和姓名' });
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const res = await createStudent({
        id: form.id,
        name: form.name,
        class: form.class,
        role: admin?.role || 'admin',
      });
      setMessage({
        type: 'success',
        text: `新生创建成功：${res.student.name}（学号 ${res.student.id}，初始密码为学号）`,
      });
      setForm({ id: '', name: '', class: '' });
    } catch (err) {
      setMessage({
        type: 'error',
        text:
          err.response?.data?.error ||
          err.response?.data?.details ||
          '创建失败',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>新生入学</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="id">学号 *</label>
          <input
            type="number"
            id="id"
            name="id"
            value={form.id}
            onChange={handleChange}
            placeholder="请输入学号（整数）"
          />
        </div>
        <div className="form-group">
          <label htmlFor="name">姓名 *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="请输入姓名"
          />
        </div>
        <div className="form-group">
          <label htmlFor="class">班级（可选）</label>
          <input
            type="text"
            id="class"
            name="class"
            value={form.class}
            onChange={handleChange}
            placeholder="如 1 班 / 2025级1班"
          />
        </div>
        <button type="submit" className="btn btn-secondary" disabled={loading}>
          {loading && <span className="loading" />}
          创建新生
        </button>
      </form>
      {message && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}
      <p style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#6b7280' }}>
        说明：密码默认等于学号，学生首次登录后可自行修改（当前系统暂未实现修改密码界面）。
      </p>
    </div>
  );
};

export default NewStudent;


