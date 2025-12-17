const { dbPromise } = require('./db');

/**
 * 基于jiaowu.sql初始化数据
 */
async function initDataFromSQL() {
  try {
    console.log('开始初始化数据（基于jiaowu.sql）...');

    // 插入教师数据
    const teachers = [
      { name: '教师甲', password: '123' },
      { name: '教师乙', password: '456' },
      { name: '教师丙', password: '789' },
      { name: '教师丁', password: '111' },
      { name: '教师戊', password: '222' },
    ];

    const teacherIdMap = {};
    for (const teacher of teachers) {
      const existing = await dbPromise.get(
        'SELECT id FROM teachers WHERE name = ?',
        [teacher.name]
      );
      if (!existing) {
        const result = await dbPromise.run(
          'INSERT INTO teachers (name, password) VALUES (?, ?)',
          [teacher.name, teacher.password]
        );
        teacherIdMap[teacher.name] = result.lastID;
      } else {
        teacherIdMap[teacher.name] = existing.id;
      }
    }

    // 插入课程数据（基于jiaowu.sql）
    const lessons = [
      { name: '世界文学导论', credit: 3, is_compulsory: 1, semester: 1, classroom: 'A101', classification: '艺术与人文', teacher_name: '教师甲' },
      { name: '微积分 I', credit: 4, is_compulsory: 1, semester: 1, classroom: 'B201', classification: '科学与技术', teacher_name: '教师乙' },
      { name: '经济学原理', credit: 3, is_compulsory: 1, semester: 1, classroom: 'C301', classification: '商业与经济', teacher_name: '教师丙' },
      { name: '人体解剖学', credit: 4, is_compulsory: 0, semester: 2, classroom: 'D401', classification: '健康与医学', teacher_name: '教师丁' },
      { name: '心理学导论', credit: 3, is_compulsory: 1, semester: 1, classroom: 'E501', classification: '社会科学', teacher_name: '教师戊' },
      { name: '现代艺术史', credit: 3, is_compulsory: 0, semester: 2, classroom: 'A102', classification: '艺术与人文', teacher_name: '教师甲' },
      { name: '计算机编程', credit: 4, is_compulsory: 1, semester: 2, classroom: 'B202', classification: '科学与技术', teacher_name: '教师乙' },
      { name: '市场营销管理', credit: 3, is_compulsory: 0, semester: 3, classroom: 'C302', classification: '商业与经济', teacher_name: '教师丙' },
      { name: '公共卫生', credit: 3, is_compulsory: 0, semester: 3, classroom: 'D402', classification: '健康与医学', teacher_name: '教师丁' },
      { name: '社会学', credit: 3, is_compulsory: 1, semester: 2, classroom: 'E502', classification: '社会科学', teacher_name: '教师戊' },
      { name: '创意写作', credit: 3, is_compulsory: 0, semester: 3, classroom: 'A103', classification: '艺术与人文', teacher_name: '教师甲' },
      { name: '数据结构', credit: 4, is_compulsory: 0, semester: 3, classroom: 'B203', classification: '科学与技术', teacher_name: '教师乙' },
      { name: '财务会计', credit: 3, is_compulsory: 1, semester: 2, classroom: 'C303', classification: '商业与经济', teacher_name: '教师丙' },
      { name: '临床心理学', credit: 4, is_compulsory: 0, semester: 4, classroom: 'D403', classification: '健康与医学', teacher_name: '教师丁' },
      { name: '研究方法', credit: 3, is_compulsory: 1, semester: 2, classroom: 'E503', classification: '社会科学', teacher_name: '教师戊' }
    ];

    // 为课程生成默认课表（周一到周五循环，节次 1/3/5/7 循环，默认连上两节）
    const slotTemplates = [];
    const startSlots = [1, 3, 5, 7];
    for (let w = 1; w <= 5; w += 1) {
      for (const s of startSlots) {
        slotTemplates.push({ weekday: w, section_start: s });
      }
    }
    lessons.forEach((lesson, idx) => {
      const tpl = slotTemplates[idx % slotTemplates.length];
      lesson.weekday = tpl.weekday;
      lesson.section_start = tpl.section_start;
      lesson.section_span = 2;
    });

    const lessonIdMap = {};
    for (const lesson of lessons) {
      const existing = await dbPromise.get(
        'SELECT id FROM lessons WHERE name = ?',
        [lesson.name]
      );
      const teacherId = teacherIdMap[lesson.teacher_name] || null;
      if (!existing) {
        const result = await dbPromise.run(
          `INSERT INTO lessons (name, credit, is_compulsory, semester, classroom, classification, teacher_id, capacity, weekday, section_start, section_span)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [lesson.name, lesson.credit, lesson.is_compulsory, lesson.semester, 
           lesson.classroom, lesson.classification, teacherId, 30,
           lesson.weekday, lesson.section_start, lesson.section_span]
        );
        lessonIdMap[lesson.name] = result.lastID;
      } else {
        lessonIdMap[lesson.name] = existing.id;
      }
    }

    // 插入学生数据
    const students = [
      { name: '学生甲', password: '123', class: '1', assessment: '合格' },
      { name: '学生乙', password: '456', class: '2', assessment: '合格' },
      { name: '学生丙', password: '789', class: '3', assessment: '优秀' },
      { name: '学生丁', password: '101', class: '1', assessment: '合格' },
      { name: '学生戊', password: '102', class: '2', assessment: '合格' },
      { name: '学生己', password: '103', class: '3', assessment: '合格' },
      { name: '学生庚', password: '104', class: '1', assessment: '合格' },
      { name: '学生辛', password: '105', class: '2', assessment: '合格' },
      { name: '学生壬', password: '106', class: '3', assessment: '合格' },
      { name: '学生癸', password: '107', class: '1', assessment: '合格' },
    ];

    const studentIdMap = {};
    for (const student of students) {
      const existing = await dbPromise.get(
        'SELECT id FROM students WHERE name = ?',
        [student.name]
      );
      if (!existing) {
        const result = await dbPromise.run(
          'INSERT INTO students (name, password, class, assessment) VALUES (?, ?, ?, ?)',
          [student.name, student.password, student.class, student.assessment]
        );
        studentIdMap[student.name] = result.lastID;
      } else {
        studentIdMap[student.name] = existing.id;
      }
    }

    // 插入选课记录（学生甲）
    const enrollments1 = [
      { lesson: '世界文学导论', hw: 85, mid: 78, final: 92 },
      { lesson: '微积分 I', hw: 45, mid: 52, final: 48 },
      { lesson: '经济学原理', hw: 90, mid: 85, final: 95 },
      { lesson: '人体解剖学', hw: 88, mid: 92, final: 90 },
      { lesson: '心理学导论', hw: 95, mid: 88, final: 93 },
      { lesson: '现代艺术史', hw: 87, mid: 84, final: 89 },
      { lesson: '计算机编程', hw: 42, mid: 48, final: 45 },
      { lesson: '市场营销管理', hw: 89, mid: 91, final: 88 },
      { lesson: '公共卫生', hw: 91, mid: 87, final: 92 },
      { lesson: '社会学', hw: 86, mid: 89, final: 90 },
      { lesson: '创意写作', hw: 93, mid: 90, final: 94 },
      { lesson: '数据结构', hw: 39, mid: 43, final: 45 },
      { lesson: '财务会计', hw: 88, mid: 85, final: 87 },
      { lesson: '临床心理学', hw: 92, mid: 88, final: 91 },
      { lesson: '研究方法', hw: 87, mid: 84, final: 86 }
    ];

    const student1Id = studentIdMap['学生甲'];
    for (const enroll of enrollments1) {
      const lessonId = lessonIdMap[enroll.lesson];
      if (student1Id && lessonId) {
        const total = enroll.hw * 0.2 + enroll.mid * 0.3 + enroll.final * 0.5;
        const existing = await dbPromise.get(
          'SELECT * FROM enrollments WHERE student_id = ? AND lesson_id = ?',
          [student1Id, lessonId]
        );
        if (!existing) {
          await dbPromise.run(
            `INSERT INTO enrollments (student_id, lesson_id, homework_score, midterm_score, final_score, total_score)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [student1Id, lessonId, enroll.hw, enroll.mid, enroll.final, total]
          );
          await dbPromise.run(
            'UPDATE lessons SET current_enrollment = current_enrollment + 1 WHERE id = ?',
            [lessonId]
          );
        }
      }
    }

    // 插入选课记录（学生乙）
    const enrollments2 = [
      { lesson: '世界文学导论', hw: 78, mid: 82, final: 85 },
      { lesson: '微积分 I', hw: 92, mid: 88, final: 95 },
      { lesson: '经济学原理', hw: 85, mid: 79, final: 88 },
      { lesson: '人体解剖学', hw: 89, mid: 86, final: 92 },
      { lesson: '心理学导论', hw: 83, mid: 87, final: 85 },
      { lesson: '现代艺术史', hw: 91, mid: 88, final: 93 },
      { lesson: '计算机编程', hw: 88, mid: 92, final: 90 },
      { lesson: '市场营销管理', hw: 86, mid: 83, final: 87 },
      { lesson: '公共卫生', hw: 84, mid: 88, final: 86 },
      { lesson: '社会学', hw: 90, mid: 85, final: 89 },
      { lesson: '创意写作', hw: 87, mid: 89, final: 88 },
      { lesson: '数据结构', hw: 93, mid: 90, final: 94 },
      { lesson: '财务会计', hw: 82, mid: 85, final: 83 },
      { lesson: '临床心理学', hw: 88, mid: 86, final: 90 },
      { lesson: '研究方法', hw: 85, mid: 88, final: 87 }
    ];

    const student2Id = studentIdMap['学生乙'];
    for (const enroll of enrollments2) {
      const lessonId = lessonIdMap[enroll.lesson];
      if (student2Id && lessonId) {
        const total = enroll.hw * 0.2 + enroll.mid * 0.3 + enroll.final * 0.5;
        const existing = await dbPromise.get(
          'SELECT * FROM enrollments WHERE student_id = ? AND lesson_id = ?',
          [student2Id, lessonId]
        );
        if (!existing) {
          await dbPromise.run(
            `INSERT INTO enrollments (student_id, lesson_id, homework_score, midterm_score, final_score, total_score)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [student2Id, lessonId, enroll.hw, enroll.mid, enroll.final, total]
          );
          await dbPromise.run(
            'UPDATE lessons SET current_enrollment = current_enrollment + 1 WHERE id = ?',
            [lessonId]
          );
        }
      }
    }

    // 为其余学生随机选修若干课程（3~6 门），成绩随机但保证在 0-100
    const otherStudents = Object.entries(studentIdMap).filter(
      ([name]) => name !== '学生甲' && name !== '学生乙'
    );
    const lessonNames = Object.keys(lessonIdMap);
    for (const [, sid] of otherStudents) {
      const courseCount = 3 + Math.floor(Math.random() * 4); // 3~6
      const chosen = new Set();
      while (chosen.size < courseCount && chosen.size < lessonNames.length) {
        const name = lessonNames[Math.floor(Math.random() * lessonNames.length)];
        chosen.add(name);
      }
      for (const lessonName of chosen) {
        const lessonId = lessonIdMap[lessonName];
        const existing = await dbPromise.get(
          'SELECT * FROM enrollments WHERE student_id = ? AND lesson_id = ?',
          [sid, lessonId]
        );
        if (!existing) {
          const hw = Math.floor(Math.random() * 41) + 60; // 60-100
          const mid = Math.floor(Math.random() * 41) + 60;
          const fin = Math.floor(Math.random() * 41) + 60;
          const total = hw * 0.2 + mid * 0.3 + fin * 0.5;
          await dbPromise.run(
            `INSERT INTO enrollments (student_id, lesson_id, homework_score, midterm_score, final_score, total_score)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [sid, lessonId, hw, mid, fin, total]
          );
          await dbPromise.run(
            'UPDATE lessons SET current_enrollment = current_enrollment + 1 WHERE id = ?',
            [lessonId]
          );
        }
      }
    }

    console.log('✅ 数据初始化完成！');
    console.log(`- 教师: ${teachers.length} 条`);
    console.log(`- 课程: ${lessons.length} 条`);
    console.log(`- 学生: ${students.length} 条`);
    console.log(`- 选课记录: 至少 ${enrollments1.length + enrollments2.length} 条（含随机生成）`);

  } catch (error) {
    console.error('❌ 初始化数据失败:', error);
    throw error;
  }
}

// 如果直接运行此文件，执行初始化
if (require.main === module) {
  initDataFromSQL()
    .then(() => {
      console.log('数据初始化成功！');
      process.exit(0);
    })
    .catch((error) => {
      console.error('数据初始化失败:', error);
      process.exit(1);
    });
}

module.exports = { initDataFromSQL };


