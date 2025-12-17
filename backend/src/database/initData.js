const { dbPromise } = require('./db');

/**
 * 初始化测试数据
 * 将MySQL格式的SQL数据转换为SQLite并导入
 */
async function initData() {
  try {
    console.log('开始初始化测试数据...');

    // 清空现有数据（可选）
    // await dbPromise.run('DELETE FROM enrollments');
    // await dbPromise.run('DELETE FROM lessons');
    // await dbPromise.run('DELETE FROM students');

    // 插入学生数据
    const students = [
      { name: '学生甲', password: '123', class: '1', assessment: '合格' },
      { name: '学生乙', password: '456', class: '2', assessment: '合格' },
      { name: '学生丙', password: '789', class: '3', assessment: '优秀' }
    ];

    for (const student of students) {
      const existing = await dbPromise.get(
        'SELECT id FROM students WHERE name = ?',
        [student.name]
      );
      if (!existing) {
        await dbPromise.run(
          'INSERT INTO students (name, password, class, assessment) VALUES (?, ?, ?, ?)',
          [student.name, student.password, student.class, student.assessment]
        );
      }
    }

    // 插入课程数据（转换为SQLite格式）
    const lessons = [
      { name: '世界文学导论', code: 'LIT101', teacher: '教师甲', capacity: 30, type: 'Compulsory', schedule_day: '周一', schedule_time: '08:00-10:00', credit: 3 },
      { name: '微积分 I', code: 'MATH101', teacher: '教师乙', capacity: 30, type: 'Compulsory', schedule_day: '周一', schedule_time: '10:00-12:00', credit: 4 },
      { name: '经济学原理', code: 'ECON101', teacher: '教师甲', capacity: 30, type: 'Compulsory', schedule_day: '周二', schedule_time: '08:00-10:00', credit: 3 },
      { name: '人体解剖学', code: 'BIO201', teacher: '教师乙', capacity: 25, type: 'Elective', schedule_day: '周二', schedule_time: '10:00-12:00', credit: 4 },
      { name: '心理学导论', code: 'PSY101', teacher: '教师甲', capacity: 30, type: 'Compulsory', schedule_day: '周三', schedule_time: '08:00-10:00', credit: 3 },
      { name: '现代艺术史', code: 'ART201', teacher: '教师乙', capacity: 25, type: 'Elective', schedule_day: '周三', schedule_time: '10:00-12:00', credit: 3 },
      { name: '计算机编程', code: 'CS201', teacher: '教师甲', capacity: 30, type: 'Compulsory', schedule_day: '周四', schedule_time: '08:00-10:00', credit: 4 },
      { name: '市场营销管理', code: 'MKT301', teacher: '教师乙', capacity: 25, type: 'Elective', schedule_day: '周四', schedule_time: '10:00-12:00', credit: 3 },
      { name: '公共卫生', code: 'PH301', teacher: '教师甲', capacity: 25, type: 'Elective', schedule_day: '周五', schedule_time: '08:00-10:00', credit: 3 },
      { name: '社会学', code: 'SOC201', teacher: '教师乙', capacity: 30, type: 'Compulsory', schedule_day: '周五', schedule_time: '10:00-12:00', credit: 3 },
      { name: '创意写作', code: 'WR301', teacher: '教师甲', capacity: 20, type: 'Elective', schedule_day: '周一', schedule_time: '14:00-16:00', credit: 3 },
      { name: '数据结构', code: 'CS301', teacher: '教师乙', capacity: 30, type: 'Elective', schedule_day: '周二', schedule_time: '14:00-16:00', credit: 4 },
      { name: '财务会计', code: 'ACC201', teacher: '教师甲', capacity: 30, type: 'Compulsory', schedule_day: '周三', schedule_time: '14:00-16:00', credit: 3 },
      { name: '临床心理学', code: 'PSY401', teacher: '教师乙', capacity: 20, type: 'Elective', schedule_day: '周四', schedule_time: '14:00-16:00', credit: 4 },
      { name: '研究方法', code: 'RES201', teacher: '教师甲', capacity: 30, type: 'Compulsory', schedule_day: '周五', schedule_time: '14:00-16:00', credit: 3 }
    ];

    for (const lesson of lessons) {
      const existing = await dbPromise.get(
        'SELECT id FROM lessons WHERE code = ?',
        [lesson.code]
      );
      if (!existing) {
        await dbPromise.run(
          `INSERT INTO lessons (name, code, teacher, capacity, type, schedule_day, schedule_time, credit)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [lesson.name, lesson.code, lesson.teacher, lesson.capacity, lesson.type, 
           lesson.schedule_day, lesson.schedule_time, lesson.credit]
        );
      }
    }

    // 获取学生和课程的ID映射
    const studentMap = {};
    const studentsList = await dbPromise.all('SELECT id, name FROM students');
    studentsList.forEach(s => { studentMap[s.name] = s.id; });

    const lessonMap = {};
    const lessonsList = await dbPromise.all('SELECT id, code FROM lessons');
    lessonsList.forEach(l => { lessonMap[l.code] = l.id; });

    // 插入选课记录和成绩（学生甲）
    const enrollments1 = [
      { code: 'LIT101', hw: 85, mid: 78, final: 92 },
      { code: 'MATH101', hw: 45, mid: 52, final: 48 },  // 不及格
      { code: 'ECON101', hw: 90, mid: 85, final: 95 },
      { code: 'BIO201', hw: 88, mid: 92, final: 90 },
      { code: 'PSY101', hw: 95, mid: 88, final: 93 },
      { code: 'ART201', hw: 87, mid: 84, final: 89 },
      { code: 'CS201', hw: 42, mid: 48, final: 45 },  // 不及格
      { code: 'MKT301', hw: 89, mid: 91, final: 88 },
      { code: 'PH301', hw: 91, mid: 87, final: 92 },
      { code: 'SOC201', hw: 86, mid: 89, final: 90 },
      { code: 'WR301', hw: 93, mid: 90, final: 94 },
      { code: 'CS301', hw: 39, mid: 43, final: 45 },  // 不及格
      { code: 'ACC201', hw: 88, mid: 85, final: 87 },
      { code: 'PSY401', hw: 92, mid: 88, final: 91 },
      { code: 'RES201', hw: 87, mid: 84, final: 86 }
    ];

    const student1Id = studentMap['学生甲'];
    for (const enroll of enrollments1) {
      const lessonId = lessonMap[enroll.code];
      if (student1Id && lessonId) {
        const total = enroll.hw * 0.2 + enroll.mid * 0.3 + enroll.final * 0.5;
        const existing = await dbPromise.get(
          'SELECT id FROM enrollments WHERE student_id = ? AND lesson_id = ?',
          [student1Id, lessonId]
        );
        if (!existing) {
          await dbPromise.run(
            `INSERT INTO enrollments (student_id, lesson_id, homework_score, midterm_score, final_score, total_score)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [student1Id, lessonId, enroll.hw, enroll.mid, enroll.final, total]
          );
          // 更新课程选课人数
          await dbPromise.run(
            'UPDATE lessons SET current_enrollment = current_enrollment + 1 WHERE id = ?',
            [lessonId]
          );
        }
      }
    }

    // 插入选课记录和成绩（学生乙）
    const enrollments2 = [
      { code: 'LIT101', hw: 78, mid: 82, final: 85 },
      { code: 'MATH101', hw: 92, mid: 88, final: 95 },
      { code: 'ECON101', hw: 85, mid: 79, final: 88 },
      { code: 'BIO201', hw: 89, mid: 86, final: 92 },
      { code: 'PSY101', hw: 83, mid: 87, final: 85 },
      { code: 'ART201', hw: 91, mid: 88, final: 93 },
      { code: 'CS201', hw: 88, mid: 92, final: 90 },
      { code: 'MKT301', hw: 86, mid: 83, final: 87 },
      { code: 'PH301', hw: 84, mid: 88, final: 86 },
      { code: 'SOC201', hw: 90, mid: 85, final: 89 },
      { code: 'WR301', hw: 87, mid: 89, final: 88 },
      { code: 'CS301', hw: 93, mid: 90, final: 94 },
      { code: 'ACC201', hw: 82, mid: 85, final: 83 },
      { code: 'PSY401', hw: 88, mid: 86, final: 90 },
      { code: 'RES201', hw: 85, mid: 88, final: 87 }
    ];

    const student2Id = studentMap['学生乙'];
    for (const enroll of enrollments2) {
      const lessonId = lessonMap[enroll.code];
      if (student2Id && lessonId) {
        const total = enroll.hw * 0.2 + enroll.mid * 0.3 + enroll.final * 0.5;
        const existing = await dbPromise.get(
          'SELECT id FROM enrollments WHERE student_id = ? AND lesson_id = ?',
          [student2Id, lessonId]
        );
        if (!existing) {
          await dbPromise.run(
            `INSERT INTO enrollments (student_id, lesson_id, homework_score, midterm_score, final_score, total_score)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [student2Id, lessonId, enroll.hw, enroll.mid, enroll.final, total]
          );
          // 更新课程选课人数
          await dbPromise.run(
            'UPDATE lessons SET current_enrollment = current_enrollment + 1 WHERE id = ?',
            [lessonId]
          );
        }
      }
    }

    console.log('测试数据初始化完成！');
    console.log(`- 学生: ${students.length} 条`);
    console.log(`- 课程: ${lessons.length} 条`);
    console.log(`- 选课记录: ${enrollments1.length + enrollments2.length} 条`);

  } catch (error) {
    console.error('初始化数据失败:', error);
    throw error;
  }
}

// 如果直接运行此文件，执行初始化
if (require.main === module) {
  initData()
    .then(() => {
      console.log('数据初始化成功！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('数据初始化失败:', error);
      process.exit(1);
    });
}

module.exports = { initData };


