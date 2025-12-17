# 教务管理系统

基于 Node.js 和 React 的现代化教务管理系统，实现了完整的增删改查功能模块。

## 项目结构

```
Edu_System/
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── app.js          # Express应用入口
│   │   ├── database/       # 数据库配置
│   │   │   └── db.js       # SQLite数据库连接和初始化
│   │   ├── routes/         # 路由定义
│   │   │   ├── enrollment.js
│   │   │   ├── student.js
│   │   │   ├── assessment.js
│   │   │   └── grade.js
│   │   └── controllers/    # 业务逻辑控制器
│   │       ├── enrollmentController.js
│   │       ├── studentController.js
│   │       ├── assessmentController.js
│   │       └── gradeController.js
│   ├── package.json
│   └── .env                # 环境配置
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── components/    # React组件
│   │   │   ├── EnrollmentTransaction.js
│   │   │   ├── StudentGraduation.js
│   │   │   ├── StudentAssessment.js
│   │   │   └── GradeReport.js
│   │   ├── services/       # API服务
│   │   │   └── api.js
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
└── README.md
```

## 功能模块

### 1. 增模块：选课事务管理
- **功能**：统一处理学生的选课和退课请求
- **选课**：校验课程容量及时间冲突（循环遍历已选课程）
- **退课**：校验是否已选修（存在性判断）
- **API端点**：`POST /api/enrollment-transaction`

### 2. 删模块：学生毕业模块
- **功能**：处理学生毕业流程
- **流程**：
  1. 判断所有必修课程是否合格
  2. 如有不合格则终止
  3. 否则循环输出所有课程成绩
  4. 生成毕业报告
  5. 删除数据库记录（enrollment->student）
- **API端点**：`DELETE /api/delete-student`

### 3. 改模块：学生学年考核模块
- **功能**：计算评定学生的考核等级
- **逻辑**：
  1. 循环检查所有必修课是否通过
  2. 不通过则评定不及格
  3. 否则判断学生成绩是否大于85
  4. 大于85为优秀，否则为及格
- **API端点**：`POST /api/assess-a-student`

### 4. 查模块：成绩查询分析模块
- **功能**：合并成绩查询与绩点计算
- **功能**：
  - 遍历学生成绩数据集合
  - 生成成绩单的同时实时累加计算GPA
  - 输出包含统计信息的完整报表
- **API端点**：`GET /api/grade-report/:studentId`

## 技术栈

### 后端
- **Node.js** - JavaScript运行时
- **Express** - Web框架
- **SQLite3** - 轻量级数据库
- **CORS** - 跨域支持

### 前端
- **React** - UI框架
- **Axios** - HTTP客户端
- **CSS3** - 现代化样式

## 安装和运行

### 后端设置

```bash
cd backend
npm install
npm start
```

后端服务将在 `http://localhost:3001` 启动

### 前端设置

```bash
cd frontend
npm install
npm start
```

前端应用将在 `http://localhost:3000` 启动

## 数据库设计

### Students 表
- `id` - 主键，自增
- `name` - 学生姓名
- `password` - 登录密码
- `class` - 班级
- `assessment` - 综合评价

### Lessons 表
- `id` - 主键，自增
- `name` - 课程名称
- `code` - 课程代码（唯一）
- `teacher` - 教师
- `capacity` - 课程容量
- `current_enrollment` - 当前选课人数
- `type` - 课程类型（Compulsory/Elective）
- `schedule_time` - 上课时间
- `schedule_day` - 上课日期
- `credit` - 学分

### Enrollments 表
- `id` - 主键，自增
- `student_id` - 学生ID（外键）
- `lesson_id` - 课程ID（外键）
- `homework_score` - 作业成绩
- `midterm_score` - 期中成绩
- `final_score` - 期末成绩
- `total_score` - 总成绩

## API文档

### 选课事务管理
```http
POST /api/enrollment-transaction
Content-Type: application/json

{
  "request_type": "enroll" | "drop",
  "student_id": 123,
  "lesson_id": 456
}
```

### 学生毕业模块
```http
DELETE /api/delete-student
Content-Type: application/json

{
  "student_id": 123
}
```

### 学生学年考核
```http
POST /api/assess-a-student
Content-Type: application/json

{
  "student_id": "123456789"
}
```

### 成绩查询分析
```http
GET /api/grade-report/:studentId
```

## 编码规范

本项目遵循以下编码规范：

1. **程序内部文档**：
   - 使用含义鲜明的标识符
   - 添加适当的注释说明模块功能、算法和接口
   - 保持代码层次结构清晰

2. **数据说明**：
   - 数据说明标准化
   - 使用清晰的数据结构

3. **语句构造**：
   - 每个语句独立一行
   - 避免复杂的条件测试
   - 使用括号使表达式清晰

4. **输入输出**：
   - 对所有输入数据进行检验
   - 保持输入格式简单
   - 给所有输出数据加标志

5. **效率**：
   - 简化算术和逻辑表达式
   - 优化嵌套循环
   - 使用执行时间短的运算

## 开发说明

- 数据库文件将自动创建在 `backend/database/edu_system.db`
- 所有表结构在应用启动时自动初始化
- 前端通过代理访问后端API（开发环境）
- 生产环境需要配置 `REACT_APP_API_URL` 环境变量

## 许可证

ISC



