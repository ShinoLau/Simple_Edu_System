const { dbPromise } = require('../database/db');

/**
 * 学生毕业模块控制器
 * 处理学生毕业流程：检查必修课、生成报告、删除记录
 */
class StudentController {
  /**
   * 删除学生（毕业处理）
   * @param {Object} req - 请求对象
   * @param {Object} res - 响应对象
   */
  async deleteStudent(req, res) {
    try {
      const { student_id } = req.body;

      // 输入验证
      if (!student_id) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'student_id 为必填项'
        });
      }

      // 验证学生是否存在
      const student = await dbPromise.get(
        'SELECT * FROM students WHERE id = ?',
        [student_id]
      );

      if (!student) {
        return res.status(404).json({
          error: '学生不存在',
          details: `未找到ID为 ${student_id} 的学生`
        });
      }

      // 获取所有必修课程（使用 is_compulsory 字段）
      const compulsoryLessons = await dbPromise.all(
        `SELECT l.*, e.homework_score, e.midterm_score, e.final_score, e.total_score
         FROM enrollments e
         JOIN lessons l ON e.lesson_id = l.id
         WHERE e.student_id = ? AND l.is_compulsory = 1`,
        [student_id]
      );

      // 检查所有必修课是否合格（循环检查）
      const failedCourses = [];
      for (const course of compulsoryLessons) {
        // 计算总成绩（如果未计算）
        let totalScore = course.total_score;
        if (!totalScore) {
          totalScore = (course.homework_score || 0) * 0.2 +
                      (course.midterm_score || 0) * 0.3 +
                      (course.final_score || 0) * 0.5;
        }

        // 判断是否合格（60分及格）
        if (totalScore < 60) {
          failedCourses.push({
            name: course.name,
            code: course.code,
            total_score: totalScore.toFixed(2)
          });
        }
      }

      // 如果有不合格的必修课，终止操作
      if (failedCourses.length > 0) {
        return res.status(400).json({
          error: '毕业审核失败',
          details: '存在不合格的必修课程',
          failed_courses: failedCourses,
          message: '学生不能毕业，请先完成所有必修课程'
        });
      }

      // 获取所有课程成绩（循环输出）
      const allEnrollments = await dbPromise.all(
        `SELECT l.name, l.code, l.is_compulsory,
                e.homework_score, e.midterm_score, e.final_score, e.total_score
         FROM enrollments e
         JOIN lessons l ON e.lesson_id = l.id
         WHERE e.student_id = ?`,
        [student_id]
      );

      // 计算总成绩（如果未计算）
      const gradeReport = [];
      for (const enrollment of allEnrollments) {
        let totalScore = enrollment.total_score;
        if (!totalScore) {
          totalScore = (enrollment.homework_score || 0) * 0.2 +
                      (enrollment.midterm_score || 0) * 0.3 +
                      (enrollment.final_score || 0) * 0.5;
        }

        gradeReport.push({
          course_name: enrollment.name,
          course_code: enrollment.code,
          course_type: enrollment.is_compulsory === 1 ? 'Compulsory' : 'Elective',
          homework_score: enrollment.homework_score || 0,
          midterm_score: enrollment.midterm_score || 0,
          final_score: enrollment.final_score || 0,
          total_score: parseFloat(totalScore.toFixed(2))
        });
      }

      // 生成毕业报告
      const graduationReport = {
        student_id: student_id,
        student_name: student.name,
        student_class: student.class,
        graduation_date: new Date().toISOString().split('T')[0],
        total_courses: gradeReport.length,
        courses: gradeReport
      };

      // 删除学生记录（级联删除enrollments）
      await dbPromise.run(
        'DELETE FROM students WHERE id = ?',
        [student_id]
      );

      return res.status(200).json({
        message: 'Student and enrollments deleted successfully',
        studentId: student_id,
        graduation_report: graduationReport
      });
    } catch (error) {
      console.error('删除学生错误:', error);
      return res.status(500).json({
        error: 'Failed to delete student and enrollments',
        details: error.message
      });
    }
  }

  /**
   * 管理员：新生入学（创建学生）
   * @route POST /api/create-student
   * body: { id, name, class, role }
   * - 密码默认为学号（id）
   */
  async createStudent(req, res) {
    try {
      const { id, name, class: studentClass, role } = req.body;

      if (role !== 'admin') {
        return res.status(403).json({
          error: '无权限',
          details: '只有管理员可以添加新生',
        });
      }

      if (!id || !name) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'id 和 name 为必填项',
        });
      }

      const idInt = parseInt(id, 10);
      if (Number.isNaN(idInt) || idInt <= 0) {
        return res.status(400).json({
          error: '无效的学号',
          details: 'id 必须是正整数',
        });
      }

      const existing = await dbPromise.get(
        'SELECT id FROM students WHERE id = ?',
        [idInt]
      );
      if (existing) {
        return res.status(400).json({
          error: '学号已存在',
          details: `学号 ${idInt} 已被使用`,
        });
      }

      const password = String(idInt);
      await dbPromise.run(
        'INSERT INTO students (id, name, password, class, assessment) VALUES (?, ?, ?, ?, ?)',
        [idInt, name, password, studentClass || null, null]
      );

      return res.status(201).json({
        message: '新生创建成功',
        student: {
          id: idInt,
          name,
          class: studentClass || null,
          password,
        },
      });
    } catch (error) {
      console.error('创建新生错误:', error);
      return res.status(500).json({
        error: '创建新生失败',
        details: error.message,
      });
    }
  }
}

module.exports = new StudentController();


