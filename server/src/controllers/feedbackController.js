const jwt = require('jsonwebtoken');
const { queryAll, queryOne, execute } = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

let replyColumnsEnsured = false;
async function ensureReplyColumns() {
  if (replyColumnsEnsured) return;
  try {
    await execute(`ALTER TABLE feedback ADD COLUMN IF NOT EXISTS admin_reply TEXT`);
    await execute(`ALTER TABLE feedback ADD COLUMN IF NOT EXISTS replied_at TIMESTAMPTZ`);
    await execute(`ALTER TABLE feedback ADD COLUMN IF NOT EXISTS replied_by VARCHAR(255)`);
    replyColumnsEnsured = true;
  } catch (err) {
    console.warn('Warning ensureReplyColumns:', err.message);
  }
}

function tryGetUserIdFromHeader(req) {
  if (req.user?.id) return req.user.id;
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const decoded = jwt.verify(authHeader.slice(7), JWT_SECRET);
      return decoded?.id || null;
    }
  } catch {
    return null;
  }
  return null;
}

async function submitFeedback(req, res) {
  try {
    await ensureReplyColumns();
    const { name, email, subject, message } = req.body;
    const userId = tryGetUserIdFromHeader(req);

    if (!email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'Vui lòng điền email, chủ đề và nội dung phản hồi.' });
    }

    const feedbackId = 'fb_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();

    await execute(`
      INSERT INTO feedback (id, user_id, name, email, subject, message, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
    `, [feedbackId, userId, name || '', email.trim(), subject.trim(), message.trim(), now]);

    return res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn! Phản hồi của bạn đã được gửi tới đội ngũ phát triển LifeHub.'
    });
  } catch (err) {
    console.error('Lỗi submitFeedback:', err);
    return res.status(500).json({ success: false, message: 'Lỗi gửi phản hồi.' });
  }
}

async function listFeedback(req, res) {
  try {
    await ensureReplyColumns();
    const list = await queryAll('SELECT * FROM feedback ORDER BY created_at DESC LIMIT 50');
    return res.json({ success: true, data: list });
  } catch (err) {
    console.error('Lỗi listFeedback:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải danh sách phản hồi.' });
  }
}

async function replyFeedback(req, res) {
  try {
    await ensureReplyColumns();
    const { id } = req.params;
    const { reply } = req.body || {};
    const replyText = String(reply || '').trim();

    if (!replyText) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung phản hồi.' });
    }

    const fb = await queryOne('SELECT * FROM feedback WHERE id = ?', [id]);
    if (!fb) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phản hồi này.' });
    }

    const now = new Date().toISOString();
    const adminEmail = req.user?.email || 'admin@lifehub.vn';

    await execute(
      `UPDATE feedback SET admin_reply = ?, replied_at = ?, replied_by = ?, status = 'resolved' WHERE id = ?`,
      [replyText, now, adminEmail, id]
    );

    // Notify user in-app if account exists
    let targetUserId = fb.user_id || null;
    if (!targetUserId && fb.email) {
      const matchedUser = await queryOne('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [fb.email.trim()]);
      if (matchedUser) targetUserId = matchedUser.id;
    }

    if (targetUserId) {
      const notifId = 'ntf_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
      await execute(
        `INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at)
         VALUES (?, ?, 'system', ?, ?, '/help', FALSE, ?)`,
        [
          notifId,
          targetUserId,
          `Phản hồi từ Quản trị viên: ${fb.subject}`,
          replyText,
          now
        ]
      );
    }

    // Record audit log
    try {
      const logId = 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
      await execute(
        `INSERT INTO audit_logs (id, actor_id, actor_email, action, target_type, target_id, details, created_at)
         VALUES (?, ?, ?, 'REPLY_FEEDBACK', 'feedback', ?, ?, ?)`,
        [logId, req.user?.id || 'admin', adminEmail, id, `Đã trả lời phản hồi của ${fb.email}: "${fb.subject}"`, now]
      );
    } catch (auditErr) {
      console.warn('Warning audit log replyFeedback:', auditErr.message);
    }

    const updated = await queryOne('SELECT * FROM feedback WHERE id = ?', [id]);
    return res.json({
      success: true,
      message: targetUserId
        ? 'Đã lưu phản hồi và gửi thông báo tới người dùng.'
        : 'Đã lưu phản hồi thành công.',
      data: updated
    });
  } catch (err) {
    console.error('Lỗi replyFeedback:', err);
    return res.status(500).json({ success: false, message: 'Lỗi gửi phản hồi tới người dùng.' });
  }
}

async function listMyFeedback(req, res) {
  try {
    await ensureReplyColumns();
    const userId = req.user?.id;
    const userEmail = req.user?.email || '';
    const list = await queryAll(
      `SELECT * FROM feedback
       WHERE user_id = ? OR LOWER(email) = LOWER(?)
       ORDER BY COALESCE(replied_at, created_at) DESC
       LIMIT 50`,
      [userId, userEmail]
    );
    return res.json({ success: true, data: list });
  } catch (err) {
    console.error('Lỗi listMyFeedback:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải lịch sử phản hồi của bạn.' });
  }
}

module.exports = {
  submitFeedback,
  listFeedback,
  listMyFeedback,
  replyFeedback
};
