const { dbPromise } = require('../database/db');

/**
 * 学生成绩统计模块控制器
 * 提供 StudentStatistics 结构的数据，用于 Student Dashboard
 */
class StatisticsController {
  /**
   * 获取学生成绩统计（StudentStatistics）
   * @route GET /api/student-statistics?student_id={id}
   */
  async getStudentStatistics(req, res) {
    try {
      const { student_id } = req.query;

      if (!student_id) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'student_id 为必填项',
        });
      }

      const studentIdInt = parseInt(student_id, 10);
      if (isNaN(studentIdInt)) {
        return res.status(400).json({
          error: '无效的学生ID',
          details: 'student_id 必须是数字',
        });
      }

      // 学生基本信息
      const student = await dbPromise.get(
        'SELECT id, name, class, assessment FROM students WHERE id = ?',
        [studentIdInt]
      );

      if (!student) {
        return res.status(404).json({
          error: 'No records found for this student',
        });
      }

      // 课程与成绩明细（包含教师、分类、学分等）
      const rows = await dbPromise.all(
        `SELECT 
           l.id AS lesson_id,
           l.name AS lesson_name,
           l.credit,
           l.classification,
           l.is_compulsory,
           l.semester,
           t.name AS teacher_name,
           e.homework_score,
           e.midterm_score,
           e.final_score,
           e.total_score
         FROM enrollments e
         JOIN lessons l ON e.lesson_id = l.id
         LEFT JOIN teachers t ON l.teacher_id = t.id
         WHERE e.student_id = ?
         ORDER BY l.semester, l.name`,
        [studentIdInt]
      );

      if (!rows || rows.length === 0) {
        return res.status(200).json({
          studentName: student.name,
          courses: [],
          summary: {
            totalCourses: 0,
            compulsoryCourses: 0,
            electiveCourses: 0,
            GPA: 0,
            totalCredits: 0,
            failedCourses: [],
            coursesByClassification: {},
          },
        });
      }

      // 处理课程数据 & 统计
      const courses = [];
      let totalCredits = 0;
      let totalGradePoints = 0;
      let compulsoryCourses = 0;
      let electiveCourses = 0;
      const failedCourses = [];
      const coursesByClassification = {};

      for (const row of rows) {
        const hasScores =
          row.homework_score != null ||
          row.midterm_score != null ||
          row.final_score != null ||
          row.total_score != null;

        let totalScore = row.total_score;
        if (hasScores && (totalScore == null || Number.isNaN(totalScore))) {
          totalScore =
            (row.homework_score || 0) * 0.2 +
            (row.midterm_score || 0) * 0.3 +
            (row.final_score || 0) * 0.5;
        }

        const credit = row.credit || 0;
        const isCompulsory = row.is_compulsory === 1;
        const gradePoint = hasScores ? calculateGradePoint(totalScore) : 0;

        if (hasScores) {
          totalCredits += credit;
          totalGradePoints += gradePoint * credit;
        }

        if (isCompulsory) compulsoryCourses += 1;
        else electiveCourses += 1;

        // 分类统计
        if (row.classification) {
          coursesByClassification[row.classification] =
            (coursesByClassification[row.classification] || 0) + 1;
        }

        const courseData = {
          lesson_name: row.lesson_name,
          score: hasScores ? parseFloat(totalScore.toFixed(2)) : 0,
          teacher_name: row.teacher_name || '未分配',
          type: isCompulsory ? 'Compulsory' : 'Elective',
          credit,
          classification: row.classification,
          component_scores: {
            homework: row.homework_score || 0,
            midterm: row.midterm_score || 0,
            final: row.final_score || 0,
          },
          semester: row.semester,
          graded: hasScores,
        };

        courses.push(courseData);

        if (hasScores && totalScore < 60) {
          failedCourses.push(courseData);
        }
      }

      const GPA =
        totalCredits > 0 ? parseFloat((totalGradePoints / totalCredits).toFixed(2)) : 0;

      const summary = {
        totalCourses: courses.length,
        compulsoryCourses,
        electiveCourses,
        GPA,
        totalCredits,
        failedCourses,
        coursesByClassification,
      };

      const result = {
        studentName: student.name,
        courses,
        summary,
      };

      return res.status(200).json(result);
    } catch (error) {
      console.error('获取学生统计信息错误:', error);
      return res.status(500).json({
        error: 'Failed to fetch student statistics',
        details: error.message,
      });
    }
  }

}

// 与成绩模块保持一致的 4.0 制绩点算法（独立函数，避免 this 绑定问题）
function calculateGradePoint(score) {
  const gp = (score - 50) / 10;
  return parseFloat(gp.toFixed(2));
}

module.exports = new StatisticsController();


