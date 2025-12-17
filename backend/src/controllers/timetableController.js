const { dbPromise } = require('../database/db');

/**
 * 课表相关控制器
 * - 学生课表：基于学生选课记录 + 课程排课信息
 * - 教师课表：基于老师所授课程 + 课程排课信息
 *
 * 约定：
 * - lessons.weekday: 1-7 对应 周一~周日，可为空表示未排课
 * - lessons.section_start: 起始节次（1-8）
 * - lessons.section_span: 一次上几节课（默认 2）
 */
class TimetableController {
  // GET /api/student-timetable/:studentId
  async getStudentTimetable(req, res) {
    try {
      const { studentId } = req.params;
      const studentIdInt = parseInt(studentId, 10);

      if (!studentIdInt || Number.isNaN(studentIdInt)) {
        return res.status(400).json({
          error: '无效的学生ID',
        });
      }

      const student = await dbPromise.get(
        'SELECT id, name, class FROM students WHERE id = ?',
        [studentIdInt]
      );

      if (!student) {
        return res.status(404).json({
          error: '学生不存在',
        });
      }

      const rows = await dbPromise.all(
        `SELECT 
           l.id AS lesson_id,
           l.name,
           l.weekday,
           l.section_start,
           COALESCE(l.section_span, 2) AS section_span,
           l.classroom,
           l.semester,
           t.name AS teacher_name
         FROM enrollments e
         JOIN lessons l ON e.lesson_id = l.id
         LEFT JOIN teachers t ON l.teacher_id = t.id
         WHERE e.student_id = ?
           AND l.weekday IS NOT NULL
           AND l.section_start IS NOT NULL
         ORDER BY l.weekday, l.section_start, l.name`,
        [studentIdInt]
      );

      return res.status(200).json({
        student: {
          id: student.id,
          name: student.name,
          class: student.class,
        },
        lessons: rows,
      });
    } catch (error) {
      console.error('获取学生课表失败:', error);
      return res.status(500).json({
        error: '获取学生课表失败',
        details: error.message,
      });
    }
  }

  // GET /api/teacher-timetable/:teacherId
  async getTeacherTimetable(req, res) {
    try {
      const { teacherId } = req.params;
      const teacherIdInt = parseInt(teacherId, 10);

      if (!teacherIdInt || Number.isNaN(teacherIdInt)) {
        return res.status(400).json({
          error: '无效的教师ID',
        });
      }

      const teacher = await dbPromise.get(
        'SELECT id, name FROM teachers WHERE id = ?',
        [teacherIdInt]
      );

      if (!teacher) {
        return res.status(404).json({
          error: '教师不存在',
        });
      }

      const rows = await dbPromise.all(
        `SELECT 
           l.id AS lesson_id,
           l.name,
           l.weekday,
           l.section_start,
           COALESCE(l.section_span, 2) AS section_span,
           l.classroom,
           l.semester
         FROM lessons l
         WHERE l.teacher_id = ?
           AND l.weekday IS NOT NULL
           AND l.section_start IS NOT NULL
         ORDER BY l.weekday, l.section_start, l.name`,
        [teacherIdInt]
      );

      return res.status(200).json({
        teacher: {
          id: teacher.id,
          name: teacher.name,
        },
        lessons: rows,
      });
    } catch (error) {
      console.error('获取教师课表失败:', error);
      return res.status(500).json({
        error: '获取教师课表失败',
        details: error.message,
      });
    }
  }

  /**
   * 更新课程的上课时间 / 节次 / 连上节数
   * @route PUT /api/course-schedule/:lessonId
   * @body { weekday, section_start, section_span, role, teacherId }
   */
  async updateCourseSchedule(req, res) {
    try {
      const { lessonId } = req.params;
      const lessonIdInt = parseInt(lessonId, 10);
      if (!lessonIdInt || Number.isNaN(lessonIdInt)) {
        return res.status(400).json({ error: '无效的课程ID' });
      }

      const { weekday, section_start, section_span, role, teacherId } = req.body;
      const weekdayInt = parseInt(weekday, 10);
      const sectionStartInt = parseInt(section_start, 10);
      const sectionSpanInt = parseInt(section_span ?? 2, 10);

      if (![1,2,3,4,5,6,7].includes(weekdayInt)) {
        return res.status(400).json({ error: 'weekday 必须是 1-7（周一到周日）' });
      }
      if (Number.isNaN(sectionStartInt) || sectionStartInt < 1 || sectionStartInt > 8) {
        return res.status(400).json({ error: 'section_start 必须是 1-8 之间的整数' });
      }
      if (Number.isNaN(sectionSpanInt) || sectionSpanInt < 1 || sectionSpanInt > 4) {
        return res.status(400).json({ error: 'section_span 必须是 1-4 之间的整数' });
      }
      if (sectionStartInt + sectionSpanInt - 1 > 8) {
        return res.status(400).json({ error: '节次超出 8 节，请调整起始节或连上节数' });
      }

      // 权限校验
      const lesson = await dbPromise.get(
        'SELECT id, teacher_id FROM lessons WHERE id = ?',
        [lessonIdInt]
      );
      if (!lesson) {
        return res.status(404).json({ error: '课程不存在' });
      }

      if (role === 'teacher') {
        const teacherIdInt = parseInt(teacherId, 10);
        if (!teacherIdInt || Number.isNaN(teacherIdInt)) {
          return res.status(400).json({ error: '缺少教师ID' });
        }
        if (lesson.teacher_id !== teacherIdInt) {
          return res.status(403).json({ error: '无权修改其他教师的课程课表' });
        }
      } else if (role !== 'admin') {
        return res.status(403).json({ error: '仅教师本人或管理员可修改课表' });
      }

      await dbPromise.run(
        `UPDATE lessons
           SET weekday = ?, section_start = ?, section_span = ?
         WHERE id = ?`,
        [weekdayInt, sectionStartInt, sectionSpanInt, lessonIdInt]
      );

      return res.status(200).json({
        message: '课表已更新',
        lesson_id: lessonIdInt,
        weekday: weekdayInt,
        section_start: sectionStartInt,
        section_span: sectionSpanInt,
      });
    } catch (error) {
      console.error('更新课程课表失败:', error);
      return res.status(500).json({
        error: '更新课程课表失败',
        details: error.message,
      });
    }
  }
}

module.exports = new TimetableController();


