import React, { useState, useEffect } from 'react';
import { getAvailableCourses, enrollmentTransaction } from '../services/api';

const EnrollmentTransaction = ({ studentId }) => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (studentId) {
      loadCourses();
    }
  }, [studentId]);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const result = await getAvailableCourses(studentId);
      setCourses(result.courses || []);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || '加载课程列表失败'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (lessonId, lessonName) => {
    setLoading(true);
    setMessage(null);

    try {
      const result = await enrollmentTransaction({
        request_type: 'enroll',
        student_id: parseInt(studentId),
        lesson_id: lessonId
      });

      setMessage({
        type: 'success',
        text: result.message || '选课成功'
      });

      // 重新加载课程列表
      await loadCourses();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || error.response?.data?.details || '选课失败，请重试'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = async (lessonId, lessonName) => {
    if (!window.confirm(`确定要退选课程"${lessonName}"吗？`)) {
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const result = await enrollmentTransaction({
        request_type: 'drop',
        student_id: parseInt(studentId),
        lesson_id: lessonId
      });

      setMessage({
        type: 'success',
        text: result.message || '退课成功'
      });

      // 重新加载课程列表
      await loadCourses();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || error.response?.data?.details || '退课失败，请重试'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>选课事务管理</h2>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {loading && courses.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>加载中...</div>
      ) : (
        <div>
          <table className="table">
            <thead>
              <tr>
                <th>课程名称</th>
                <th>学分</th>
                <th>类型</th>
                <th>学期</th>
                <th>教室</th>
                <th>分类</th>
                <th>教师</th>
                <th>容量/已选</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.id}>
                  <td><strong>{course.name}</strong></td>
                  <td>{course.credit}</td>
                  <td>
                    <span className={`badge ${course.is_compulsory ? 'badge-compulsory' : 'badge-elective'}`}>
                      {course.is_compulsory ? '必修' : '选修'}
                    </span>
                  </td>
                  <td>第{course.semester}学期</td>
                  <td>{course.classroom}</td>
                  <td>{course.classification}</td>
                  <td>{course.teacher_name || '未分配'}</td>
                  <td>{course.current_enrollment}/{course.capacity}</td>
                  <td>
                    {course.enrolled ? (
                      <span className="badge badge-enrolled">已选</span>
                    ) : course.available ? (
                      <span className="badge badge-available">可选</span>
                    ) : (
                      <span className="badge badge-full">已满</span>
                    )}
                  </td>
                  <td>
                    {course.enrolled ? (
                      <button
                        className="btn btn-small btn-danger"
                        onClick={() => handleDrop(course.id, course.name)}
                        disabled={loading}
                      >
                        退课
                      </button>
                    ) : course.available ? (
                      <button
                        className="btn btn-small"
                        onClick={() => handleEnroll(course.id, course.name)}
                        disabled={loading}
                      >
                        选课
                      </button>
                    ) : (
                      <span style={{ color: '#999' }}>已满</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {courses.length === 0 && (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              暂无课程数据
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EnrollmentTransaction;
