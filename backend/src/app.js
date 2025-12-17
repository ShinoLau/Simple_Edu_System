const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 路由
const authRoutes = require('./routes/auth');
const enrollmentRoutes = require('./routes/enrollment');
const studentRoutes = require('./routes/student');
const assessmentRoutes = require('./routes/assessment');
const gradeRoutes = require('./routes/grade');
const statisticsRoutes = require('./routes/statistics');
const timetableRoutes = require('./routes/timetable');

app.use('/api', authRoutes);
app.use('/api', enrollmentRoutes);
app.use('/api', studentRoutes);
app.use('/api', assessmentRoutes);
app.use('/api', gradeRoutes);
app.use('/api', statisticsRoutes);
app.use('/api', timetableRoutes);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: '教务系统API运行正常' });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: '服务器内部错误',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
});

module.exports = app;


