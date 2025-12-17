import React, { useState } from 'react';
import { deleteStudent } from '../services/api';

const StudentGraduation = ({ studentId: propStudentId }) => {
  const [studentId, setStudentId] = useState(propStudentId || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [graduationReport, setGraduationReport] = useState(null);

  const handleChange = (e) => {
    setStudentId(e.target.value);
    setMessage(null);
    setGraduationReport(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!studentId) {
      setMessage({
        type: 'error',
        text: '请输入学生ID'
      });
      return;
    }

    setLoading(true);
    setMessage(null);
    setGraduationReport(null);

    try {
      const result = await deleteStudent(parseInt(studentId));

      setMessage({
        type: 'success',
        text: result.message || '学生毕业处理成功'
      });

      if (result.graduation_report) {
        setGraduationReport(result.graduation_report);
      }

      setStudentId('');
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || error.response?.data?.details || '处理失败，请重试'
      });

      if (error.response?.data?.failed_courses) {
        setGraduationReport({
          failed_courses: error.response.data.failed_courses
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (data.student_id) {
            setStudentId(data.student_id.toString());
          } else {
            setMessage({
              type: 'error',
              text: 'JSON文件格式错误：缺少student_id字段'
            });
          }
        } catch (error) {
          setMessage({
            type: 'error',
            text: 'JSON文件解析失败'
          });
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="card">
      <h2>学生毕业模块</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="student_id">学生ID *</label>
          <input
            type="number"
            id="student_id"
            name="student_id"
            value={studentId}
            onChange={handleChange}
            placeholder="请输入学生ID"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="json_file">或上传JSON文件</label>
          <input
            type="file"
            id="json_file"
            accept=".json"
            onChange={handleFileUpload}
          />
          <small style={{ color: '#666', display: 'block', marginTop: '0.5rem' }}>
            格式: {'{"student_id": 123}'}
          </small>
        </div>

        <button type="submit" className="btn btn-secondary" disabled={loading}>
          {loading && <span className="loading"></span>}
          处理毕业
        </button>
      </form>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {graduationReport && (
        <div style={{ marginTop: '2rem' }}>
          {graduationReport.failed_courses ? (
            <div>
              <h3 style={{ color: '#721c24', marginBottom: '1rem' }}>不合格课程：</h3>
              <table className="table">
                <thead>
                  <tr>
                    <th>课程名称</th>
                    <th>课程代码</th>
                    <th>总成绩</th>
                  </tr>
                </thead>
                <tbody>
                  {graduationReport.failed_courses.map((course, index) => (
                    <tr key={index}>
                      <td>{course.name}</td>
                      <td>{course.code}</td>
                      <td>{course.total_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div>
              <h3 style={{ color: '#155724', marginBottom: '1rem' }}>毕业报告</h3>
              <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '6px' }}>
                <p><strong>学生姓名：</strong>{graduationReport.student_name}</p>
                <p><strong>班级：</strong>{graduationReport.student_class}</p>
                <p><strong>毕业日期：</strong>{graduationReport.graduation_date}</p>
                <p><strong>总课程数：</strong>{graduationReport.total_courses}</p>
              </div>
              <table className="table" style={{ marginTop: '1rem' }}>
                <thead>
                  <tr>
                    <th>课程名称</th>
                    <th>课程代码</th>
                    <th>课程类型</th>
                    <th>作业成绩</th>
                    <th>期中成绩</th>
                    <th>期末成绩</th>
                    <th>总成绩</th>
                  </tr>
                </thead>
                <tbody>
                  {graduationReport.courses?.map((course, index) => (
                    <tr key={index}>
                      <td>{course.course_name}</td>
                      <td>{course.course_code}</td>
                      <td>{course.course_type}</td>
                      <td>{course.homework_score}</td>
                      <td>{course.midterm_score}</td>
                      <td>{course.final_score}</td>
                      <td><strong>{course.total_score}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentGraduation;

