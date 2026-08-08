const prisma = require('../config/db.js');

// Calculate feasibility score (0.0 to 1.0) and trace message
const calculateFeasibility = (goal) => {
    if (goal.currentAmount >= goal.targetAmount) {
        return {
            score: 1.0,
            trace: "You have reached your target amount! Congratulations!"
        };
    }

    const today = new Date();
    const target = new Date(goal.targetDate);

    // If target date is in the past and goal not reached
    if (target <= today) {
        return {
            score: 0.0,
            trace: "The target date for this goal has passed. Please update the target date."
        };
    }

    const monthsRemaining = (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
    const remainingAmount = goal.targetAmount - goal.currentAmount;

    // If less than a month remaining, use 1 month as minimum to avoid divide by zero or extreme numbers
    const safeMonthsRemaining = Math.max(1, monthsRemaining);

    const requiredMonthly = remainingAmount / safeMonthsRemaining;
    const plannedMonthly = goal.monthlyContribution || 0;

    let score = 0.0;
    if (requiredMonthly > 0) {
        score = Math.min(1.0, plannedMonthly / requiredMonthly);
    } else {
        score = 1.0;
    }

    const formatCurr = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

    let trace = `You have ${formatCurr(remainingAmount)} left to reach your target in ${Math.ceil(monthsRemaining)} months. `;
    if (score >= 1.0) {
        trace += `Your planned contribution of ${formatCurr(plannedMonthly)}/mo is perfectly on track.`;
    } else if (score >= 0.8) {
        trace += `At your planned ${formatCurr(plannedMonthly)}/mo, you are slightly behind. You need to save ${formatCurr(requiredMonthly)}/mo to reach it precisely on time.`;
    } else {
        trace += `At your planned ${formatCurr(plannedMonthly)}/mo, you will fall short. Try to increase your savings to ${formatCurr(requiredMonthly)}/mo or extend your target date.`;
    }

    return { score, trace };
};

// GET /api/goals
const getGoals = async (req, res) => {
    try {
        const goals = await prisma.goal.findMany({
            where: { userId: req.user.userId },
            orderBy: { createdAt: 'desc' }
        });

        // Add feasibility score to each goal
        const goalsWithFeasibility = goals.map(goal => {
            const { score } = calculateFeasibility(goal);
            return { ...goal, feasibilityScore: score };
        });

        res.json({ success: true, data: goalsWithFeasibility });
    } catch (error) {
        console.error('Get goals error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch goals' });
    }
};

// GET /api/goals/:id
const getGoal = async (req, res) => {
    try {
        const goal = await prisma.goal.findUnique({
            where: {
                id: Number(req.params.id),
                userId: req.user.userId
            },
            include: {
                contributions: {
                    orderBy: { date: 'desc' }
                }
            }
        });

        if (!goal) {
            return res.status(404).json({ success: false, message: 'Goal not found' });
        }

        const feasibility = calculateFeasibility(goal);

        res.json({ success: true, data: { ...goal, feasibility } });
    } catch (error) {
        console.error('Get goal error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch goal' });
    }
};

// POST /api/goals
const createGoal = async (req, res) => {
    try {
        const { name, icon, targetAmount, targetDate, monthlyContribution } = req.body;

        // Check limit (free tier cap at 2)
        const count = await prisma.goal.count({
            where: { userId: req.user.userId }
        });

        // In a real app, we'd check if user is premium. Here we just enforce it hard if count >= 2.
        // Wait, PRD says "Free tier: capped at 2... inline prompt". We will enforce it here.
        if (count >= 2) {
            return res.status(403).json({ success: false, message: 'Free tier limit reached. Please upgrade to Premium to add more goals.' });
        }

        const goal = await prisma.goal.create({
            data: {
                name,
                icon,
                targetAmount: parseFloat(targetAmount),
                targetDate: new Date(targetDate),
                monthlyContribution: parseFloat(monthlyContribution) || 0,
                userId: req.user.userId
            }
        });

        res.status(201).json({ success: true, data: goal });
    } catch (error) {
        console.error('Create goal error:', error);
        res.status(500).json({ success: false, message: 'Failed to create goal' });
    }
};

// PATCH /api/goals/:id
const updateGoal = async (req, res) => {
    try {
        const { name, icon, targetAmount, targetDate, monthlyContribution } = req.body;

        const goal = await prisma.goal.updateMany({
            where: {
                id: Number(req.params.id),
                userId: req.user.userId
            },
            data: {
                ...(name && { name }),
                ...(icon && { icon }),
                ...(targetAmount && { targetAmount: parseFloat(targetAmount) }),
                ...(targetDate && { targetDate: new Date(targetDate) }),
                ...(monthlyContribution !== undefined && { monthlyContribution: parseFloat(monthlyContribution) })
            }
        });

        if (goal.count === 0) {
            return res.status(404).json({ success: false, message: 'Goal not found' });
        }

        res.json({ success: true, message: 'Goal updated successfully' });
    } catch (error) {
        console.error('Update goal error:', error);
        res.status(500).json({ success: false, message: 'Failed to update goal' });
    }
};

// DELETE /api/goals/:id
const deleteGoal = async (req, res) => {
    try {
        const goal = await prisma.goal.deleteMany({
            where: {
                id: Number(req.params.id),
                userId: req.user.userId
            }
        });

        if (goal.count === 0) {
            return res.status(404).json({ success: false, message: 'Goal not found' });
        }

        res.json({ success: true, message: 'Goal deleted successfully' });
    } catch (error) {
        console.error('Delete goal error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete goal' });
    }
};

// POST /api/goals/:id/contributions
const addContribution = async (req, res) => {
    try {
        const { amount, date } = req.body;
        const goalId = Number(req.params.id);
        const userId = req.user.userId;

        // Verify ownership
        const goal = await prisma.goal.findUnique({
            where: { id: goalId }
        });

        if (!goal || goal.userId !== userId) {
            return res.status(404).json({ success: false, message: 'Goal not found' });
        }

        // Add contribution and update goal in a transaction
        const result = await prisma.$transaction([
            prisma.goalContribution.create({
                data: {
                    amount: parseFloat(amount),
                    date: date ? new Date(date) : new Date(),
                    goalId
                }
            }),
            prisma.goal.update({
                where: { id: goalId },
                data: { currentAmount: { increment: parseFloat(amount) } }
            })
        ]);

        res.json({ success: true, data: result[1], contribution: result[0] });
    } catch (error) {
        console.error('Add contribution error:', error);
        res.status(500).json({ success: false, message: 'Failed to add contribution' });
    }
};

module.exports = {
    getGoals,
    getGoal,
    createGoal,
    updateGoal,
    deleteGoal,
    addContribution
};
