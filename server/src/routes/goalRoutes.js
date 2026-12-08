const express = require('express');
const router = express.Router();
const goalController = require('../controllers/goalController');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', goalController.getGoals);
router.post('/', goalController.createGoal);
router.get('/red-alerts', goalController.getRedAlertGoals);
router.post('/generate-breakdown', goalController.generateAnnualBreakdownEndpoint);
router.post('/:id/breakdown', goalController.saveGoalBreakdown);
router.post('/:id/rebalance-h2', goalController.rebalanceH2);
router.get('/:id/adjustments', goalController.getGoalAdjustments);
router.patch('/:id/sub-goal', goalController.updateSubGoalActual);
router.patch('/:id', goalController.updateGoal);
router.patch('/:id/milestones/:milestoneId', goalController.toggleMilestone);
router.delete('/:id', goalController.deleteGoal);
router.post('/suggest-milestones', goalController.suggestMilestones);

module.exports = router;
