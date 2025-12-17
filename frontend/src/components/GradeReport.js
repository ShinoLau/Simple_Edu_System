import React, { useState, useEffect } from 'react';
import { getGradeReport } from '../services/api';

const GradeReport = ({ studentId, role }) => {
  const [targetId, setTargetId] = useState(studentId || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [report, setReport] = useState(null);

  useEffect(() => {
    if (studentId) {
      setTargetId(studentId.toString());
      loadReport(studentId);
    }
  }, [studentId]);

  const loadReport = async (id) => {
    if (!id) return;
    setLoading(true);
    setMessage(null);
    setReport(null);

    try {
      const result = await getGradeReport(id);

      if (result.message) {
        setMessage({
          type: 'info',
          text: result.message
        });
      } else {
        setReport(result);
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || error.response?.data?.details || '查询失败，请重试'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!targetId) {
      setMessage({ type: 'error', text: '请输入学生ID' });
      return;
    }
    loadReport(targetId);
  };

  const handleExport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grade-report-${report?.header?.student_id || 'student'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <h2 style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>成绩查询分析</span>
        {report && (
          <button className="btn btn-secondary btn-small" onClick={handleExport}>
            导出成绩报告
          </button>
        )}
      </h2>

      {/* 非学生角色允许输入学生ID */}
      {role !== 'student' && (
        <form onSubmit={handleSubmit} style={{ marginBottom: '1rem' }}>
          <div className="form-group" style={{ maxWidth: '320px' }}>
            <label htmlFor="target_id">学生ID</label>
            <input
              type="text"
              id="target_id"
              name="target_id"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              placeholder="请输入学生ID"
            />
          </div>
          <button type="submit" className="btn" disabled={loading}>
            {loading && <span className="loading"></span>}
            查询
          </button>
        </form>
      )}

      {loading && !report ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>加载中...</div>
      ) : (
        <>
          {report && report.header && (
            <div className="grade-header">
              <div className="header-row">
                <div className="header-item">
                  <span className="label">学号：</span>
                  <span className="value">{report.header.student_id}</span>
                </div>
                <div className="header-item">
                  <span className="label">姓名：</span>
                  <span className="value">{report.header.student_name}</span>
                </div>
                <div className="header-item">
                  <span className="label">平均绩点：</span>
                  <span className="value gpa">{report.header.gpa}</span>
                </div>
                <div className="header-item">
                  <span className="label">排名：</span>
                  <span className="value rank">
                    第 {report.header.rank} 名 / 共 {report.header.total_students} 人
                  </span>
                </div>
              </div>
              <div className="header-meta">
                <span>班级：{report.header.student_class}</span>
                <span>报告日期：{report.header.report_date}</span>
              </div>
            </div>
          )}

          {message && (
            <div className={`message ${message.type === 'info' ? 'success' : message.type}`}>
              {message.text}
            </div>
          )}

          {report && report.courses && report.courses.length > 0 && (
            <div style={{ marginTop: '2rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>课程成绩</h3>
              <table className="table">
                <thead>
                  <tr>
                    <th>课程名称</th>
                    <th>课程类型</th>
                    <th>学分</th>
                    <th>作业成绩</th>
                    <th>期中成绩</th>
                    <th>期末成绩</th>
                    <th>总成绩</th>
                    <th>绩点</th>
                    <th>等级</th>
                  </tr>
                </thead>
                <tbody>
                  {report.courses.map((course, index) => (
                    <tr key={index}>
                      <td><strong>{course.course_name}</strong></td>
                      <td>
                        <span className={`badge ${course.course_type === 'Compulsory' ? 'badge-compulsory' : 'badge-elective'}`}>
                          {course.course_type === 'Compulsory' ? '必修' : '选修'}
                        </span>
                      </td>
                      <td>{course.credit}</td>
                      <td>{course.homework_score}</td>
                      <td>{course.midterm_score}</td>
                      <td>{course.final_score}</td>
                      <td><strong>{course.total_score}</strong></td>
                      <td>{course.grade_point}</td>
                      <td>{course.letter_grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {report && report.statistics && (
            <div style={{ marginTop: '2rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>统计信息</h3>
              <div className="stats-grid">
                <div className="stat-card">
                  <h3>总课程数</h3>
                  <div className="value">{report.statistics.total_courses}</div>
                </div>
                <div className="stat-card">
                  <h3>总学分</h3>
                  <div className="value">{report.statistics.total_credits}</div>
                </div>
                <div className="stat-card">
                  <h3>平均绩点 (GPA)</h3>
                  <div className="value">{report.statistics.gpa}</div>
                </div>
                <div className="stat-card">
                  <h3>平均分</h3>
                  <div className="value">{report.statistics.average_score}</div>
                </div>
                <div className="stat-card">
                  <h3>通过课程</h3>
                  <div className="value">{report.statistics.passed_courses}</div>
                </div>
                <div className="stat-card">
                  <h3>未通过课程</h3>
                  <div className="value">{report.statistics.failed_courses}</div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GradeReport;
