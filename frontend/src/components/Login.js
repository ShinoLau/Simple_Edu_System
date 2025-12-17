import React, { useState } from 'react';
import { login } from '../services/api';
import './Login.css';

const Login = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    account: '',
    password: '',
    role: 'teacher', // 默认教师
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.account || !formData.password) {
      setError('请输入账号和密码');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('尝试登录:', { account: formData.account, role: formData.role, password: formData.password });
      const result = await login(formData.account, formData.password, formData.role);
      console.log('登录响应:', result);
      if (result.user) {
        onLogin(result.user);
      } else {
        setError('登录响应格式错误');
      }
    } catch (err) {
      console.error('登录错误:', err);
      console.error('错误详情:', err.response?.data);
      setError(err.response?.data?.error || err.response?.data?.details || err.message || '登录失败，请检查账号和密码');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>教务管理系统</h1>
        <h2>登录</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="account">账号</label>
            <input
              type="text"
              id="account"
              name="account"
              value={formData.account}
              onChange={handleChange}
              placeholder="学生学号 / 教师ID或姓名 / 管理员：admin"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">密码</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="请输入密码"
              required
            />
          </div>

          <div className="form-group">
            <label>角色</label>
            <div className="role-group">
              <label>
                <input
                  type="radio"
                  name="role"
                  value="teacher"
                  checked={formData.role === 'teacher'}
                  onChange={handleChange}
                />
                教师
              </label>
              <label>
                <input
                  type="radio"
                  name="role"
                  value="admin"
                  checked={formData.role === 'admin'}
                  onChange={handleChange}
                />
                管理员
              </label>
              <label>
                <input
                  type="radio"
                  name="role"
                  value="student"
                  checked={formData.role === 'student'}
                  onChange={handleChange}
                />
                学生
              </label>
            </div>
          </div>

          {error && (
            <div className="error-message">{error}</div>
          )}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? '登录中...' : '登录'}
          </button>
        </form>

        <div className="login-hint">
          <p>测试账号：</p>
          <p>学生：学号 1 / 123，2 / 456，3 / 789</p>
          <p>教师：ID 1 / 123，2 / 456；或姓名 教师甲 / 教师乙</p>
          <p>管理员：admin / admin123</p>
        </div>
      </div>
    </div>
  );
};

export default Login;

