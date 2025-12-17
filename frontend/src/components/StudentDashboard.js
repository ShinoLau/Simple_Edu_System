import React, { useEffect, useState } from 'react';
import { getStudentStatistics } from '../services/api';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const CLASS_COLORS = ['#3b82f6', '#10b981', '#f97316', '#facc15', '#6366f1', '#ec4899'];

const StudentDashboard = ({ studentId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (studentId) {
      fetchStatistics();
    }
  }, [studentId]);

  const fetchStatistics = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getStudentStatistics(studentId);
      setData(result);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.details ||
          '加载学生统计信息失败'
      );
    } finally {
      setLoading(false);
    }
  };

  const buildClassificationPieData = () => {
    if (!data?.summary?.coursesByClassification) return [];
    return Object.entries(data.summary.coursesByClassification).map(
      ([name, value]) => ({
        name,
        value,
      })
    );
  };

  const buildCourseScoreData = () => {
    if (!data?.courses) return [];
    return data.courses.map((course) => ({
      name: course.lesson_name,
      score: course.score,
    }));
  };

  const stats = data?.summary;

  return (
    <div className="card">
      <h2>成绩 Dashboard</h2>

      {loading && !data && (
        <div style={{ textAlign: 'center', padding: '2rem' }}>加载中...</div>
      )}

      {error && (
        <div className="message error">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* 顶部统计卡片 */}
          <div className="stats-grid">
            <div className="stat-card">
              <h3>学生姓名</h3>
              <div className="value" style={{ fontSize: '1.5rem' }}>
                {data.studentName}
              </div>
            </div>
            <div className="stat-card">
              <h3>GPA</h3>
              <div className="value">
                {stats?.GPA ?? 0}
              </div>
            </div>
            <div className="stat-card">
              <h3>总学分</h3>
              <div className="value">
                {stats?.totalCredits ?? 0}
              </div>
            </div>
            <div className="stat-card">
              <h3>课程数（必修 / 选修）</h3>
              <div className="value" style={{ fontSize: '1.3rem' }}>
                {stats?.totalCourses ?? 0}{' '}
                <span style={{ fontSize: '0.9rem' }}>
                  ({stats?.compulsoryCourses ?? 0} 必修 /{' '}
                  {stats?.electiveCourses ?? 0} 选修)
                </span>
              </div>
            </div>
          </div>

          {/* 图表区域 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 1.2fr',
              gap: '1.5rem',
              marginTop: '2rem',
            }}
          >
            {/* 柱状图：各课程成绩 */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e5e7eb',
                padding: '1rem',
              }}
            >
              <h3 style={{ marginBottom: '0.75rem' }}>课程成绩分布</h3>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart
                    data={buildCourseScoreData()}
                    margin={{ top: 10, right: 10, bottom: 40, left: 0 }}
                  >
                    <XAxis
                      dataKey="name"
                      angle={-30}
                      textAnchor="end"
                      interval={0}
                      height={60}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 饼图：按分类统计课程数量 */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e5e7eb',
                padding: '1rem',
              }}
            >
              <h3 style={{ marginBottom: '0.75rem' }}>课程分类分布</h3>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={buildClassificationPieData()}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {buildClassificationPieData().map((entry, index) => (
                        <Cell
                          key={`cell-${entry.name}`}
                          fill={CLASS_COLORS[index % CLASS_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 不及格课程列表 */}
          {stats?.failedCourses && stats.failedCourses.length > 0 && (
            <div style={{ marginTop: '2rem' }}>
              <h3 style={{ marginBottom: '1rem', color: '#b91c1c' }}>不及格课程</h3>
              <table className="table">
                <thead>
                  <tr>
                    <th>课程名称</th>
                    <th>分类</th>
                    <th>学分</th>
                    <th>成绩</th>
                    <th>教师</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.failedCourses.map((course, idx) => (
                    <tr key={idx}>
                      <td>{course.lesson_name}</td>
                      <td>{course.classification}</td>
                      <td>{course.credit}</td>
                      <td style={{ color: '#b91c1c', fontWeight: 600 }}>
                        {course.score}
                      </td>
                      <td>{course.teacher_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default StudentDashboard;



