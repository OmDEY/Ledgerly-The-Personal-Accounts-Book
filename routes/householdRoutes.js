const express = require('express');
const {
    getHouseholdMembers,
    inviteMember,
    removeMember,
    updateGoalSharing,
    getSharedExpenses,
    createSharedExpense,
    updateExpenseSplit,
    deleteSharedExpense,
} = require('../controllers/householdController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

// Members
router.get('/members', getHouseholdMembers);
router.post('/invite', inviteMember);
router.delete('/members/:memberId', removeMember);

// Goal sharing
router.patch('/goals/:id/sharing', updateGoalSharing);

// Shared expenses
router.get('/expenses', getSharedExpenses);
router.post('/expenses', createSharedExpense);
router.patch('/expenses/:id/split', updateExpenseSplit);
router.delete('/expenses/:id', deleteSharedExpense);

module.exports = router;
