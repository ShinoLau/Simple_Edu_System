import React, { useEffect, useState } from 'react';
import { getTeacherCourses, getCourseGrades, updateCourseGrade } from '../services/api';

/**
 * 成绩管理（教师 / 管理员）
 * - 输入学号 -> 拉取所有课程成绩
 * - 支持修改整数分数（0-100），保存即更新
 */
const ScoreManager = ({ role, user }) => {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [courseInfo, setCourseInfo] = useState(null);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [savingRow, setSavingRow] = useState(null);

  // 加载教师/管理员课程列表
  useEffect(() => {
    const loadCourses = async () => {
      setLoading(true);
      setMessage(null);
      try {
        const res = await getTeacherCourses(role, user.id);
        setCourses(res.courses || []);
      } catch (err) {
        setMessage({
          type: 'error',
          text: err.response?.data?.error || err.response?.data?.details || '获取课程列表失败',
        });
      } finally {
        setLoading(false);
      }
    };
    loadCourses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadCourseGrades = async (courseId) => {
    if (!courseId) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await getCourseGrades(courseId, role, user.id);
      setCourseInfo(res.course);
      setGrades(res.grades || []);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || err.response?.data?.details || '查询失败',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleScoreChange = (idx, field, value) => {
    const valInt = value === '' ? '' : parseInt(value, 10);
    const next = [...grades];
    next[idx] = { ...next[idx], [field]: value === '' ? '' : valInt };
    setGrades(next);
  };

  const handleSave = async (idx) => {
    const g = grades[idx];
    const { homework_score, midterm_score, final_score } = g;
    // 简单校验
    const scores = { homework_score, midterm_score, final_score };
    for (const [k, v] of Object.entries(scores)) {
      if (v === '' || v === undefined || v === null) continue;
      if (!Number.isInteger(v) || v < 0 || v > 100) {
        setMessage({ type: 'error', text: `${k} 必须是 0-100 的整数` });
        return;
      }
    }

    setSavingRow(g.student_id);
    setMessage(null);
    try {
      await updateCourseGrade(selectedCourseId, g.student_id, {
        homework_score,
        midterm_score,
        final_score,
      }, role, user.id);
      setMessage({ type: 'success', text: '成绩已更新' });
      await loadCourseGrades(selectedCourseId);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || err.response?.data?.details || '更新失败',
      });
    } finally {
      setSavingRow(null);
    }
  };

  return (
    <div className="card">
      <h2>成绩管理（{role === 'admin' ? '管理员' : '教师'}，按课程）</h2>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <div className="form-group" style={{ flex: '0 0 260px' }}>
          <label htmlFor="course_select">选择课程</label>
          <select
            id="course_select"
            value={selectedCourseId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedCourseId(id);
              setCourseInfo(null);
              setGrades([]);
              if (id) loadCourseGrades(id);
            }}
          >
            <option value="">请选择课程</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}（第{c.semester}学期 / {c.classroom}）
              </option>
            ))}
          </select>
        </div>
      </div>

      {message && (
        <div className={`message ${message.type === 'info' ? 'success' : message.type}`}>
          {message.text}
        </div>
      )}

      {courseInfo && (
        <div className="message success" style={{ marginTop: '0.5rem' }}>
          课程：{courseInfo.name}（第{courseInfo.semester}学期，{courseInfo.classification}
          ，学分 {courseInfo.credit}，教师：{courseInfo.teacher_name || '未分配'}）
        </div>
      )}

      {grades && grades.length > 0 && (
        <table className="table" style={{ marginTop: '1rem' }}>
          <thead>
            <tr>
              <th>学号</th>
              <th>姓名</th>
              <th>班级</th>
              <th>作业</th>
              <th>期中</th>
              <th>期末</th>
              <th>总分</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {grades.map((g, idx) => (
              <tr key={g.student_id}>
                <td>{g.student_id}</td>
                <td>{g.student_name}</td>
                <td>{g.class}</td>
                <td>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={g.homework_score ?? ''}
                    onChange={(e) => handleScoreChange(idx, 'homework_score', e.target.value)}
                    style={{ width: '80px' }}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={g.midterm_score ?? ''}
                    onChange={(e) => handleScoreChange(idx, 'midterm_score', e.target.value)}
                    style={{ width: '80px' }}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={g.final_score ?? ''}
                    onChange={(e) => handleScoreChange(idx, 'final_score', e.target.value)}
                    style={{ width: '80px' }}
                  />
                </td>
                <td>{g.total_score ?? 0}</td>
                <td>
                  <button
                    className="btn btn-small"
                    onClick={() => handleSave(idx)}
                    disabled={savingRow === g.student_id}
                  >
                    {savingRow === g.student_id ? '保存中...' : '保存'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ScoreManager;



