const express = require('express');
const router = express.Router();
const gradeController = require('../controllers/gradeController');

// 成绩查询分析模块（学生/教师/管理员共用）
router.get('/grade-report/:studentId', gradeController.getGradeReport.bind(gradeController));

// 管理/教师：获取任课课程列表
router.get('/teacher-courses', gradeController.getTeacherCourses.bind(gradeController));

// 管理/教师：按课程查看学生成绩
router.get('/course-grades/:courseId', gradeController.getCourseGrades.bind(gradeController));

// 管理/教师：按课程更新某学生成绩
router.put(
  '/course-grades/:courseId/:studentId',
  gradeController.updateCourseGrade.bind(gradeController)
);

module.exports = router;
