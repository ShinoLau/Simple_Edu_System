const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// 学生登录
router.post('/login', authController.login);

// 获取当前登录用户信息
router.get('/me', authController.getMe);

module.exports = router;


