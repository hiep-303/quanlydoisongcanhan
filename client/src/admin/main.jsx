import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowDownRight, ArrowUpRight, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, Clock3, Command, ExternalLink, FileText, LayoutDashboard,
  LockKeyhole, LogOut, Mail, Menu, MessageSquareText, MoreHorizontal, RefreshCw,
  Search, ShieldCheck, ShieldX, UserRound, Users, X
} from 'lucide-react';
import './admin.css';

const API_ROOT = `${(import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')}/api`;
const TOKEN_KEY = 'lifehub_admin_token';

async function request(endpoint, { token, ...options } = {}) {
  const body = options.body && typeof options.body !== 'string'
    ? JSON.stringify(options.body)
    : options.body;
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };
  let response;
  try {
    response = await fetch(`${API_ROOT}${endpoint}`, { ...options, body, headers });
  } catch {
    throw new Error('Không kết nối được máy chủ. Hãy kiểm tra backend hoặc địa chỉ API.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Yêu cầu chưa thể hoàn tất.');
  return data;
}

function dateLabel(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', withTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' }).format(date);
}

function initials(name = 'Admin') {
  return name.trim().split(/\s+/).slice(-2).map(part => part[0]).join('').toUpperCase();
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (result.data?.user?.role !== 'admin') {
        throw new Error('Tài khoản này không có quyền quản trị.');
      }
      onLogin(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-story">
        <div className="brand brand-light"><span className="brand-mark"><Command size={20} /></span><span>lifehub<span className="brand-dot">.</span></span></div>
        <div className="story-copy">
          <span className="eyebrow eyebrow-light"><span className="live-dot" /> CỔNG ĐIỀU HÀNH</span>
          <h1>Một góc nhìn.<br /><span>Toàn hệ thống.</span></h1>
          <p>Theo dõi sức khỏe nền tảng và quản lý tài khoản từ một không gian dành riêng cho đội ngũ quản trị.</p>
        </div>
        <div className="story-foot"><ShieldCheck size={16} /> Chỉ dành cho tài khoản quản trị LifeHub</div>
        <div className="story-orb story-orb-one" /><div className="story-orb story-orb-two" />
      </section>
      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="login-mobile-brand brand"><span className="brand-mark"><Command size={20} /></span><span>lifehub<span className="brand-dot">.</span></span></div>
          <span className="eyebrow">ADMIN WORKSPACE</span>
          <h2>Chào mừng trở lại</h2>
          <p className="muted">Đăng nhập bằng tài khoản quản trị của bạn.</p>
          <form onSubmit={submit} className="login-form">
            <label>Email quản trị<input autoComplete="username" type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="admin@lifehub.vn" required /></label>
            <label>Mật khẩu<input autoComplete="current-password" type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Nhập mật khẩu" required /></label>
            {error && <div className="inline-alert" role="alert">{error}</div>}
            <button className="button button-primary button-wide" disabled={busy}>{busy ? <RefreshCw className="spin" size={17} /> : <ShieldCheck size={17} />}{busy ? 'Đang xác thực…' : 'Đăng nhập quản trị'}</button>
          </form>
          <div className="login-note"><LockKeyhole size={15} /> Phiên làm việc được xác thực qua máy chủ LifeHub.</div>
        </div>
      </section>
    </main>
  );
}

const NAV = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard, group: 'KHÔNG GIAN' },
  { id: 'users', label: 'Tài khoản', icon: Users },
  { id: 'feedback', label: 'Phản hồi', icon: MessageSquareText, group: 'VẬN HÀNH' },
  { id: 'activity', label: 'Nhật ký hoạt động', icon: Activity }
];

function StatCard({ icon: Icon, label, value, note, tone = 'blue', trend }) {
  return <article className="stat-card">
    <div className={`stat-icon tone-${tone}`}><Icon size={19} /></div>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{Number(value || 0).toLocaleString('vi-VN')}</div>
    <div className="stat-note">{trend ? <span className="trend"><ArrowUpRight size={14} /> Hệ thống</span> : null}{note}</div>
  </article>;
}

function SectionHeading({ eyebrow, title, description, action }) {
  return <div className="section-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function EmptyState({ icon: Icon = FileText, title, text }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={22} /></span><strong>{title}</strong><span>{text}</span></div>;
}

