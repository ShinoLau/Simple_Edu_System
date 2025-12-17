import React, { useState, useEffect } from 'react';
import { assessStudent } from '../services/api';

const StudentAssessment = ({ studentId: propStudentId }) => {
  const [studentId] = useState(propStudentId || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (studentId) {
      handleAssess();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const handleAssess = async () => {
    if (!studentId) {
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const result = await assessStudent(studentId);

      setMessage({
        type: 'success',
        text: result.assessment || '评估完成'
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.error || error.response?.data?.details || '评估失败，请重试'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>学生学年考核</h2>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>评估中...</div>
      ) : (
        <>
          {message && (
            <div className={`message ${message.type}`}>
              {message.text}
            </div>
          )}

          {!message && (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              点击"评估"按钮开始评估
            </div>
          )}

          <div style={{ marginTop: '2rem', textAlign: 'center' }}>
            <button className="btn" onClick={handleAssess} disabled={loading || !studentId}>
              {loading && <span className="loading"></span>}
              重新评估
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default StudentAssessment;


