import React, { useEffect, useState } from 'react';
import { getStudentTimetable } from '../services/api';

const WEEKDAYS = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 7, label: '周日' },
];

const SECTIONS = [1, 2, 3, 4, 5, 6, 7, 8];

const StudentTimetable = ({ studentId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!studentId) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getStudentTimetable(studentId);
        setData(res);
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.details ||
            '获取课表失败'
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [studentId]);

  // 将后端返回的 lessons 映射到 (weekday, section) -> 课程
  const buildGridMap = () => {
    const map = {};
    if (!data || !data.lessons) return map;
    data.lessons.forEach((lesson) => {
      const span = lesson.section_span || 2;
      const startSection = lesson.section_start || 1;
      const key = `${lesson.weekday}-${startSection}`;
      map[key] = { ...lesson, span };
    });
    return map;
  };

  const gridMap = buildGridMap();

  return (
    <div className="card">
      <h2>我的课表</h2>
      {loading && <p>加载中...</p>}
      {error && <div className="message error">{error}</div>}
      {data && (
        <>
          <p style={{ marginBottom: '0.75rem', color: '#4b5563' }}>
            学生：{data.student.name}（学号 {data.student.id}
            ，班级 {data.student.class || '未设置'}）
          </p>
          <div className="timetable-wrapper">
            <table className="timetable">
              <thead>
                <tr>
                  <th>节次 / 星期</th>
                  {WEEKDAYS.map((d) => (
                    <th key={d.value}>{d.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SECTIONS.map((sec) => (
                  <tr
                    key={sec}
                    className={sec === 5 ? 'timetable-afternoon-divider' : ''}
                  >
                    <td className="timetable-section">{sec}</td>
                    {WEEKDAYS.map((d) => {
                      const startKey = `${d.value}-${sec}`;
                      const lesson = gridMap[startKey];

                      // 如果这一节是某门课的起始节，则渲染一个 rowSpan 的单元格
                      if (lesson) {
                        return (
                          <td
                            key={startKey}
                            className="timetable-cell has-lesson"
                            rowSpan={lesson.span}
                          >
                            <div className="timetable-lesson">
                              <div className="timetable-lesson-name">
                                {lesson.name}
                              </div>
                              <div className="timetable-lesson-meta">
                                {lesson.classroom} | 第{lesson.semester}学期
                              </div>
                            </div>
                          </td>
                        );
                      }

                      // 如果不是起始节，但这节课已被上一行的 rowSpan 覆盖，则不再渲染单元格
                      const isCoveredBySpan = Object.values(gridMap).some(
                        (l) =>
                          l.weekday === d.value &&
                          sec > (l.section_start || 1) &&
                          sec < (l.section_start || 1) + (l.span || 2)
                      );
                      if (isCoveredBySpan) {
                        return null;
                      }

                      return <td key={startKey} className="timetable-cell" />;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="timetable-hint">
              默认每门课连续两节。如需调整上课时间和节次，将在教师端课表编辑中实现。
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default StudentTimetable;


