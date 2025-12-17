const express = require('express');
const router = express.Router();
const assessmentController = require('../controllers/assessmentController');

// 学生学年考核模块
router.post(
  '/assess-a-student',
  assessmentController.assessStudent.bind(assessmentController)
);

module.exports = router;
