const { queryAll, execute, parseJson } = require('../config/db');
const { processUserPrompt } = require('../services/aiService');

async function chat(req, res) {
  try {
    const userId = req.user.id;
    const { prompt } = req.body;

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung câu hỏi cho AI.' });
    }

    const now = new Date().toISOString();

    // Save user message
    const userMsgId = 'ai_usr_' + Date.now();
    await execute(`
      INSERT INTO ai_chats (id, user_id, role, content, created_at)
      VALUES (?, ?, 'user', ?, ?)
    `, [userMsgId, userId, prompt.trim(), now]);

    // Generate response
    const result = await processUserPrompt(userId, prompt.trim(), req.user.notification_prefs);

    // Save assistant message
    const asstMsgId = 'ai_ast_' + Date.now();
    await execute(`
      INSERT INTO ai_chats (id, user_id, role, content, suggested_actions, created_at)
      VALUES (?, ?, 'assistant', ?, ?::jsonb, ?)
    `, [asstMsgId, userId, result.reply, JSON.stringify(result.suggestedActions), new Date().toISOString()]);

    return res.json({
      success: true,
      data: {
        role: 'assistant',
        content: result.reply,
        suggestedActions: result.suggestedActions,
        mode: result.mode
      }
    });
  } catch (err) {
    console.error('Lỗi ai chat:', err);
    return res.status(500).json({ success: false, message: 'Trợ lý AI đang bận. Vui lòng thử lại sau.' });
  }
}

async function getChatHistory(req, res) {
  try {
    const userId = req.user.id;
    const rows = await queryAll(`
      SELECT id, role, content, suggested_actions, created_at 
      FROM ai_chats 
      WHERE user_id = ? 
      ORDER BY created_at ASC
    `, [userId]);
    const history = rows.map(m => ({
      ...m,
      suggestedActions: parseJson(m.suggested_actions, [])
    }));

    return res.json({ success: true, data: history });
  } catch (err) {
    console.error('Lỗi getChatHistory:', err);
    return res.status(500).json({ success: false, message: 'Lỗi tải lịch sử trò chuyện.' });
  }
}

async function clearChatHistory(req, res) {
  try {
    const userId = req.user.id;
    await execute('DELETE FROM ai_chats WHERE user_id = ?', [userId]);
    return res.json({ success: true, message: 'Đã xóa toàn bộ lịch sử trò chuyện với AI.' });
  } catch (err) {
    console.error('Lỗi clearChatHistory:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xóa lịch sử trò chuyện.' });
  }
}

module.exports = {
  chat,
  getChatHistory,
  clearChatHistory
};