function Dashboard({ callApi, onNavigate }) {
  const [overview, setOverview] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { const result = await callApi('/admin/overview'); setOverview(result.data); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [callApi]);
  useEffect(() => { load(); }, [load]);

  return <>
    <SectionHeading eyebrow="BẢNG ĐIỀU KHIỂN" title="Tổng quan" description="Thông tin vận hành được tổng hợp từ dữ liệu LifeHub." action={<button className="button button-secondary" onClick={load} disabled={busy}><RefreshCw size={16} className={busy ? 'spin' : ''} /> Làm mới</button>} />
    {error && <div className="inline-alert" role="alert">{error}</div>}
    <div className="stat-grid">
      <StatCard icon={Users} label="Tổng tài khoản" value={overview?.totalUsers} note="Tài khoản đã đăng ký" tone="violet" />
      <StatCard icon={UserRound} label="Đang hoạt động" value={overview?.activeUsers} note="Có thể truy cập LifeHub" tone="green" />
      <StatCard icon={LockKeyhole} label="Đã khóa" value={overview?.lockedUsers} note="Tạm thời không thể đăng nhập" tone="amber" />
      <StatCard icon={Check} label="Mục tiêu cá nhân" value={overview?.totalGoals} note="Được ghi nhận trên hệ thống" tone="blue" />
    </div>
    <div className="stat-grid stat-grid-secondary">
      <StatCard icon={FileText} label="Công việc" value={overview?.totalTasks} note="Tổng số bản ghi" tone="blue" />
      <StatCard icon={Activity} label="Thói quen" value={overview?.totalHabits} note="Đang được theo dõi" tone="green" />
      <StatCard icon={ArrowUpRight} label="Giao dịch" value={overview?.totalTransactions} note="Thu nhập và chi tiêu" tone="violet" />
      <button className="quick-action-card" onClick={() => onNavigate('users')}><span className="quick-action-icon"><Users size={19} /></span><span><strong>Quản lý tài khoản</strong><small>Tìm kiếm, phân quyền, khóa hoặc mở khóa</small></span><ChevronRight size={18} /></button>
    </div>
    <div className="dashboard-columns">
      <section className="panel">
        <div className="panel-heading"><div><h2>Tài khoản mới</h2><p>Những thành viên vừa tham gia</p></div><button className="text-button" onClick={() => onNavigate('users')}>Xem tất cả <ChevronRight size={15} /></button></div>
        {busy && !overview ? <div className="skeleton-list"><i /><i /><i /></div> : overview?.recentUsers?.length ? <div className="compact-list">{overview.recentUsers.map(person => <div className="compact-row" key={person.id}><span className="avatar avatar-small">{initials(person.name)}</span><span className="row-main"><strong>{person.name}</strong><small>{person.email}</small></span><span className={`status-pill ${person.is_locked ? 'status-locked' : 'status-active'}`}>{person.is_locked ? 'Đã khóa' : 'Hoạt động'}</span></div>)}</div> : <EmptyState icon={Users} title="Chưa có dữ liệu" text="Tài khoản mới sẽ hiển thị ở đây." />}
      </section>
      <section className="panel">
        <div className="panel-heading"><div><h2>Hoạt động quản trị</h2><p>Các thao tác gần đây</p></div><button className="icon-button" onClick={() => onNavigate('activity')} aria-label="Mở nhật ký"><ExternalLink size={16} /></button></div>
        {overview?.recentAuditLogs?.length ? <div className="activity-list">{overview.recentAuditLogs.slice(0, 5).map((log, index) => <div className="activity-row" key={log.id || index}><span className="activity-mark"><Activity size={14} /></span><span className="row-main"><strong>{log.action}</strong><small>{log.details || log.actor_email || 'Thao tác quản trị'}</small></span><time>{dateLabel(log.created_at)}</time></div>)}</div> : <EmptyState icon={Clock3} title="Chưa có hoạt động" text="Nhật ký sẽ xuất hiện sau các thao tác quản trị." />}
      </section>
    </div>
  </>;
}

