import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  MessageSquare,
  Search,
  Mail,
  User,
  Clock,
  CheckCircle,
  Inbox,
  Filter,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export default function AdminFeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyNotice, setReplyNotice] = useState('');

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      const res = await api.get('/feedback');
      if (res.success) {
        setFeedbackList(res.data || []);
        if (res.data?.length > 0 && !selectedFeedback) {
          setSelectedFeedback(res.data[0]);
        }
      }
    } catch (err) {
      console.error('Lỗi tải phản hồi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  useEffect(() => {
    setReplyText(selectedFeedback?.admin_reply || '');
    setReplyNotice('');
  }, [selectedFeedback?.id]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedFeedback || !replyText.trim()) return;
    setSendingReply(true);
    setReplyNotice('');
    try {
      const res = await api.post(`/feedback/${encodeURIComponent(selectedFeedback.id)}/reply`, {
        reply: replyText.trim()
      });
      if (res.success && res.data) {
        setFeedbackList((prev) => prev.map((fb) => (fb.id === res.data.id ? res.data : fb)));
        setSelectedFeedback(res.data);
        setReplyNotice(res.message || 'Đã gửi phản hồi thành công.');
      }
    } catch (err) {
      setReplyNotice(err.message || 'Lỗi gửi phản hồi.');
    } finally {
      setSendingReply(false);
    }
  };

  const filteredList = feedbackList.filter((fb) => {
    const q = search.toLowerCase();
    return (
      (fb.name && fb.name.toLowerCase().includes(q)) ||
      (fb.email && fb.email.toLowerCase().includes(q)) ||
      (fb.subject && fb.subject.toLowerCase().includes(q)) ||
      (fb.message && fb.message.toLowerCase().includes(q))
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="badge badge-warning" style={{ fontWeight: 800 }}>KHU VỰC QUẢN TRỊ VIÊN</span>
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: '4px' }}>Đánh Giá & Phản Hồi Từ Người Dùng</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Tiếp nhận đóng góp ý kiến, đánh giá trải nghiệm và phản hồi hỗ trợ cho admin
          </p>
        </div>

        <button
          className="btn btn-secondary"
          onClick={fetchFeedback}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            className="form-input"
            style={{ border: 'none', background: 'transparent', padding: '6px 0', fontSize: '0.95rem' }}
            placeholder="Tìm kiếm theo tên người gửi, email, tiêu đề hoặc nội dung..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      {/* Content Layout */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          Đang tải dữ liệu phản hồi...
        </div>
      ) : filteredList.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <Inbox size={48} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Chưa có phản hồi nào</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
            {search ? 'Không tìm thấy kết quả phù hợp với từ khóa.' : 'Người dùng gửi ý kiến đóng góp sẽ xuất hiện tại đây.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 380px) 1fr', gap: '20px', alignItems: 'start' }} className="feedback-grid">
          {/* Feedback List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '720px', overflowY: 'auto' }}>
            {filteredList.map((fb) => {
              const isSelected = selectedFeedback?.id === fb.id;
              return (
                <div
                  key={fb.id}
                  onClick={() => setSelectedFeedback(fb)}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: isSelected ? 'var(--bg-card)' : 'var(--bg-tertiary)',
                    border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.92rem', color: isSelected ? 'var(--primary)' : 'var(--text-primary)' }}>
                      {fb.name || 'Người dùng ẩn danh'}
                    </span>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {fb.created_at ? fb.created_at.substring(0, 10) : ''}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.88rem', fontWeight: 600, marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {fb.subject}
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>
                    {fb.message}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <Mail size={12} />
                    <span>{fb.email}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Feedback Detail View */}
          {selectedFeedback && (
            <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                  <div>
                    <h3 style={{ fontSize: '1.3rem', fontWeight: 800 }}>{selectedFeedback.subject}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '8px', flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <User size={15} color="var(--primary)" />
                        <strong>{selectedFeedback.name || 'Người dùng ẩn danh'}</strong>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Mail size={15} color="var(--primary)" />
                        <a href={`mailto:${selectedFeedback.email}`} style={{ color: 'var(--primary)', textDecoration: 'none' }}>
                          {selectedFeedback.email}
                        </a>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={15} />
                        <span>{selectedFeedback.created_at ? selectedFeedback.created_at.replace('T', ' ').substring(0, 19) : ''}</span>
                      </span>
                    </div>
                  </div>
                  <span className="badge badge-primary">
                    Mã: {selectedFeedback.id}
                  </span>
                </div>
              </div>

              {/* Message Body */}
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Nội dung phản hồi & Đánh giá
                </label>
                <div
                  style={{
                    marginTop: '8px',
                    padding: '18px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-tertiary)',
                    fontSize: '0.95rem',
                    lineHeight: 1.6,
                    color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap'
                  }}
                >
                  {selectedFeedback.message}
                </div>
              </div>

              {/* Saved Reply */}
              {selectedFeedback.admin_reply && (
                <div style={{ padding: '14px 16px', borderRadius: 'var(--radius-md)', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#047857', marginBottom: '6px' }}>
                    ✓ Đã phản hồi ({selectedFeedback.replied_by || 'Quản trị viên'})
                  </div>
                  <div style={{ fontSize: '0.92rem', color: '#064e3b', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                    {selectedFeedback.admin_reply}
                  </div>
                </div>
              )}

              {/* In-app Reply Form + Gmail Compose */}
              <form onSubmit={handleSendReply} style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Soạn phản hồi gửi tới người dùng
                </label>
                <textarea
                  rows={4}
                  className="form-input"
                  placeholder={`Nhập nội dung trả lời cho ${selectedFeedback.name || selectedFeedback.email}...`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  required
                  style={{ width: '100%', padding: '12px', borderRadius: 'var(--radius-md)', resize: 'vertical' }}
                />
                {replyNotice && (
                  <div style={{ fontSize: '0.85rem', color: '#047857', fontWeight: 600 }}>{replyNotice}</div>
                )}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={sendingReply || !replyText.trim()}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <CheckCircle size={14} />
                    <span>{sendingReply ? 'Đang gửi...' : 'Gửi phản hồi ngay'}</span>
                  </button>
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(selectedFeedback.email || '')}&su=${encodeURIComponent(`Phản hồi từ Quản trị viên LifeHub: ${selectedFeedback.subject || ''}`)}&body=${encodeURIComponent(replyText.trim() || '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Mail size={14} />
                    <span>Mở soạn trên Gmail</span>
                  </a>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
