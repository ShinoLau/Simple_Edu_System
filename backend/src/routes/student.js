const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');

// 学生毕业模块（删除）
router.delete('/delete-student', studentController.deleteStudent);

// 管理员：新生入学（创建学生）
router.post('/create-student', studentController.createStudent);

module.exports = router;

