const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../database/edu_system.db');
const DB_DIR = path.dirname(DB_PATH);

// 确保数据库目录存在
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let dbReady = false;
let dbReadyResolve;
const dbReadyPromise = new Promise((resolve) => {
  dbReadyResolve = resolve;
});

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('数据库连接成功');
    initializeDatabase().then(() => {
      dbReady = true;
      if (dbReadyResolve) dbReadyResolve();
    });
  }
});

// 初始化数据库表（串行执行确保顺序）
function initializeDatabase() {
  return new Promise((resolve, reject) => {
    // 辅助函数：执行SQL并返回Promise
    const runSQL = (sql, description) => {
      return new Promise((resolveSQL, rejectSQL) => {
        db.run(sql, (err) => {
          if (err) {
            console.error(`${description}失败:`, err);
            rejectSQL(err);
          } else {
            resolveSQL();
          }
        });
      });
    };

    // 辅助函数：获取表的列名列表，用于安全地做 schema 迁移
    const getTableColumns = (tableName) => {
      return new Promise((resolveCols, rejectCols) => {
        db.all(`PRAGMA table_info(${tableName})`, [], (err, rows) => {
          if (err) {
            return rejectCols(err);
          }
          const cols = rows.map((r) => r.name);
          resolveCols(cols);
        });
      });
    };

    // 串行执行：先创建表，再创建索引
    (async () => {
      try {
        // 1. 创建Teachers表
        await runSQL(
          `CREATE TABLE IF NOT EXISTS teachers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            password TEXT NOT NULL
          )`,
          '创建Teachers表'
        );

        // 2. 创建Students表
        await runSQL(
          `CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            password TEXT NOT NULL,
            class TEXT,
            assessment TEXT
          )`,
          '创建Students表'
        );

        // 3. 创建Lessons表
        await runSQL(
          `CREATE TABLE IF NOT EXISTS lessons (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            credit INTEGER NOT NULL,
            is_compulsory INTEGER NOT NULL DEFAULT 0,
            semester INTEGER NOT NULL,
            classroom TEXT NOT NULL,
            classification TEXT NOT NULL,
            teacher_id INTEGER,
            capacity INTEGER DEFAULT 30,
            current_enrollment INTEGER DEFAULT 0,
            -- 课表相关字段：星期几、第几节开始、连续几节课
            weekday INTEGER,           -- 1=周一 ... 7=周日，可为空表示暂未排课
            section_start INTEGER,     -- 起始节次（1-8）
            section_span INTEGER DEFAULT 2, -- 一次上几节，默认两节
            FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
          )`,
          '创建Lessons表'
        );

        // 3.1 为已有数据库做 schema 迁移，补充 weekday / section_start / section_span 字段
        try {
          const cols = await getTableColumns('lessons');
          if (!cols.includes('weekday')) {
            await runSQL(
              'ALTER TABLE lessons ADD COLUMN weekday INTEGER',
              '为Lessons添加weekday列'
            );
          }
          if (!cols.includes('section_start')) {
            await runSQL(
              'ALTER TABLE lessons ADD COLUMN section_start INTEGER',
              '为Lessons添加section_start列'
            );
          }
          if (!cols.includes('section_span')) {
            await runSQL(
              'ALTER TABLE lessons ADD COLUMN section_span INTEGER DEFAULT 2',
              '为Lessons添加section_span列'
            );
          }
        } catch (schemaErr) {
          console.error('Lessons表 schema 迁移失败:', schemaErr);
          // 不直接 reject，避免旧库无法启动；只是课表功能可能不可用
        }

        // 4. 创建Enrollments表
        await runSQL(
          `CREATE TABLE IF NOT EXISTS enrollments (
            student_id INTEGER NOT NULL,
            lesson_id INTEGER NOT NULL,
            homework_score INTEGER DEFAULT 0,
            midterm_score INTEGER DEFAULT 0,
            final_score INTEGER DEFAULT 0,
            total_score REAL DEFAULT 0,
            PRIMARY KEY (student_id, lesson_id),
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
            FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
            CHECK (homework_score BETWEEN 0 AND 100),
            CHECK (midterm_score BETWEEN 0 AND 100),
            CHECK (final_score BETWEEN 0 AND 100)
          )`,
          '创建Enrollments表'
        );

        // 5. 创建索引（表已创建完成）
        await runSQL(
          `CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id)`,
          '创建索引idx_enrollments_student'
        );

        await runSQL(
          `CREATE INDEX IF NOT EXISTS idx_enrollments_lesson ON enrollments(lesson_id)`,
          '创建索引idx_enrollments_lesson'
        );

        await runSQL(
          `CREATE INDEX IF NOT EXISTS idx_lessons_teacher ON lessons(teacher_id)`,
          '创建索引idx_lessons_teacher'
        );

        await runSQL(
          `CREATE INDEX IF NOT EXISTS idx_students_class ON students(class)`,
          '创建索引idx_students_class'
        );

        // 6. 为已有未排课的课程分配一个默认课表（周一到周五循环，节次 1/3/5/7 循环）
        try {
          const lessonsWithoutSchedule = await dbPromise.all(
            `SELECT id FROM lessons WHERE weekday IS NULL OR section_start IS NULL`
          );
          if (lessonsWithoutSchedule && lessonsWithoutSchedule.length > 0) {
            const startSlots = [1, 3, 5, 7];
            let counter = 0;
            for (const row of lessonsWithoutSchedule) {
              const weekday = (counter % 5) + 1; // 周一~周五循环
              const section_start = startSlots[counter % startSlots.length];
              await dbPromise.run(
                `UPDATE lessons
                   SET weekday = ?, section_start = ?, section_span = COALESCE(section_span, 2)
                 WHERE id = ?`,
                [weekday, section_start, row.id]
              );
              counter += 1;
            }
          }
        } catch (assignErr) {
          console.error('为课程分配默认课表失败（忽略继续）：', assignErr);
        }

        console.log('数据库表初始化完成');
        resolve();
      } catch (error) {
        reject(error);
      }
    })();
  });
}

// 数据库操作封装
const dbPromise = {
  get: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  all: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  run: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  }
};

module.exports = { db, dbPromise, dbReadyPromise };

