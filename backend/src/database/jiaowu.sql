-- 教务信息管理系统 - MySQL 数据库构建脚本

-- 创建数据库
CREATE DATABASE IF NOT EXISTS educational_management_system
DEFAULT CHARACTER SET utf8mb4
DEFAULT COLLATE utf8mb4_unicode_ci;

USE educational_management_system;

-- 教师表
CREATE TABLE IF NOT EXISTS Teachers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 测试数据：教师
INSERT INTO Teachers (name, password) VALUES
('教师甲', '123'),
('教师乙', '456');

-- 课程表
CREATE TABLE IF NOT EXISTS Lessons (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    credit INT NOT NULL,
    is_compulsory TINYINT(1) NOT NULL,
    semester INT NOT NULL,
    classroom VARCHAR(255) NOT NULL,
    classification VARCHAR(255) NOT NULL,
    teacher_id INT,
    FOREIGN KEY (teacher_id) REFERENCES Teachers(id) ON DELETE SET NULL,
    INDEX idx_teacher_id (teacher_id),
    INDEX idx_classification (classification)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 测试数据：课程
INSERT INTO Lessons (name, credit, is_compulsory, semester, classroom, classification, teacher_id) VALUES
('世界文学导论', 3, 1, 1, 'A101', '艺术与人文', 1),
('微积分 I', 4, 1, 1, 'B201', '科学与技术', 2),
('经济学原理', 3, 1, 1, 'C301', '商业与经济', 1),
('人体解剖学', 4, 0, 2, 'D401', '健康与医学', 2),
('心理学导论', 3, 1, 1, 'E501', '社会科学', 1),
('现代艺术史', 3, 0, 2, 'A102', '艺术与人文', 2),
('计算机编程', 4, 1, 2, 'B202', '科学与技术', 1),
('市场营销管理', 3, 0, 3, 'C302', '商业与经济', 2),
('公共卫生', 3, 0, 3, 'D402', '健康与医学', 1),
('社会学', 3, 1, 2, 'E502', '社会科学', 2),
('创意写作', 3, 0, 3, 'A103', '艺术与人文', 1),
('数据结构', 4, 0, 3, 'B203', '科学与技术', 2),
('财务会计', 3, 1, 2, 'C303', '商业与经济', 1),
('临床心理学', 4, 0, 4, 'D403', '健康与医学', 2),
('研究方法', 3, 1, 2, 'E503', '社会科学', 1);

-- 学生表
CREATE TABLE IF NOT EXISTS Students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    class CHAR(1) NOT NULL,
    assessment VARCHAR(255) NOT NULL,
    INDEX idx_class (class),
    INDEX idx_assessment (assessment)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 测试数据：学生
INSERT INTO Students (name, password, class, assessment) VALUES
('学生甲', '123', '1', '合格'),
('学生乙', '456', '2', '合格'),
('学生丙', '789', '3', '优秀');

-- 选课表（学生-课程关联）
CREATE TABLE IF NOT EXISTS Enrollments (
    student_id INT,
    lesson_id INT,
    homework_score INT DEFAULT 0,
    midterm_score INT DEFAULT 0,
    final_score INT DEFAULT 0,
    PRIMARY KEY (student_id, lesson_id),
    FOREIGN KEY (student_id) REFERENCES Students(id) ON DELETE CASCADE,
    FOREIGN KEY (lesson_id) REFERENCES Lessons(id) ON DELETE CASCADE,
    INDEX idx_student_id (student_id),
    INDEX idx_lesson_id (lesson_id),
    CONSTRAINT chk_homework_score CHECK (homework_score BETWEEN 0 AND 100),
    CONSTRAINT chk_midterm_score CHECK (midterm_score BETWEEN 0 AND 100),
    CONSTRAINT chk_final_score CHECK (final_score BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 测试数据：选课记录
-- 学生甲的选课
INSERT INTO Enrollments (student_id, lesson_id, homework_score, midterm_score, final_score) VALUES
(1, 1, 85, 78, 92),   -- 世界文学
(1, 2, 45, 52, 48),   -- 微积分 I (不及格)
(1, 3, 90, 85, 95),   -- 经济学
(1, 4, 88, 92, 90),   -- 解剖学
(1, 5, 95, 88, 93),   -- 心理学
(1, 6, 87, 84, 89),   -- 艺术史
(1, 7, 42, 48, 45),   -- 编程 (不及格)
(1, 8, 89, 91, 88),   -- 市场营销
(1, 9, 91, 87, 92),   -- 公共卫生
(1, 10, 86, 89, 90),  -- 社会学
(1, 11, 93, 90, 94),  -- 创意写作
(1, 12, 39, 43, 45),  -- 数据结构 (不及格)
(1, 13, 88, 85, 87),  -- 财务会计
(1, 14, 92, 88, 91),  -- 临床心理学
(1, 15, 87, 84, 86);  -- 研究方法

-- 学生乙的选课
INSERT INTO Enrollments (student_id, lesson_id, homework_score, midterm_score, final_score) VALUES
(2, 1, 78, 82, 85),   -- 世界文学
(2, 2, 92, 88, 95),   -- 微积分 I
(2, 3, 85, 79, 88),   -- 经济学
(2, 4, 89, 86, 92),   -- 解剖学
(2, 5, 83, 87, 85),   -- 心理学
(2, 6, 91, 88, 93),   -- 艺术史
(2, 7, 88, 92, 90),   -- 编程
(2, 8, 86, 83, 87),   -- 市场营销
(2, 9, 84, 88, 86),   -- 公共卫生
(2, 10, 90, 85, 89),  -- 社会学
(2, 11, 87, 89, 88),  -- 创意写作
(2, 12, 93, 90, 94),  -- 数据结构
(2, 13, 82, 85, 83),  -- 财务会计
(2, 14, 88, 86, 90),  -- 临床心理学
(2, 15, 85, 88, 87);  -- 研究方法

-- 创建存储过程：计算学生GPA
DELIMITER //
CREATE PROCEDURE CalculateStudentGPA(IN student_id_param INT)
BEGIN
    SELECT 
        s.name as student_name,
        SUM(e.homework_score + e.midterm_score + e.final_score) / 3 / COUNT(*) as raw_avg,
        CASE 
            WHEN (SUM(e.homework_score + e.midterm_score + e.final_score) / 3 / COUNT(*)) < 60 THEN 0
            ELSE ((SUM(e.homework_score + e.midterm_score + e.final_score) / 3 / COUNT(*)) - 50) / 10
        END as gpa_5_scale
    FROM Students s
    JOIN Enrollments e ON s.id = e.student_id
    WHERE s.id = student_id_param
    GROUP BY s.id, s.name;
END //
DELIMITER ;

-- 创建视图：学生课程成绩汇总
CREATE OR REPLACE VIEW StudentCourseSummary AS
SELECT 
    s.id as student_id,
    s.name as student_name,
    s.class,
    s.assessment,
    l.id as lesson_id,
    l.name as lesson_name,
    l.credit,
    l.is_compulsory,
    l.classification,
    l.semester,
    t.name as teacher_name,
    e.homework_score,
    e.midterm_score,
    e.final_score,
    ROUND((e.homework_score + e.midterm_score + e.final_score) / 3.0, 2) as final_avg_score,
    CASE 
        WHEN (e.homework_score + e.midterm_score + e.final_score) / 3.0 >= 60 THEN '及格'
        ELSE '不及格'
    END as pass_status
FROM Students s
JOIN Enrollments e ON s.id = e.student_id
JOIN Lessons l ON e.lesson_id = l.id
LEFT JOIN Teachers t ON l.teacher_id = t.id;

-- 创建视图：学生必修课成绩
CREATE OR REPLACE VIEW StudentCompulsoryCourses AS
SELECT 
    s.id as student_id,
    s.name as student_name,
    l.id as lesson_id,
    l.name as lesson_name,
    ROUND((e.homework_score + e.midterm_score + e.final_score) / 3.0, 2) as final_avg_score,
    CASE 
        WHEN (e.homework_score + e.midterm_score + e.final_score) / 3.0 >= 60 THEN '通过'
        ELSE '未通过'
    END as pass_status
FROM Students s
JOIN Enrollments e ON s.id = e.student_id
JOIN Lessons l ON e.lesson_id = l.id
WHERE l.is_compulsory = 1;

-- 创建函数：检查学生是否能毕业
DELIMITER //
CREATE FUNCTION CanStudentGraduate(student_id_param INT) 
RETURNS VARCHAR(50)
DETERMINISTIC
BEGIN
    DECLARE failed_count INT;
    
    SELECT COUNT(*) INTO failed_count
    FROM StudentCompulsoryCourses
    WHERE student_id = student_id_param AND pass_status = '未通过';
    
    IF failed_count > 0 THEN
        RETURN '不能毕业：有未通过的必修课';
    ELSE
        RETURN '可以毕业';
    END IF;
END //
DELIMITER ;

-- 输出建库完成信息
SELECT 'MySQL数据库构建完成！' as message;
SELECT COUNT(*) as teachers_count FROM Teachers;
SELECT COUNT(*) as lessons_count FROM Lessons;
SELECT COUNT(*) as students_count FROM Students;
SELECT COUNT(*) as enrollments_count FROM Enrollments;

-- 测试查询
SELECT '数据库结构信息：' as info;
SHOW TABLES;

-- 查看视图
SELECT '学生课程成绩汇总视图示例：' as info;
SELECT * FROM StudentCourseSummary LIMIT 5;