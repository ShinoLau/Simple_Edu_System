const express = require('express');
const router = express.Router();
const enrollmentController = require('../controllers/enrollmentController');

// 获取所有可选课程
router.get(
  '/available-courses/:studentId',
  enrollmentController.getAvailableCourses.bind(enrollmentController)
);

// 选课事务管理
router.post(
  '/enrollment-transaction',
  enrollmentController.handleEnrollmentTransaction.bind(enrollmentController)
);

module.exports = router;


