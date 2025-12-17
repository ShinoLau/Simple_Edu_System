const { dbPromise } = require('../database/db');

// 辅助函数：根据百分制成绩计算绩点（新公式：(score-50)/10，最低为0）
function calcGradePoint(score) {
  if (score == null) return 0;
  const gp = score < 50 ? 0 : (score - 50) / 10;
  return parseFloat(gp.toFixed(2));
}

// 辅助函数：根据成绩获取等级
function getLetterGradeLocal(score) {
  if (score >= 90) return 'A';
  if (score >= 85) return 'A-';
  if (score >= 82) return 'B+';
  if (score >= 78) return 'B';
  if (score >= 75) return 'B-';
  if (score >= 72) return 'C+';
  if (score >= 68) return 'C';
  if (score >= 64) return 'C-';
  if (score >= 60) return 'D';
  return 'F';
}

// 辅助函数：计算平均分
function calcAverageScoreLocal(courses) {
  if (!courses || courses.length === 0) return 0;
  const sum = courses.reduce((acc, course) => acc + course.total_score, 0);
  return parseFloat((sum / courses.length).toFixed(2));
}

/**
 * 成绩查询分析模块控制器
 * 合并成绩查询与绩点计算功能
 */
class GradeController {
  /**
   * 获取学生成绩报告（包含GPA计算）
   * @param {Object} req - 请求对象
   * @param {Object} res - 响应对象
   */
  async getGradeReport(req, res) {
    try {
      const { studentId } = req.params;
      const { role, teacherId } = req.query || {};

      // 输入验证
      if (!studentId) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'studentId 为必填项'
        });
      }

      // 验证学生是否存在
      const student = await dbPromise.get(
        'SELECT * FROM students WHERE id = ?',
        [studentId]
      );

      if (!student) {
        return res.status(404).json({
          error: '学生不存在',
          details: `未找到ID为 ${studentId} 的学生`
        });
      }

      // 获取学生所有课程成绩（遍历成绩数据集合）
      const isTeacher = role === 'teacher' && teacherId;
      const params = isTeacher ? [studentId, parseInt(teacherId, 10)] : [studentId];
      const enrollments = await dbPromise.all(
        `SELECT l.id, l.name, l.credit,
                CASE WHEN l.is_compulsory = 1 THEN 'Compulsory' ELSE 'Elective' END as type,
                e.homework_score, e.midterm_score, e.final_score, e.total_score
         FROM enrollments e
         JOIN lessons l ON e.lesson_id = l.id
         WHERE e.student_id = ?
           ${isTeacher ? 'AND l.teacher_id = ?' : ''}
         ORDER BY l.semester, l.name`,
        params
      );

      if (enrollments.length === 0) {
        return res.status(200).json({
          student_id: studentId,
          student_name: student.name,
          student_class: student.class,
          message: '该学生暂无成绩记录',
          courses: [],
          statistics: {
            total_courses: 0,
            total_credits: 0,
            gpa: 0
          }
        });
      }

      // 处理成绩数据并实时累加计算GPA
      const courses = [];
      let totalPoints = 0;
      let totalCredits = 0;

      for (const enrollment of enrollments) {
        const hasScores =
          enrollment.homework_score != null ||
          enrollment.midterm_score != null ||
          enrollment.final_score != null ||
          enrollment.total_score != null;

        // 计算总成绩（如果未计算）
        let totalScore = enrollment.total_score;
        if (hasScores && (totalScore == null || Number.isNaN(totalScore))) {
          totalScore =
            (enrollment.homework_score || 0) * 0.2 +
            (enrollment.midterm_score || 0) * 0.3 +
            (enrollment.final_score || 0) * 0.5;
        }

        // 只有已录入成绩的课程才计入GPA
        let gradePoint = 0;
        const credit = enrollment.credit || 2; // 学分
        if (hasScores) {
          gradePoint = calcGradePoint(totalScore);
          totalPoints += gradePoint * credit;
          totalCredits += credit;
        }

        courses.push({
          course_id: enrollment.id,
          course_name: enrollment.name,
          course_type: enrollment.type,
          credit: credit,
          homework_score: enrollment.homework_score || 0,
          midterm_score: enrollment.midterm_score || 0,
          final_score: enrollment.final_score || 0,
          total_score: hasScores ? parseFloat(totalScore.toFixed(2)) : 0,
          graded: hasScores,
          grade_point: gradePoint,
          letter_grade: getLetterGradeLocal(totalScore)
        });
      }

      // 计算GPA
      const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

      // 计算所有学生的GPA用于排名（使用相同的计算方法）
      const allStudents = await dbPromise.all(
        `SELECT s.id, s.name,
                e.homework_score, e.midterm_score, e.final_score, e.total_score,
                l.credit
         FROM students s
         LEFT JOIN enrollments e ON s.id = e.student_id
         LEFT JOIN lessons l ON e.lesson_id = l.id
         WHERE e.student_id IS NOT NULL`
      );

      // 按学生分组计算GPA
      const studentGPAMap = {};
      for (const row of allStudents) {
        const hasScores =
          row.homework_score != null ||
          row.midterm_score != null ||
          row.final_score != null ||
          row.total_score != null;

        if (!studentGPAMap[row.id]) {
          studentGPAMap[row.id] = {
            id: row.id,
            name: row.name,
            totalPoints: 0,
            totalCredits: 0,
          };
        }

        if (!hasScores) {
          continue; // 未录入成绩的不计入绩点
        }

        let totalScore = row.total_score;
        if (totalScore == null || Number.isNaN(totalScore)) {
          totalScore =
            (row.homework_score || 0) * 0.2 +
            (row.midterm_score || 0) * 0.3 +
            (row.final_score || 0) * 0.5;
        }

        const gradePoint = calcGradePoint(totalScore);
        const credit = row.credit || 2;
        studentGPAMap[row.id].totalPoints += gradePoint * credit;
        studentGPAMap[row.id].totalCredits += credit;
      }

      // 计算每个学生的GPA
      const allStudentsGPA = Object.values(studentGPAMap).map(s => ({
        id: s.id,
        name: s.name,
        gpa: s.totalCredits > 0 ? s.totalPoints / s.totalCredits : 0
      })).sort((a, b) => b.gpa - a.gpa);

      // 计算当前学生的排名
      const rank = allStudentsGPA.findIndex(s => s.id === parseInt(studentId)) + 1;

      // 生成综合成绩报告
      const report = {
        // 表头信息（包含学号、姓名、平均绩点、排名）
        header: {
          student_id: studentId,
          student_name: student.name,
          student_class: student.class,
          gpa: parseFloat(gpa.toFixed(2)),
          rank: rank || 0,
          total_students: allStudentsGPA.length,
          report_date: new Date().toISOString().split('T')[0],
          report_type: '成绩查询分析报告'
        },
        // 成绩行（重复的课程+成绩记录）
        courses: courses,
        // 统计页脚
        statistics: {
          total_courses: courses.length,
          total_credits: totalCredits,
          gpa: parseFloat(gpa.toFixed(2)),
          average_score: calcAverageScoreLocal(courses),
          passed_courses: courses.filter(c => c.graded && c.total_score >= 60).length,
          failed_courses: courses.filter(c => c.graded && c.total_score < 60).length
        }
      };

      return res.status(200).json(report);
    } catch (error) {
      console.error('获取成绩报告错误:', error);
      return res.status(500).json({
        error: '获取成绩报告失败',
        details: error.message
      });
    }
  }

  /**
   * 管理/教师：获取任课课程列表（教师只看自己课，管理员看全部）
   */
  async getTeacherCourses(req, res) {
    try {
      const { role, teacherId } = req.query || {};

      if (role === 'teacher') {
        const tId = parseInt(teacherId, 10);
        if (!tId) {
          return res.status(400).json({ error: '缺少必需参数', details: 'teacherId 为必填项' });
        }
        const courses = await dbPromise.all(
          `SELECT l.id, l.name, l.semester, l.classroom, l.classification, l.credit
           FROM lessons l
           WHERE l.teacher_id = ?
           ORDER BY l.semester, l.name`,
          [tId]
        );
        return res.status(200).json({ courses });
      }

      // 管理员：查看所有课程
      const courses = await dbPromise.all(
        `SELECT l.id, l.name, l.semester, l.classroom, l.classification, l.credit,
                t.name AS teacher_name
         FROM lessons l
         LEFT JOIN teachers t ON l.teacher_id = t.id
         ORDER BY l.semester, l.name`,
      );
      return res.status(200).json({ courses });
    } catch (error) {
      console.error('获取课程列表错误:', error);
      return res.status(500).json({ error: '获取课程列表失败', details: error.message });
    }
  }

  /**
   * 管理/教师：按课程获取学生成绩
   */
  async getCourseGrades(req, res) {
    try {
      const { courseId } = req.params;
      const { role, teacherId } = req.query || {};

      if (!courseId) {
        return res.status(400).json({ error: '缺少必需参数', details: 'courseId 为必填项' });
      }

      const course = await dbPromise.get(
        `SELECT l.id, l.name, l.semester, l.classroom, l.classification, l.credit,
                l.teacher_id, t.name AS teacher_name
         FROM lessons l
         LEFT JOIN teachers t ON l.teacher_id = t.id
         WHERE l.id = ?`,
        [courseId]
      );

      if (!course) {
        return res.status(404).json({ error: '课程不存在' });
      }

      if (role === 'teacher') {
        const tId = parseInt(teacherId, 10);
        if (!tId || course.teacher_id !== tId) {
          return res.status(403).json({ error: '无权查看该课程的成绩' });
        }
      }

      const rows = await dbPromise.all(
        `SELECT e.student_id, s.name AS student_name, s.class,
                e.homework_score, e.midterm_score, e.final_score, e.total_score
         FROM enrollments e
         JOIN students s ON e.student_id = s.id
         WHERE e.lesson_id = ?
         ORDER BY s.id`,
        [courseId]
      );

      // 统计：不及格(<60)、及格(60-84.99)、优秀(>=85)
      let fail = 0;
      let pass = 0;
      let excellent = 0;
      for (const r of rows) {
        if (r.total_score == null) continue;
        const score = r.total_score;
        if (score < 60) fail++;
        else if (score >= 85) excellent++;
        else pass++;
      }

      return res.status(200).json({
        course,
        grades: rows,
        stats: { fail, pass, excellent },
      });
    } catch (error) {
      console.error('按课程获取成绩错误:', error);
      return res.status(500).json({ error: '按课程获取成绩失败', details: error.message });
    }
  }

  /**
   * 管理/教师：按课程更新某学生成绩（整数校验，0-100）
   */
  async updateCourseGrade(req, res) {
    try {
      const { courseId, studentId } = req.params;
      const { role, teacherId, homework_score, midterm_score, final_score } = req.body;

      if (!courseId || !studentId) {
        return res.status(400).json({ error: '缺少必需参数', details: 'courseId 和 studentId 为必填项' });
      }

      const course = await dbPromise.get(
        'SELECT id, teacher_id FROM lessons WHERE id = ?',
        [courseId]
      );
      if (!course) {
        return res.status(404).json({ error: '课程不存在' });
      }
      if (role === 'teacher') {
        const tId = parseInt(teacherId, 10);
        if (!tId || course.teacher_id !== tId) {
          return res.status(403).json({ error: '无权修改该课程的成绩' });
        }
      }

      const enrollment = await dbPromise.get(
        'SELECT * FROM enrollments WHERE student_id = ? AND lesson_id = ?',
        [studentId, courseId]
      );
      if (!enrollment) {
        return res.status(404).json({ error: '成绩更新失败', details: '该学生未选修此课程' });
      }

      const scores = {
        homework_score,
        midterm_score,
        final_score,
      };
      for (const [key, val] of Object.entries(scores)) {
        if (val === undefined || val === null) continue;
        if (!Number.isInteger(val) || val < 0 || val > 100) {
          return res.status(400).json({
            error: '成绩无效',
            details: `${key} 必须是 0 到 100 之间的整数`,
          });
        }
      }

      const hw = homework_score ?? enrollment.homework_score ?? 0;
      const mid = midterm_score ?? enrollment.midterm_score ?? 0;
      const fin = final_score ?? enrollment.final_score ?? 0;
      const totalScore = hw * 0.2 + mid * 0.3 + fin * 0.5;

      await dbPromise.run(
        `UPDATE enrollments
         SET homework_score = ?, midterm_score = ?, final_score = ?, total_score = ?
         WHERE student_id = ? AND lesson_id = ?`,
        [hw, mid, fin, totalScore, studentId, courseId]
      );

      return res.status(200).json({
        message: '成绩更新成功',
        student_id: parseInt(studentId, 10),
        lesson_id: parseInt(courseId, 10),
        homework_score: hw,
        midterm_score: mid,
        final_score: fin,
        total_score: totalScore.toFixed(2),
      });
    } catch (error) {
      console.error('按课程更新成绩错误:', error);
      return res.status(500).json({ error: '更新成绩失败', details: error.message });
    }
  }
}

module.exports = new GradeController();


