import React, { useEffect, useState } from 'react';
import { getTeacherTimetable, updateCourseSchedule } from '../services/api';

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

const TeacherTimetable = ({ teacherId, role }) => {
  const [data, setData] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    if (!teacherId) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      setMessage(null);
      try {
        const res = await getTeacherTimetable(teacherId);
        setData(res);
        setLessons(res.lessons || []);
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
  }, [teacherId]);

  const buildGridMap = () => {
    const map = {};
    if (!lessons) return map;
    lessons.forEach((lesson) => {
      const span = lesson.section_span || 2;
      const startSection = lesson.section_start || 1;
      const key = `${lesson.weekday}-${startSection}`;
      map[key] = { ...lesson, span };
    });
    return map;
  };

  const gridMap = buildGridMap();

  const updateLessonField = (lessonId, field, value) => {
    setLessons((prev) =>
      prev.map((l) =>
        l.lesson_id === lessonId
          ? { ...l, [field]: value === '' ? '' : parseInt(value, 10) }
          : l
      )
    );
  };

  const handleSave = async (lesson) => {
    const { lesson_id, weekday, section_start, section_span } = lesson;
    if (!weekday || !section_start) {
      setMessage({ type: 'error', text: '请选择星期和起始节次' });
      return;
    }
    const span = section_span || 2;
    if (section_start + span - 1 > 8) {
      setMessage({ type: 'error', text: '节次超出 8 节，请调整起始节或连上节数' });
      return;
    }
    setSavingId(lesson_id);
    setMessage(null);
    try {
      await updateCourseSchedule(lesson_id, {
        weekday,
        section_start,
        section_span: span,
        role,
        teacherId,
      });
      setMessage({ type: 'success', text: '课表已更新' });
      const res = await getTeacherTimetable(teacherId);
      setData(res);
      setLessons(res.lessons || []);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || err.response?.data?.details || '更新失败',
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="card">
      <h2>我的课表（教师）</h2>
      {loading && <p>加载中...</p>}
      {error && <div className="message error">{error}</div>}
      {message && (
        <div className={`message ${message.type === 'error' ? 'error' : 'success'}`}>
          {message.text}
        </div>
      )}
      {data && (
        <>
          <p style={{ marginBottom: '0.75rem', color: '#4b5563' }}>
            教师：{data.teacher.name}（ID {data.teacher.id}）
          </p>
          {lessons && lessons.length > 0 && (
            <div className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
              <h3 style={{ marginTop: 0 }}>按课程修改上课时间</h3>
              <div style={{ overflowX: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>课程</th>
                      <th>教室</th>
                      <th>学期</th>
                      <th>星期</th>
                      <th>起始节次</th>
                      <th>连续节数</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lessons.map((lesson) => (
                      <tr key={lesson.lesson_id}>
                        <td>{lesson.name}</td>
                        <td>{lesson.classroom}</td>
                        <td>第{lesson.semester}学期</td>
                        <td>
                          <select
                            value={lesson.weekday || ''}
                            onChange={(e) =>
                              updateLessonField(lesson.lesson_id, 'weekday', e.target.value)
                            }
                          >
                            <option value="">选择</option>
                            {WEEKDAYS.map((d) => (
                              <option key={d.value} value={d.value}>
                                {d.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            value={lesson.section_start || ''}
                            onChange={(e) =>
                              updateLessonField(
                                lesson.lesson_id,
                                'section_start',
                                e.target.value
                              )
                            }
                          >
                            <option value="">选择</option>
                            {SECTIONS.map((s) => (
                              <option key={s} value={s}>
                                第{s}节
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            value={lesson.section_span || 2}
                            onChange={(e) =>
                              updateLessonField(
                                lesson.lesson_id,
                                'section_span',
                                e.target.value
                              )
                            }
                          >
                            {[1, 2, 3, 4].map((s) => (
                              <option key={s} value={s}>
                                {s} 节
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <button
                            className="btn btn-small"
                            onClick={() => handleSave(lesson)}
                            disabled={savingId === lesson.lesson_id}
                          >
                            {savingId === lesson.lesson_id ? '保存中...' : '保存'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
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
              默认每门课连续两节。后续会在此基础上加入「修改上课时间与节次」的编辑功能。
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default TeacherTimetable;


