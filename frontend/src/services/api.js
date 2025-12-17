import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 登录
export const login = async (account, password, role) => {
  const response = await api.post('/login', {
    account,
    student_id: account, // 兼容老字段
    password,
    role,
  });
  return response.data;
};

// 获取可选课程列表
export const getAvailableCourses = async (studentId) => {
  const response = await api.get(`/available-courses/${studentId}`);
  return response.data;
};

// 选课事务管理
export const enrollmentTransaction = async (data) => {
  const response = await api.post('/enrollment-transaction', data);
  return response.data;
};

// 学生毕业模块
export const deleteStudent = async (studentId) => {
  const response = await api.delete('/delete-student', {
    data: { student_id: studentId },
  });
  return response.data;
};

// 学生学年考核
export const assessStudent = async (studentId) => {
  const response = await api.post('/assess-a-student', {
    student_id: studentId,
  });
  return response.data;
};

// 成绩查询分析
export const getGradeReport = async (studentId) => {
  const response = await api.get(`/grade-report/${studentId}`);
  return response.data;
};

// 学生成绩统计（Dashboard）
export const getStudentStatistics = async (studentId) => {
  const response = await api.get(`/student-statistics`, {
    params: { student_id: studentId },
  });
  return response.data;
};

// 学生课表
export const getStudentTimetable = async (studentId) => {
  const response = await api.get(`/student-timetable/${studentId}`);
  return response.data;
};

// 教师课表
export const getTeacherTimetable = async (teacherId) => {
  const response = await api.get(`/teacher-timetable/${teacherId}`);
  return response.data;
};

// 更新课程课表（教师或管理员）
export const updateCourseSchedule = async (lessonId, payload) => {
  const response = await api.put(`/course-schedule/${lessonId}`, payload);
  return response.data;
};

// 管理/教师：获取任课课程列表
export const getTeacherCourses = async (role, teacherId) => {
  const response = await api.get('/teacher-courses', {
    params: { role, teacherId },
  });
  return response.data;
};

// 管理/教师：按课程获取学生成绩
export const getCourseGrades = async (courseId, role, teacherId) => {
  const response = await api.get(`/course-grades/${courseId}`, {
    params: { role, teacherId },
  });
  return response.data;
};

// 管理/教师：按课程更新学生成绩
export const updateCourseGrade = async (courseId, studentId, scores, role, teacherId) => {
  const response = await api.put(`/course-grades/${courseId}/${studentId}`, {
    role,
    teacherId,
    ...scores,
  });
  return response.data;
};

// 管理员：新生入学
export const createStudent = async (payload) => {
  const response = await api.post('/create-student', payload);
  return response.data;
};

export default api;


