const { dbPromise } = require('../database/db');

/**
 * 学生学年考核模块控制器
 * 计算评定学生的考核等级
 */
class AssessmentController {
  /**
   * 评估学生学年表现
   * @param {Object} req - 请求对象
   * @param {Object} res - 响应对象
   */
  async assessStudent(req, res) {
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
          error: 'No student found with the given ID.',
          details: `未找到ID为 ${student_id} 的学生`
        });
      }

      // 获取所有必修课程成绩（使用 is_compulsory 字段）
      const compulsoryCourses = await dbPromise.all(
        `SELECT l.name,
                e.homework_score, e.midterm_score, e.final_score, e.total_score
         FROM enrollments e
         JOIN lessons l ON e.lesson_id = l.id
         WHERE e.student_id = ? AND l.is_compulsory = 1`,
        [student_id]
      );

      // 循环检查所有必修课是否通过
      let allPassed = true;
      for (const course of compulsoryCourses) {
        // 计算总成绩
        let totalScore = course.total_score;
        if (!totalScore) {
          totalScore = (course.homework_score || 0) * 0.2 +
                      (course.midterm_score || 0) * 0.3 +
                      (course.final_score || 0) * 0.5;
        }

        // 判断是否通过（60分及格）
        if (totalScore < 60) {
          allPassed = false;
          break;
        }
      }

      // 评定考核等级
      let assessment = '';
      if (!allPassed) {
        assessment = '不及格';
      } else {
        // 计算平均成绩
        const allCourses = await dbPromise.all(
          `SELECT e.homework_score, e.midterm_score, e.final_score, e.total_score
           FROM enrollments e
           JOIN lessons l ON e.lesson_id = l.id
           WHERE e.student_id = ?`,
          [student_id]
        );

        let totalScoreSum = 0;
        let courseCount = 0;

        for (const course of allCourses) {
          let totalScore = course.total_score;
          if (!totalScore) {
            totalScore = (course.homework_score || 0) * 0.2 +
                        (course.midterm_score || 0) * 0.3 +
                        (course.final_score || 0) * 0.5;
          }
          totalScoreSum += totalScore;
          courseCount++;
        }

        const averageScore = courseCount > 0 ? totalScoreSum / courseCount : 0;

        // 判断等级
        if (averageScore > 85) {
          assessment = '优秀';
        } else {
          assessment = '及格';
        }
      }

      // 更新学生评估信息
      await dbPromise.run(
        'UPDATE students SET assessment = ? WHERE id = ?',
        [assessment, student_id]
      );

      // 生成评估描述
      const assessmentDescription = this.generateAssessmentDescription(
        assessment,
        student.name,
        compulsoryCourses.length
      );

      return res.status(200).json({
        assessment: assessmentDescription,
        student_id: student_id,
        student_name: student.name,
        grade: assessment
      });
    } catch (error) {
      console.error('评估学生错误:', error);
      return res.status(500).json({
        error: '评估学生失败',
        details: error.message
      });
    }
  }

  /**
   * 生成评估描述文本
   */
  generateAssessmentDescription(grade, studentName, courseCount) {
    const descriptions = {
      '优秀': `${studentName} 同学在本学年表现优秀，所有必修课程均通过，平均成绩超过85分，综合评定为优秀。`,
      '及格': `${studentName} 同学在本学年表现良好，所有必修课程均通过，综合评定为及格。`,
      '不及格': `${studentName} 同学在本学年存在未通过的必修课程，综合评定为不及格，需要补考或重修相关课程。`
    };

    return descriptions[grade] || '评估完成';
  }
}

module.exports = new AssessmentController();


