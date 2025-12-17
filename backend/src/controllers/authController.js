const { dbPromise } = require('../database/db');

/**
 * 认证控制器
 */
class AuthController {
  /**
   * 学生登录
   */
  async login(req, res) {
    try {
      // 支持角色切换：student / teacher / admin
      const { student_id, account, password, role = 'student' } = req.body;

      console.log('登录请求:', { student_id, account, role, password });

      if ((!student_id && !account) || !password) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'account/student_id 和 password 均为必填项'
        });
      }

      // 简单的角色分支
      if (role === 'admin') {
        // 默认管理员账号
        if ((account || student_id) === 'admin' && password === 'admin123') {
          return res.status(200).json({
            message: '登录成功',
            user: {
              id: 0,
              name: '管理员',
              role: 'admin'
            }
          });
        }
        return res.status(401).json({
          error: '登录失败',
          details: '管理员账号或密码错误'
        });
      }

      if (role === 'teacher') {
        // 教师登录：允许用 id（数字）或 name（字符串）
        let teacher;
        const acct = account || student_id;
        const idInt = parseInt(acct, 10);
        if (!isNaN(idInt)) {
          teacher = await dbPromise.get(
            'SELECT id, name, password FROM teachers WHERE id = ?',
            [idInt]
          );
        } else {
          teacher = await dbPromise.get(
            'SELECT id, name, password FROM teachers WHERE name = ?',
            [acct]
          );
        }

        if (!teacher) {
          return res.status(404).json({
            error: '登录失败',
            details: '教师账号不存在'
          });
        }

        if (teacher.password !== password) {
          return res.status(401).json({
            error: '登录失败',
            details: '密码错误'
          });
        }

        const { password: _pw, ...teacherInfo } = teacher;
        return res.status(200).json({
          message: '登录成功',
          user: {
            ...teacherInfo,
            role: 'teacher'
          }
        });
      }

      // 学生登录（默认）
      const acct = account || student_id;
      const studentIdInt = parseInt(acct, 10);

      if (isNaN(studentIdInt)) {
        return res.status(400).json({
          error: '无效的学号',
          details: '学号必须是数字'
        });
      }

      // 查询学生
      const student = await dbPromise.get(
        'SELECT id, name, password, class, assessment FROM students WHERE id = ?',
        [studentIdInt]
      );

      console.log('查询结果:', student ? '找到学生' : '未找到学生');

      if (!student) {
        return res.status(404).json({
          error: '登录失败',
          details: '学号不存在'
        });
      }

      // 验证密码
      if (student.password !== password) {
        console.log('密码验证失败:', { 期望: student.password, 实际: password });
        return res.status(401).json({
          error: '登录失败',
          details: '密码错误'
        });
      }

      // 返回学生信息（不包含密码）
      const { password: _, ...studentInfo } = student;

      return res.status(200).json({
        message: '登录成功',
        user: {
          ...studentInfo,
          role: 'student'
        }
      });
    } catch (error) {
      console.error('登录错误:', error);
      return res.status(500).json({
        error: '登录失败',
        details: error.message
      });
    }
  }

  /**
   * 获取当前用户信息
   */
  async getMe(req, res) {
    try {
      const { student_id } = req.query;

      if (!student_id) {
        return res.status(400).json({
          error: '缺少必需参数',
          details: 'student_id 为必填项'
        });
      }

      const student = await dbPromise.get(
        'SELECT id, name, class, assessment FROM students WHERE id = ?',
        [student_id]
      );

      if (!student) {
        return res.status(404).json({
          error: '学生不存在'
        });
      }

      return res.status(200).json({
        student
      });
    } catch (error) {
      console.error('获取用户信息错误:', error);
      return res.status(500).json({
        error: '获取用户信息失败',
        details: error.message
      });
    }
  }
}

module.exports = new AuthController();

