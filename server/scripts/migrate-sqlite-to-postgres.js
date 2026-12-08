const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { DatabaseSync } = require('node:sqlite');
const { pool } = require('../src/config/db');

const sqlitePath = path.resolve(__dirname, '../data/app.db');

function toBool(v) {
  return v === 1 || v === true || v === '1' || v === 'true';
}

function toJsonString(v, fallback) {
  if (v === null || v === undefined || v === '') return fallback === null ? null : JSON.stringify(fallback);
  if (typeof v === 'object') return JSON.stringify(v);
  try {
    JSON.parse(v);
    return v;
  } catch {
    return fallback === null ? null : JSON.stringify(fallback);
  }
}

async function main() {
  // Apply schema updates for audit_logs.details and transactions.type
  await pool.query(`ALTER TABLE audit_logs ALTER COLUMN details TYPE TEXT USING details::text;`);
  await pool.query(`ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_type_check;`);
  await pool.query(`ALTER TABLE transactions ADD CONSTRAINT transactions_type_check CHECK (type IN ('income', 'expense', 'transfer'));`);

  if (!fs.existsSync(sqlitePath)) {
    console.log('ℹ️ Không tìm thấy file SQLite cũ (server/data/app.db), bỏ qua bước di chuyển dữ liệu.');
    await pool.end();
    return;
  }

  const sqlite = new DatabaseSync(sqlitePath);
  const readTable = (name) => {
    try {
      return sqlite.prepare(`SELECT * FROM ${name}`).all();
    } catch {
      return [];
    }
  };

  // 1. Users
  const users = readTable('users');
  for (const u of users) {
    await pool.query(`
      INSERT INTO users (id, name, email, password_hash, role, avatar_url, bio, phone, timezone, language, theme, balance, notification_prefs, is_locked, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16)
      ON CONFLICT (id) DO NOTHING
    `, [
      u.id, u.name, u.email, u.password_hash, u.role || 'user', u.avatar_url || null,
      u.bio || null, u.phone || null, u.timezone || 'Asia/Ho_Chi_Minh', u.language || 'vi',
      u.theme || 'light', Number(u.balance || 0), toJsonString(u.notification_prefs, { email: false, tasks: true, budget: true, habits: true }),
      toBool(u.is_locked), u.created_at || new Date().toISOString(), u.updated_at || new Date().toISOString()
    ]);
  }
  console.log(`✅ users: ${users.length} bản ghi`);

  // 2. Tasks
  const tasks = readTable('tasks');
  for (const t of tasks) {
    await pool.query(`
      INSERT INTO tasks (id, user_id, title, description, due_date, priority, status, category, completed_at, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (id) DO NOTHING
    `, [
      t.id, t.user_id, t.title, t.description || '', t.due_date || null,
      ['low', 'medium', 'high', 'urgent'].includes(t.priority) ? t.priority : 'medium',
      ['todo', 'in_progress', 'done', 'completed'].includes(t.status) ? t.status : 'todo',
      t.category || 'Chung', t.completed_at || null, t.created_at, t.updated_at
    ]);
  }
  console.log(`✅ tasks: ${tasks.length} bản ghi`);

  // 3. Events
  const events = readTable('events');
  for (const e of events) {
    await pool.query(`
      INSERT INTO events (id, user_id, title, description, start_time, end_time, location, color, reminder_minutes, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (id) DO NOTHING
    `, [
      e.id, e.user_id, e.title, e.description || '', e.start_time, e.end_time,
      e.location || '', e.color || '#059669', Number(e.reminder_minutes || 15), e.created_at, e.updated_at
    ]);
  }
  console.log(`✅ events: ${events.length} bản ghi`);

  // 4. Goals
  const goals = readTable('goals');
  for (const g of goals) {
    await pool.query(`
      INSERT INTO goals (id, user_id, title, description, category, timeframe, priority, start_date, target_date, status, progress, milestones, annual_breakdown, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14,$15)
      ON CONFLICT (id) DO NOTHING
    `, [
      g.id, g.user_id, g.title, g.description || '', g.category || 'Phát triển cá nhân',
      g.timeframe || 'short_term', g.priority || 'medium', g.start_date || null, g.target_date || null,
      g.status || 'in_progress', Math.min(100, Math.max(0, Number(g.progress || 0))),
      toJsonString(g.milestones, []), toJsonString(g.annual_breakdown, null), g.created_at, g.updated_at
    ]);
  }
  console.log(`✅ goals: ${goals.length} bản ghi`);

  // 5. Goal adjustments
  const adjustments = readTable('goal_adjustments');
  for (const a of adjustments) {
    await pool.query(`
      INSERT INTO goal_adjustments (id, goal_id, user_id, stage, old_target, new_target, deficit, variance, reason, feasibility_note, strategy, adjusted_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      ON CONFLICT (id) DO NOTHING
    `, [
      a.id, a.goal_id, a.user_id, a.stage, Number(a.old_target || 0), Number(a.new_target || 0),
      Number(a.deficit || 0), Number(a.variance || 0), a.reason || '', a.feasibility_note || '',
      a.strategy || 'compensate', a.adjusted_at
    ]);
  }
  console.log(`✅ goal_adjustments: ${adjustments.length} bản ghi`);

  // 6. Habits
  const habits = readTable('habits');
  for (const h of habits) {
    await pool.query(`
      INSERT INTO habits (id, user_id, title, description, frequency, target_days, reminder_time, streak, best_streak, color, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12)
      ON CONFLICT (id) DO NOTHING
    `, [
      h.id, h.user_id, h.title, h.description || '', h.frequency || 'daily',
      toJsonString(h.target_days, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']),
      h.reminder_time || null, Number(h.streak || 0), Number(h.best_streak || 0),
      h.color || '#10b981', h.created_at, h.updated_at
    ]);
  }
  console.log(`✅ habits: ${habits.length} bản ghi`);

  // 7. Habit logs
  const habitLogs = readTable('habit_logs');
  for (const hl of habitLogs) {
    await pool.query(`
      INSERT INTO habit_logs (id, habit_id, user_id, log_date, completed, notes, created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (id) DO NOTHING
    `, [hl.id, hl.habit_id, hl.user_id, hl.log_date, toBool(hl.completed), hl.notes || null, hl.created_at]);
  }
  console.log(`✅ habit_logs: ${habitLogs.length} bản ghi`);

  // 8. Transactions
  const txs = readTable('transactions');
  for (const tx of txs) {
    await pool.query(`
      INSERT INTO transactions (id, user_id, type, amount, category, date, notes, payment_method, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (id) DO NOTHING
    `, [
      tx.id, tx.user_id, tx.type, Math.abs(Number(tx.amount || 0)), tx.category,
      tx.date, tx.notes || '', tx.payment_method || 'Tiền mặt', tx.created_at, tx.updated_at
    ]);
  }
  console.log(`✅ transactions: ${txs.length} bản ghi`);

  // 9. Budgets
  const budgets = readTable('budgets');
  for (const b of budgets) {
    await pool.query(`
      INSERT INTO budgets (id, user_id, category, monthly_limit, month_year, alert_threshold, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT (id) DO NOTHING
    `, [
      b.id, b.user_id, b.category, Number(b.monthly_limit || 0), b.month_year,
      Number(b.alert_threshold || 80), b.created_at, b.updated_at
    ]);
  }
  console.log(`✅ budgets: ${budgets.length} bản ghi`);

  // 10. Notes
  const notes = readTable('notes');
  for (const n of notes) {
    await pool.query(`
      INSERT INTO notes (id, user_id, title, content, is_pinned, tags, color, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9)
      ON CONFLICT (id) DO NOTHING
    `, [
      n.id, n.user_id, n.title, n.content || '', toBool(n.is_pinned),
      toJsonString(n.tags, []), n.color || '#ffffff', n.created_at, n.updated_at
    ]);
  }
  console.log(`✅ notes: ${notes.length} bản ghi`);

  // 11. Notifications
  const notifs = readTable('notifications');
  for (const nt of notifs) {
    await pool.query(`
      INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT (id) DO NOTHING
    `, [nt.id, nt.user_id, nt.type || 'system', nt.title, nt.message, nt.link || null, toBool(nt.is_read), nt.created_at]);
  }
  console.log(`✅ notifications: ${notifs.length} bản ghi`);

  // 12. AI Chats
  const aiChats = readTable('ai_chats');
  for (const c of aiChats) {
    await pool.query(`
      INSERT INTO ai_chats (id, user_id, role, content, suggested_actions, created_at)
      VALUES ($1,$2,$3,$4,$5::jsonb,$6)
      ON CONFLICT (id) DO NOTHING
    `, [c.id, c.user_id, c.role, c.content, toJsonString(c.suggested_actions, null), c.created_at]);
  }
  console.log(`✅ ai_chats: ${aiChats.length} bản ghi`);

  // 13. Audit Logs
  const auditLogs = readTable('audit_logs');
  for (const l of auditLogs) {
    await pool.query(`
      INSERT INTO audit_logs (id, actor_id, actor_email, action, target_type, target_id, details, created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT (id) DO NOTHING
    `, [l.id, l.actor_id, l.actor_email || null, l.action, l.target_type || null, l.target_id || null, l.details || null, l.created_at]);
  }
  console.log(`✅ audit_logs: ${auditLogs.length} bản ghi`);

  // 14. Feedback
  const feedbacks = readTable('feedback');
  for (const f of feedbacks) {
    await pool.query(`
      INSERT INTO feedback (id, user_id, name, email, subject, message, status, created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT (id) DO NOTHING
    `, [
      f.id, f.user_id || null, f.name || '', f.email, f.subject, f.message,
      ['new', 'in_progress', 'resolved'].includes(f.status) ? f.status : 'new', f.created_at
    ]);
  }
  console.log(`✅ feedback: ${feedbacks.length} bản ghi`);

  console.log('🎉 Hoàn tất di chuyển toàn bộ dữ liệu từ SQLite sang PostgreSQL!');
  await pool.end();
}

main().catch(async (err) => {
  console.error('❌ Lỗi di chuyển dữ liệu:', err);
  await pool.end();
  process.exit(1);
});
