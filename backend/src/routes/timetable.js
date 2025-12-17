const express = require('express');
const router = express.Router();
const timetableController = require('../controllers/timetableController');

// 学生课表
router.get(
  '/student-timetable/:studentId',
  timetableController.getStudentTimetable.bind(timetableController)
);

// 教师课表
router.get(
  '/teacher-timetable/:teacherId',
  timetableController.getTeacherTimetable.bind(timetableController)
);

// 修改课程的上课时间/节次
router.put(
  '/course-schedule/:lessonId',
  timetableController.updateCourseSchedule.bind(timetableController)
);

module.exports = router;


