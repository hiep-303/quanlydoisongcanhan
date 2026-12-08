const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.post('/', feedbackController.submitFeedback);
router.get('/my', requireAuth, feedbackController.listMyFeedback);
router.get('/', requireAdmin, feedbackController.listFeedback);
router.post('/:id/reply', requireAdmin, feedbackController.replyFeedback);

module.exports = router;
