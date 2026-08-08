const express = require('express');
const {
    getGoals,
    getGoal,
    createGoal,
    updateGoal,
    deleteGoal,
    addContribution
} = require('../controllers/goalController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', getGoals);
router.post('/', createGoal);
router.get('/:id', getGoal);
router.patch('/:id', updateGoal);
router.delete('/:id', deleteGoal);
router.post('/:id/contributions', addContribution);

module.exports = router;
