import React, { useState } from 'react';
import './App.css';
import Login from './components/Login';
import EnrollmentTransaction from './components/EnrollmentTransaction';
import StudentGraduation from './components/StudentGraduation';
import StudentAssessment from './components/StudentAssessment';
import GradeReport from './components/GradeReport';
import StudentDashboard from './components/StudentDashboard';
import ScoreManager from './components/ScoreManager';
import StudentTimetable from './components/StudentTimetable';
import TeacherTimetable from './components/TeacherTimetable';
import NewStudent from './components/NewStudent';

function App() {
  const [user, setUser] = useState(null);
  const [activeModule, setActiveModule] = useState('dashboard');

  const handleLogin = (student) => {
    setUser(student);
  };

  const handleLogout = () => {
    setUser(null);
    setActiveModule('dashboard');
  };

  // 如果未登录，显示登录页面
  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="App">
      <div className="app-layout">
        {/* 左侧导航栏 */}
        <aside className="sidebar">
          <div className="sidebar-header">
            <h2>教务管理系统</h2>
            <div className="user-info">
              <p><strong>{user.name}</strong></p>
              <p className="user-id">
                {user.role === 'student' ? '学号' : 'ID'}: {user.id}
              </p>
              {user.role === 'student' && (
                <p className="user-class">班级: {user.class}</p>
              )}
            </div>
          </div>
          <nav className="sidebar-nav">
            <button
              className={activeModule === 'dashboard' ? 'active' : ''}
              onClick={() => setActiveModule('dashboard')}
            >
              成绩 Dashboard
            </button>
            <button
              className={activeModule === 'grade' ? 'active' : ''}
              onClick={() => setActiveModule('grade')}
            >
              成绩查询分析
            </button>
            {(user.role === 'teacher' || user.role === 'admin') && (
              <>
                <button
                  className={activeModule === 'scores' ? 'active' : ''}
                  onClick={() => setActiveModule('scores')}
                >
                  成绩管理
                </button>
                {user.role === 'teacher' && (
                  <button
                    className={
                      activeModule === 'teacher-timetable' ? 'active' : ''
                    }
                    onClick={() => setActiveModule('teacher-timetable')}
                  >
                    我的课表
                  </button>
                )}
              </>
            )}
            {user.role === 'student' && (
              <>
                <button
                  className={activeModule === 'enrollment' ? 'active' : ''}
                  onClick={() => setActiveModule('enrollment')}
                >
                  选课事务管理
                </button>
                <button
                  className={activeModule === 'assessment' ? 'active' : ''}
                  onClick={() => setActiveModule('assessment')}
                >
                  学生学年考核
                </button>
                <button
                  className={
                    activeModule === 'student-timetable' ? 'active' : ''
                  }
                  onClick={() => setActiveModule('student-timetable')}
                >
                  我的课表
                </button>
              </>
            )}
            {user.role === 'admin' && (
              <>
                <button
                  className={activeModule === 'graduation' ? 'active' : ''}
                  onClick={() => setActiveModule('graduation')}
                >
                  学生毕业模块
                </button>
                <button
                  className={activeModule === 'new-student' ? 'active' : ''}
                  onClick={() => setActiveModule('new-student')}
                >
                  新生入学
                </button>
              </>
            )}
          </nav>
          <div className="sidebar-footer">
            <button className="logout-btn" onClick={handleLogout}>
              退出登录
            </button>
          </div>
        </aside>

        {/* 主内容区 */}
        <main className="main-content">
          {activeModule === 'dashboard' && user.role === 'student' && (
            <StudentDashboard studentId={user.id} role={user.role} />
          )}
          {activeModule === 'grade' && (
            <GradeReport
              studentId={user.role === 'student' ? user.id : null}
              role={user.role}
            />
          )}
          {activeModule === 'scores' && (user.role === 'teacher' || user.role === 'admin') && (
            <ScoreManager role={user.role} user={user} />
          )}
          {activeModule === 'enrollment' && user.role === 'student' && (
            <EnrollmentTransaction studentId={user.id} />
          )}
          {activeModule === 'assessment' && user.role === 'student' && (
            <StudentAssessment studentId={user.id} />
          )}
          {activeModule === 'graduation' && user.role === 'admin' && (
            <StudentGraduation studentId={user.id} allowDelete />
          )}
          {activeModule === 'new-student' && user.role === 'admin' && (
            <NewStudent admin={user} />
          )}
          {activeModule === 'student-timetable' && user.role === 'student' && (
            <StudentTimetable studentId={user.id} />
          )}
          {activeModule === 'teacher-timetable' && user.role === 'teacher' && (
            <TeacherTimetable teacherId={user.id} role={user.role} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
