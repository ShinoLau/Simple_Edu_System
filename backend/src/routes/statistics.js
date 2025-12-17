const express = require('express');
const router = express.Router();
const statisticsController = require('../controllers/statisticsController');

// 学生成绩统计（Student Dashboard）
router.get(
  '/student-statistics',
  statisticsController.getStudentStatistics.bind(statisticsController)
);

module.exports = router;
