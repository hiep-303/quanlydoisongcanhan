import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  MessageSquare,
  Send,
  CheckCircle2,
  ShieldCheck,
  Bell,
  Clock,
  RefreshCw,
  MailCheck
} from 'lucide-react';

export default function HelpPage() {
  const { user } = useAuth();
  const [feedbackName, setFeedbackName] = useState(user?.name || '');
  const [feedbackEmail, setFeedbackEmail] = useState(user?.email || '');
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [myFeedbacks, setMyFeedbacks] = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(true);
  const [showRepliesPanel, setShowRepliesPanel] = useState(false);

  useEffect(() => {
    if (user?.name && !feedbackName) setFeedbackName(user.name);
    if (user?.email && !feedbackEmail) setFeedbackEmail(user.email);
  }, [user]);

  const fetchMyFeedbacks = useCallback(async () => {
    try {
      setLoadingReplies(true);
      const res = await api.get('/feedback/my');
      if (res.success) {
        const list = res.data || [];
        setMyFeedbacks(list);
        if (list.some((item) => item.admin_reply)) {
          setShowRepliesPanel(true);
        }
      }
    } catch (err) {
      console.error('Lỗi tải lịch sử phản hồi:', err);
    } finally {
      setLoadingReplies(false);
    }
  }, []);

  useEffect(() => {
    fetchMyFeedbacks();
  }, [fetchMyFeedbacks]);

  useEffect(() => {
    const onOpenReplies = () => {
      setShowRepliesPanel(true);
      fetchMyFeedbacks();
    };
    window.addEventListener('lifehub:open-feedback-replies', onOpenReplies);
    return () => window.removeEventListener('lifehub:open-feedback-replies', onOpenReplies);
  }, [fetchMyFeedbacks]);

  const repliedCount = myFeedbacks.filter((fb) => Boolean(fb.admin_reply)).length;

  const formatDateTime = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val).slice(0, 16);
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(d);
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await api.post('/feedback', {
        name: feedbackName,
        email: feedbackEmail,
        subject: feedbackSubject,
        message: feedbackMessage
      });
      if (res.success) {
        setFeedbackSuccess('Cảm ơn bạn! Phản hồi & đánh giá của bạn đã được gửi thành công đến Quản trị viên LifeHub.');
        setFeedbackSubject('');
        setFeedbackMessage('');
        fetchMyFeedbacks();
      }
    } catch (err) {
      alert(err.message || 'Lỗi gửi phản hồi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px', margin: '0 auto', width: '100%', paddingBottom: '48px' }}>
      {/* Header Title + Notification Button for Admin Replies */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Đánh Giá &amp; Phản Hồi</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>
            Đóng góp ý kiến, đề xuất tính năng mới hoặc báo cáo sự cố trực tiếp đến Quản trị viên
          </p>
        </div>

        <button
          type="button"
          className={showRepliesPanel ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => {
            const next = !showRepliesPanel;
            setShowRepliesPanel(next);
            if (next) fetchMyFeedbacks();
          }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', position: 'relative' }}
        >
          <Bell size={16} />
          <span>Thông báo từ Admin</span>
          {repliedCount > 0 && (
            <span style={{
              backgroundColor: showRepliesPanel ? '#ffffff' : 'var(--danger)',
              color: showRepliesPanel ? 'var(--primary)' : '#ffffff',
              borderRadius: '999px',
              padding: '1px 7px',
              fontSize: '0.75rem',
              fontWeight: 800
            }}>
              {repliedCount}
            </span>
          )}
        </button>
      </div>

      {/* Admin Replies & Feedback History Panel */}
      {showRepliesPanel && (
        <div className="card" style={{ padding: '20px', border: '1px solid rgba(16, 185, 129, 0.35)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '10px' }}>
            <h3 style={{ fontSize: '1.08rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <MailCheck size={20} color="var(--primary)" />
              <span>Phản hồi từ Quản trị viên ({repliedCount}/{myFeedbacks.length})</span>
            </h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={fetchMyFeedbacks}
              disabled={loadingReplies}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={14} className={loadingReplies ? 'animate-spin' : ''} />
              <span>Làm mới</span>
            </button>
          </div>

          {loadingReplies ? (
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>Đang tải phản hồi từ Quản trị viên...</p>
          ) : myFeedbacks.length === 0 ? (
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: 0 }}>
              Bạn chưa gửi phản hồi nào. Sau khi bạn gửi và Quản trị viên trả lời, nội dung phản hồi sẽ hiển thị ngay tại đây.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {myFeedbacks.map((fb) => (
                <div
                  key={fb.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: fb.admin_reply ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    <strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>{fb.subject}</strong>
                    <span style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      padding: '2px 10px',
                      borderRadius: '999px',
                      backgroundColor: fb.admin_reply ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.18)',
                      color: fb.admin_reply ? '#047857' : 'var(--text-secondary)'
                    }}>
                      {fb.admin_reply ? 'Admin đã phản hồi' : 'Đang chờ phản hồi'}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 8px 0', whiteSpace: 'pre-wrap' }}>
                    {fb.message}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    <Clock size={12} />
                    <span>Đã gửi lúc {formatDateTime(fb.created_at)}</span>
                  </div>

                  {fb.admin_reply && (
                    <div style={{
                      marginTop: '10px',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#ecfdf5',
                      border: '1px solid #a7f3d0'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 700, color: '#047857', marginBottom: '4px' }}>
                        <span>✓ Trả lời từ Quản trị viên ({fb.replied_by || 'Admin LifeHub'})</span>
                        <span>{formatDateTime(fb.replied_at)}</span>
                      </div>
                      <div style={{ fontSize: '0.9rem', color: '#064e3b', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
                        {fb.admin_reply}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Feedback & Contact Form */}
      <div className="card" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <MessageSquare size={22} color="var(--primary)" />
          <span>Gửi Đánh Giá &amp; Ý Kiến Đóng Góp</span>
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '20px' }}>
          Mọi phản hồi của bạn đều là thông tin quý giá giúp đội ngũ quản trị nâng cấp trải nghiệm LifeHub tốt hơn.
        </p>

        {feedbackSuccess ? (
          <div style={{
            backgroundColor: 'rgba(78, 222, 163, 0.15)',
            border: '1px solid rgba(78, 222, 163, 0.4)',
            color: 'var(--primary)',
            padding: '20px',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.95rem', fontWeight: 700 }}>
              <CheckCircle2 size={22} />
              <span>Gửi phản hồi thành công!</span>
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {feedbackSuccess}
            </p>
            <button
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'flex-start', marginTop: '8px' }}
              onClick={() => setFeedbackSuccess('')}
              type="button"
            >
              Gửi thêm phản hồi khác
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitFeedback}>
            <div className="grid-2" style={{ gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Tên của bạn</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Nguyễn Văn A"
                  value={feedbackName}
                  onChange={(e) => setFeedbackName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email phản hồi *</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="name@example.com"
                  value={feedbackEmail}
                  onChange={(e) => setFeedbackEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Chủ đề *</label>
              <input
                type="text"
                className="form-input"
                placeholder="Ví dụ: Đóng góp ý kiến về giao diện, tính năng mới..."
                value={feedbackSubject}
                onChange={(e) => setFeedbackSubject(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Nội dung phản hồi &amp; đánh giá *</label>
              <textarea
                className="form-textarea"
                rows={5}
                placeholder="Mô tả chi tiết ý kiến đóng góp, đánh giá hoặc vấn đề bạn gặp phải để ban quản trị hỗ trợ..."
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} id="submit-feedback-btn">
              <Send size={16} />
              <span>{loading ? 'Đang gửi...' : 'Gửi phản hồi cho Quản trị viên'}</span>
            </button>
          </form>
        )}
      </div>

      {/* Cam kết phản hồi */}
      <div className="card" style={{ backgroundColor: 'var(--bg-tertiary)', padding: '16px 20px' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
          <ShieldCheck size={18} />
          <span>Cam kết bảo mật &amp; hỗ trợ</span>
        </h4>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
          Ý kiến phản hồi của bạn được gửi trực tiếp và bảo mật vào hộp thư quản trị viên LifeHub. Chúng tôi cam kết bảo vệ thông tin cá nhân và sẽ giải đáp qua email bạn cung cấp khi cần thiết.
        </p>
      </div>
    </div>
  );
}