function UsersPage({ callApi, currentUser, toast }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [status, setStatus] = useState('all');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState('');
  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (role !== 'all') params.set('role', role);
    if (status !== 'all') params.set('status', status);
    return params.toString();
  }, [search, role, status]);

  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { const result = await callApi(`/admin/users${query ? `?${query}` : ''}`); setUsers(result.data || []); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [callApi, query]);
  useEffect(() => { const timer = setTimeout(load, 220); return () => clearTimeout(timer); }, [load]);

  async function changeRole(person) {
    const nextRole = person.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Đổi vai trò của ${person.name} thành ${nextRole === 'admin' ? 'quản trị viên' : 'người dùng'}?`)) return;
    setPendingId(person.id);
    try { await callApi(`/admin/users/${encodeURIComponent(person.id)}/role`, { method: 'PATCH', body: { role: nextRole } }); toast('Đã cập nhật vai trò.'); await load(); }
    catch (err) { toast(err.message, 'error'); }
    finally { setPendingId(''); }
  }

  async function toggleLock(person) {
    const action = person.is_locked ? 'mở khóa' : 'khóa';
    if (!window.confirm(`Xác nhận ${action} tài khoản của ${person.name}?`)) return;
    setPendingId(person.id);
    try { await callApi(`/admin/users/${encodeURIComponent(person.id)}/lock`, { method: 'PATCH', body: {} }); toast(`Đã ${action} tài khoản.`); await load(); }
    catch (err) { toast(err.message, 'error'); }
    finally { setPendingId(''); }
  }

  return <>
    <SectionHeading eyebrow="THÀNH VIÊN" title="Tài khoản" description="Tra cứu và quản lý quyền truy cập của thành viên LifeHub." action={<button className="button button-secondary" onClick={load} disabled={busy}><RefreshCw size={16} className={busy ? 'spin' : ''} /> Làm mới</button>} />
    <section className="panel users-panel">
      <div className="toolbar"><label className="search-box"><Search size={17} /><input aria-label="Tìm tài khoản" placeholder="Tìm theo tên hoặc email…" value={search} onChange={event => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><div className="filter-group"><label><span>Vai trò</span><select value={role} onChange={event => setRole(event.target.value)}><option value="all">Tất cả</option><option value="user">Người dùng</option><option value="admin">Quản trị viên</option></select><ChevronDown size={14} /></label><label><span>Trạng thái</span><select value={status} onChange={event => setStatus(event.target.value)}><option value="all">Tất cả</option><option value="active">Hoạt động</option><option value="locked">Đã khóa</option></select><ChevronDown size={14} /></label></div></div>
      {error && <div className="inline-alert" role="alert">{error}</div>}
      <div className="table-meta"><span>{busy ? 'Đang tải…' : `${users.length} tài khoản`}</span><span>Quyền thay đổi được ghi vào nhật ký</span></div>
      <div className="table-scroll"><table><thead><tr><th>THÀNH VIÊN</th><th>VAI TRÒ</th><th>TRẠNG THÁI</th><th>NGÀY THAM GIA</th><th className="align-right">THAO TÁC</th></tr></thead><tbody>
        {!busy && users.map(person => <tr key={person.id}><td><div className="person-cell"><span className="avatar">{initials(person.name)}</span><span className="row-main"><strong>{person.name || 'Chưa cập nhật'}</strong><small>{person.email}</small></span></div></td><td><span className={`role-pill ${person.role === 'admin' ? 'role-admin' : ''}`}>{person.role === 'admin' ? <ShieldCheck size={13} /> : <UserRound size={13} />}{person.role === 'admin' ? 'Admin' : 'Người dùng'}</span></td><td><span className={`status-pill ${person.is_locked ? 'status-locked' : 'status-active'}`}><span className="status-dot" />{person.is_locked ? 'Đã khóa' : 'Hoạt động'}</span></td><td className="date-cell">{dateLabel(person.created_at)}</td><td><div className="row-actions"><button className="button button-quiet" disabled={pendingId === person.id || person.id === currentUser?.id} onClick={() => changeRole(person)} title={person.id === currentUser?.id ? 'Không thể đổi quyền của chính mình' : 'Thay đổi vai trò'}>{person.role === 'admin' ? 'Hạ quyền' : 'Cấp admin'}</button><button className={`button ${person.is_locked ? 'button-quiet' : 'button-danger-quiet'}`} disabled={pendingId === person.id || person.id === currentUser?.id} onClick={() => toggleLock(person)} title={person.id === currentUser?.id ? 'Không thể khóa tài khoản của chính mình' : undefined}>{person.is_locked ? 'Mở khóa' : 'Khóa'}</button></div></td></tr>)}
        {!busy && users.length === 0 && <tr><td colSpan="5"><EmptyState icon={Search} title="Không tìm thấy tài khoản" text="Thử thay đổi từ khóa hoặc bộ lọc." /></td></tr>}
        {busy && <tr><td colSpan="5"><div className="table-loading"><RefreshCw size={18} className="spin" /> Đang tải danh sách tài khoản…</div></td></tr>}
      </tbody></table></div>
    </section>
  </>;
}

function FeedbackPage({ callApi, toast }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { const result = await callApi('/feedback'); const list = result.data || []; setItems(list); setSelected(current => list.find(item => item.id === current?.id) || list[0] || null); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [callApi]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    setReplyText(selected?.admin_reply || '');
  }, [selected?.id]);

  async function handleSendReply(e) {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const result = await callApi(`/feedback/${encodeURIComponent(selected.id)}/reply`, {
        method: 'POST',
        body: { reply: replyText.trim() }
      });
      const updated = result.data;
      setItems(prev => prev.map(item => item.id === updated.id ? updated : item));
      setSelected(updated);
      if (toast) toast(result.message || 'Đã gửi phản hồi thành công.');
    } catch (err) {
      if (toast) toast(err.message, 'error');
      else setError(err.message);
    } finally {
      setSendingReply(false);
    }
  }

  const filtered = items.filter(item => `${item.name || ''} ${item.email || ''} ${item.subject || ''} ${item.message || ''}`.toLowerCase().includes(query.toLowerCase()));
  const gmailHref = selected
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(selected.email || '')}&su=${encodeURIComponent(`Phản hồi từ LifeHub: ${selected.subject || ''}`)}&body=${encodeURIComponent(replyText.trim() || `Chào ${selected.name || 'bạn'},\n\nCảm ơn bạn đã gửi phản hồi tới LifeHub.\n\n`)}`
    : '#';

  return <>
    <SectionHeading eyebrow="LẮNG NGHE NGƯỜI DÙNG" title="Phản hồi" description="Đọc góp ý và trả lời trực tiếp cho người dùng ngay trong trang quản trị hoặc qua Gmail." action={<button className="button button-secondary" onClick={load} disabled={busy}><RefreshCw size={16} className={busy ? 'spin' : ''} /> Làm mới</button>} />
    {error && <div className="inline-alert" role="alert">{error}</div>}
    <div className="feedback-layout">
      <section className="panel feedback-inbox"><div className="inbox-top"><div className="inbox-count"><MessageSquareText size={17} /><strong>{items.length}</strong><span>phản hồi</span></div><label className="inbox-search"><Search size={15} /><input placeholder="Tìm phản hồi…" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
        <div className="feedback-list">{busy ? <div className="table-loading"><RefreshCw size={17} className="spin" /> Đang tải…</div> : filtered.map(item => <button key={item.id} className={`feedback-item ${selected?.id === item.id ? 'selected' : ''}`} onClick={() => setSelected(item)}><span className="feedback-item-top"><strong>{item.name || 'Người gửi ẩn danh'}</strong><time>{dateLabel(item.created_at)}</time></span><span className="feedback-subject">{item.subject}</span><span className="feedback-preview">{item.message}</span><span className="feedback-email"><Mail size={13} />{item.email}{item.status === 'resolved' ? ' · Đã trả lời' : ''}</span></button>)}{!busy && filtered.length === 0 && <EmptyState icon={MessageSquareText} title="Chưa có phản hồi phù hợp" text="Phản hồi mới sẽ hiển thị tại đây." />}</div>
      </section>
      <section className="panel feedback-detail">{selected ? <>
        <div className="detail-heading"><div><span className="eyebrow">NỘI DUNG GỬI ĐẾN LIFEHUB</span><h2>{selected.subject}</h2></div><span className="detail-date"><Clock3 size={14} />{dateLabel(selected.created_at, true)}</span></div>
        <div className="sender-card"><span className="avatar">{initials(selected.name || 'LH')}</span><div className="row-main"><strong>{selected.name || 'Người gửi ẩn danh'}</strong><a href={gmailHref} target="_blank" rel="noreferrer">{selected.email}</a></div><span className={`status-pill ${selected.status === 'resolved' ? 'status-active' : 'status-new'}`}>{selected.status === 'resolved' ? 'Đã phản hồi' : 'Mới tiếp nhận'}</span></div>
        <div className="message-body">{selected.message}</div>
        {selected.admin_reply && (
          <div style={{ padding: '14px 16px', borderRadius: '12px', background: '#ecfdf5', border: '1px solid #a7f3d0', marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, color: '#047857', marginBottom: '6px' }}>
              <span>✓ Phản hồi đã gửi ({selected.replied_by || 'Quản trị viên'})</span>
              <span>{dateLabel(selected.replied_at, true)}</span>
            </div>
            <div style={{ fontSize: '14px', color: '#064e3b', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{selected.admin_reply}</div>
          </div>
        )}
        <form onSubmit={handleSendReply} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
          <label style={{ fontSize: '12px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {selected.admin_reply ? 'Cập nhật / gửi thêm phản hồi tới người dùng' : 'Soạn phản hồi gửi tới người dùng'}
          </label>
          <textarea
            rows={4}
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            placeholder={`Nhập nội dung trả lời cho ${selected.name || selected.email}...`}
            required
            style={{ width: '100%', padding: '12px 14px', borderRadius: '12px', border: '1px solid #cbd5e1', fontFamily: 'inherit', fontSize: '14px', lineHeight: 1.5, resize: 'vertical', outline: 'none' }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <button type="submit" className="button button-primary" disabled={sendingReply || !replyText.trim()}>
              {sendingReply ? <RefreshCw size={15} className="spin" /> : <Check size={15} />}
              {sendingReply ? 'Đang gửi…' : 'Gửi phản hồi ngay'}
            </button>
            <a className="button button-secondary" href={gmailHref} target="_blank" rel="noreferrer">
              <Mail size={15} /> Mở soạn trên Gmail
            </a>
          </div>
        </form>
        <div className="detail-footnote"><ShieldCheck size={15} /> Phản hồi sẽ được lưu vào hệ thống và gửi thông báo trực tiếp tới tài khoản người dùng.</div>
      </> : <EmptyState icon={MessageSquareText} title="Chọn một phản hồi" text="Nội dung chi tiết sẽ hiển thị tại đây." />}</section>
    </div>
  </>;
}

function ActivityPage({ callApi }) {
  const [logs, setLogs] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { const result = await callApi('/admin/audit-logs'); setLogs(result.data || []); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }, [callApi]);
  useEffect(() => { load(); }, [load]);
  return <><SectionHeading eyebrow="AN TOÀN & MINH BẠCH" title="Nhật ký hoạt động" description="Theo dõi các thay đổi quản trị được hệ thống ghi nhận." action={<button className="button button-secondary" onClick={load} disabled={busy}><RefreshCw size={16} className={busy ? 'spin' : ''} /> Làm mới</button>} />{error && <div className="inline-alert" role="alert">{error}</div>}<section className="panel audit-panel"><div className="panel-heading"><div><h2>Lịch sử thao tác</h2><p>Tối đa 100 mục gần nhất</p></div><span className="role-pill"><ShieldCheck size={14} /> Chỉ xem</span></div>{busy ? <div className="table-loading"><RefreshCw size={18} className="spin" /> Đang tải nhật ký…</div> : logs.length ? <div className="audit-list">{logs.map((log, index) => <article className="audit-row" key={log.id || index}><span className="audit-icon"><Activity size={16} /></span><div className="row-main"><div className="audit-title"><strong>{log.action}</strong><span>{log.target_type || 'Hệ thống'}</span></div><p>{log.details || `Tác nhân: ${log.actor_email || log.actor_id || 'Không rõ'}`}</p><small>{log.actor_email || log.actor_id || 'Quản trị viên'} · {dateLabel(log.created_at, true)}</small></div><MoreHorizontal size={18} className="muted-icon" /></article>)}</div> : <EmptyState icon={Activity} title="Chưa có nhật ký" text="Các thay đổi tài khoản sẽ được ghi nhận tại đây." />}</section></>;
}

function AdminApp() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [section, setSection] = useState(() => window.location.hash.slice(1) || 'overview');
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState(null);

  const callApi = useCallback((endpoint, options = {}) => request(endpoint, { ...options, token }), [token]);
  const toast = useCallback((message, kind = 'success') => {
    setNotice({ message, kind });
    window.setTimeout(() => setNotice(null), 3200);
  }, []);

  useEffect(() => {
    if (!token) { setChecking(false); return; }
    let active = true;
    request('/auth/me', { token }).then(result => {
      if (!active) return;
      if (result.data?.role !== 'admin') throw new Error('Tài khoản không có quyền quản trị.');
      setUser(result.data);
    }).catch(() => {
      localStorage.removeItem(TOKEN_KEY);
      if (active) { setToken(null); setUser(null); }
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    const syncHash = () => setSection(window.location.hash.slice(1) || 'overview');
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  function login(data) {
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token); setUser(data.user); setChecking(false);
  }
  function logout() {
    localStorage.removeItem(TOKEN_KEY); setToken(null); setUser(null); window.location.hash = '';
  }
  function navigate(next) {
    window.location.hash = next;
    setSection(next);
    setMobileNav(false);
  }

  if (checking) return <div className="boot-screen"><span className="brand-mark"><Command size={20} /></span><span>Đang xác thực phiên quản trị…</span></div>;
  if (!token || !user) return <Login onLogin={login} />;

  const activeSection = NAV.some(item => item.id === section) ? section : 'overview';
  const activeNav = NAV.find(item => item.id === activeSection);
  return <div className="admin-shell">
    {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Đóng menu" />}
    <aside className={`admin-sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <a className="brand sidebar-brand" href="#overview" onClick={() => navigate('overview')}><span className="brand-mark"><Command size={19} /></span><span>lifehub<span className="brand-dot">.</span></span><span className="admin-tag">ADMIN</span></a>
      <div className="workspace-chip"><span className="workspace-icon"><Activity size={16} /></span><span><strong>LifeHub platform</strong><small>Admin workspace</small></span><ChevronDown size={14} /></div>
      <nav className="side-nav" aria-label="Điều hướng quản trị">{NAV.map((item, index) => <React.Fragment key={item.id}>{item.group && <div className={`nav-caption ${index ? 'nav-caption-spaced' : ''}`}>{item.group}</div>}<button onClick={() => navigate(item.id)} className={`nav-item ${activeSection === item.id ? 'nav-active' : ''}`} aria-current={activeSection === item.id ? 'page' : undefined}><item.icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{item.id === 'feedback' && <span className="nav-trail"><ChevronRight size={15} /></span>}</button></React.Fragment>)}</nav>
      <div className="sidebar-bottom"><div className="system-health"><span className="health-pulse" /><span><strong>API kết nối</strong><small>LifeHub services</small></span><Check size={15} /></div><div className="profile-menu"><span className="avatar avatar-admin">{initials(user.name)}</span><span className="row-main"><strong>{user.name}</strong><small>Quản trị viên</small></span><button className="icon-button logout-icon" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất"><LogOut size={16} /></button></div></div>
    </aside>
    <main className="admin-main">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu-button" onClick={() => setMobileNav(true)} aria-label="Mở menu"><Menu size={19} /></button><div className="breadcrumb"><span>LifeHub</span><ChevronRight size={14} /><strong>{activeNav?.label}</strong></div></div><div className="topbar-right"><span className="environment-pill"><span /> Hệ thống đang hoạt động</span><span className="topbar-divider" /><button className="help-button" onClick={() => toast('Liên hệ đội ngũ phát triển LifeHub nếu cần hỗ trợ.', 'info')}><CircleHelp size={17} /><span>Trợ giúp</span></button><span className="avatar avatar-top">{initials(user.name)}</span></div></header>
      <div className="page-content">
        {activeSection === 'overview' && <Dashboard callApi={callApi} onNavigate={navigate} />}
        {activeSection === 'users' && <UsersPage callApi={callApi} currentUser={user} toast={toast} />}
        {activeSection === 'feedback' && <FeedbackPage callApi={callApi} toast={toast} />}
        {activeSection === 'activity' && <ActivityPage callApi={callApi} />}
      </div>
      <footer className="admin-footer"><span>© {new Date().getFullYear()} LifeHub</span><span><span className="footer-dot" /> Cổng quản trị độc lập</span></footer>
    </main>
    {notice && <div className={`toast toast-${notice.kind}`} role="status"><span>{notice.kind === 'error' ? <ShieldX size={17} /> : <Check size={17} />}</span>{notice.message}<button onClick={() => setNotice(null)} aria-label="Đóng"><X size={15} /></button></div>}
  </div>;
}

createRoot(document.getElementById('admin-root')).render(<AdminApp />);
