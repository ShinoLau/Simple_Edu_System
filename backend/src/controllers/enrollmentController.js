const { dbPromise } = require('../database/db');

/**
 * 选课事务管理控制器
 * 处理选课和退课请求
 */
class EnrollmentController {
  /**
   * 获取所有可选课程
   */
  async getAvailableCourses(req, res) {
    try {
      const { studentId } = req.params;

      if (!studentId) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'studentId 为必填项'
        });
      }

      // 获取所有课程
      const allLessons = await dbPromise.all(
        `SELECT l.*, t.name as teacher_name,
                CASE WHEN l.is_compulsory = 1 THEN 'Compulsory' ELSE 'Elective' END as type
         FROM lessons l
         LEFT JOIN teachers t ON l.teacher_id = t.id
         ORDER BY l.semester, l.name`
      );

      // 获取学生已选课程
      const enrolledLessons = await dbPromise.all(
        'SELECT lesson_id FROM enrollments WHERE student_id = ?',
        [studentId]
      );
      const enrolledIds = new Set(enrolledLessons.map(e => e.lesson_id));

      // 标记是否已选
      const courses = allLessons.map(lesson => ({
        id: lesson.id,
        name: lesson.name,
        credit: lesson.credit,
        type: lesson.type,
        is_compulsory: lesson.is_compulsory === 1,
        semester: lesson.semester,
        classroom: lesson.classroom,
        classification: lesson.classification,
        teacher_name: lesson.teacher_name,
        capacity: lesson.capacity,
        current_enrollment: lesson.current_enrollment,
        available: lesson.current_enrollment < lesson.capacity,
        enrolled: enrolledIds.has(lesson.id)
      }));

      return res.status(200).json({
        courses
      });
    } catch (error) {
      console.error('获取课程列表错误:', error);
      return res.status(500).json({
        error: '获取课程列表失败',
        details: error.message
      });
    }
  }

  /**
   * 处理选课事务（选课/退课）
   * @param {Object} req - 请求对象
   * @param {Object} res - 响应对象
   */
  async handleEnrollmentTransaction(req, res) {
    try {
      const { request_type, student_id, lesson_id } = req.body;

      // 输入验证
      if (!request_type || !student_id || !lesson_id) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'request_type, student_id, lesson_id 均为必填项'
        });
      }

      if (!['enroll', 'drop'].includes(request_type)) {
        return res.status(400).json({
          error: '无效的请求类型',
          details: 'request_type 必须是 "enroll" 或 "drop"'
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

      // 验证课程是否存在
      const lesson = await dbPromise.get(
        'SELECT * FROM lessons WHERE id = ?',
        [lesson_id]
      );

      if (!lesson) {
        return res.status(404).json({
          error: '课程不存在',
          details: `未找到ID为 ${lesson_id} 的课程`
        });
      }

      // 根据请求类型处理（使用独立的内部函数，避免 this 绑定问题）
      if (request_type === 'enroll') {
        return await handleEnrollInternal(res, student_id, lesson_id, lesson);
      } else {
        return await handleDropInternal(res, student_id, lesson_id);
      }
    } catch (error) {
      console.error('选课事务处理错误:', error);
      return res.status(500).json({
        error: '处理选课事务失败',
        details: error.message
      });
    }
  }

}

// 内部函数：处理选课逻辑（不依赖 this）
async function handleEnrollInternal(res, studentId, lessonId, lesson) {
  try {
    // 检查是否已选修
    const existingEnrollment = await dbPromise.get(
      'SELECT * FROM enrollments WHERE student_id = ? AND lesson_id = ?',
      [studentId, lessonId]
    );

    if (existingEnrollment) {
      return res.status(400).json({
        error: '选课失败',
        details: '该学生已选修此课程',
      });
    }

    // 检查课程容量
    if (lesson.current_enrollment >= lesson.capacity) {
      return res.status(400).json({
        error: '选课失败',
        details: '课程容量已满',
      });
    }

    // 检查时间冲突（循环遍历已选课程）
    const studentEnrollments = await dbPromise.all(
      `SELECT l.* FROM enrollments e
         JOIN lessons l ON e.lesson_id = l.id
         WHERE e.student_id = ?`,
      [studentId]
    );

    // 简单的时间冲突检查：同一学期同一教室的课程视为冲突
    for (const enrolledLesson of studentEnrollments) {
      if (
        enrolledLesson.semester === lesson.semester &&
        enrolledLesson.classroom === lesson.classroom
      ) {
        return res.status(400).json({
          error: '选课失败',
          details: `与已选课程 "${enrolledLesson.name}" 可能存在时间冲突（同一学期同一教室）`,
        });
      }
    }

    // 执行选课
    await dbPromise.run(
      'INSERT INTO enrollments (student_id, lesson_id, homework_score, midterm_score, final_score, total_score) VALUES (?, ?, NULL, NULL, NULL, NULL)',
      [studentId, lessonId]
    );

    // 更新课程当前选课人数
    await dbPromise.run(
      'UPDATE lessons SET current_enrollment = current_enrollment + 1 WHERE id = ?',
      [lessonId]
    );

    return res.status(200).json({
      message: '选课成功',
      request_type: 'enroll',
      student_id: studentId,
      lesson_id: lessonId,
      lesson_name: lesson.name,
    });
  } catch (error) {
    console.error('选课处理错误:', error);
    return res.status(500).json({
      error: '选课失败',
      details: error.message,
    });
  }
}

// 内部函数：处理退课逻辑（不依赖 this）
async function handleDropInternal(res, studentId, lessonId) {
  try {
    // 检查是否已选修（存在性判断）
    const enrollment = await dbPromise.get(
      'SELECT * FROM enrollments WHERE student_id = ? AND lesson_id = ?',
      [studentId, lessonId]
    );

    if (!enrollment) {
      return res.status(404).json({
        error: '退课失败',
        details: '该学生未选修此课程',
      });
    }

      // 检查是否已有成绩（任一分数 > 0 或 total_score > 0），已有成绩则禁止退课
      if (
        (enrollment.homework_score || 0) > 0 ||
        (enrollment.midterm_score || 0) > 0 ||
        (enrollment.final_score || 0) > 0 ||
        (enrollment.total_score || 0) > 0
      ) {
        return res.status(400).json({
          error: '退课失败',
          details: '课程已出成绩，不可退课'
        });
      }

      // 执行退课
    await dbPromise.run(
      'DELETE FROM enrollments WHERE student_id = ? AND lesson_id = ?',
      [studentId, lessonId]
    );

    // 更新课程当前选课人数
    await dbPromise.run(
      'UPDATE lessons SET current_enrollment = current_enrollment - 1 WHERE id = ?',
      [lessonId]
    );

    return res.status(200).json({
      message: '退课成功',
      request_type: 'drop',
      student_id: studentId,
      lesson_id: lessonId,
    });
  } catch (error) {
    console.error('退课处理错误:', error);
    return res.status(500).json({
      error: '退课失败',
      details: error.message,
    });
  }
}

module.exports = new EnrollmentController();


