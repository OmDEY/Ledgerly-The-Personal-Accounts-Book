const prisma = require('../config/db.js');
const crypto = require('crypto');

// ---------------------------------------------------------------------------
// Helper: find or create the household for the current user (owner)
// ---------------------------------------------------------------------------
const getOrCreateHousehold = async (userId, userName) => {
    // Check if user already has a household (as owner OR member)
    let household = await prisma.household.findFirst({
        where: {
            OR: [
                { ownerId: userId },
                { members: { some: { userId, status: 'active' } } },
            ],
        },
        include: {
            members: true,
            sharedExpenses: true,
        },
    });

    if (!household) {
        // Create a new household with this user as owner
        const token = crypto.randomBytes(16).toString('hex');
        household = await prisma.household.create({
            data: {
                name: `${userName}'s Household`,
                ownerId: userId,
                members: {
                    create: {
                        inviteEmail: '', // will be filled by user profile
                        inviteToken: token,
                        status: 'active',
                        role: 'owner',
                        userId,
                        joinedAt: new Date(),
                    },
                },
            },
            include: {
                members: true,
                sharedExpenses: true,
            },
        });
    }

    return household;
};

// ---------------------------------------------------------------------------
// @route GET /api/household/members
// Returns the household and all its members (enriched with user data)
// ---------------------------------------------------------------------------
const getHouseholdMembers = async (req, res) => {
    try {
        const userId = req.user.userId;
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });

        const household = await getOrCreateHousehold(userId, user.name);

        // Enrich members with user profile data where available
        const enrichedMembers = await Promise.all(
            household.members.map(async (member) => {
                if (member.userId) {
                    const u = await prisma.user.findUnique({
                        where: { id: member.userId },
                        select: { name: true, email: true },
                    });
                    return { ...member, name: u?.name || 'Unknown', email: u?.email || member.inviteEmail };
                }
                return { ...member, name: null, email: member.inviteEmail };
            })
        );

        // Fetch shared goals (goals marked as shared via metadata field — we use a JSON approach)
        const goals = await prisma.goal.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });

        return res.json({
            success: true,
            data: {
                household: {
                    id: household.id,
                    name: household.name,
                    ownerId: household.ownerId,
                    createdAt: household.createdAt,
                },
                members: enrichedMembers,
                sharedExpenses: household.sharedExpenses,
                goals,
                currentUserId: userId,
            },
        });
    } catch (err) {
        console.error('[getHouseholdMembers]', err);
        return res.status(500).json({ success: false, message: 'Failed to fetch household data.' });
    }
};

// ---------------------------------------------------------------------------
// @route POST /api/household/invite
// Body: { email }
// Sends an invite (creates a pending HouseholdMember record)
// ---------------------------------------------------------------------------
const inviteMember = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { email } = req.body;

        if (!email || !email.includes('@')) {
            return res.status(400).json({ success: false, message: 'A valid email address is required.' });
        }

        const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
        const household = await getOrCreateHousehold(userId, user.name);

        // Only owner can invite
        if (household.ownerId !== userId) {
            return res.status(403).json({ success: false, message: 'Only the household owner can send invites.' });
        }

        // Limit: max 4 members (owner + 3 guests)
        const activeCount = household.members.filter((m) => m.status === 'active').length;
        const pendingCount = household.members.filter((m) => m.status === 'pending').length;
        if (activeCount + pendingCount >= 4) {
            return res.status(400).json({ success: false, message: 'A household can have at most 4 members.' });
        }

        // Check duplicate
        const alreadyInvited = household.members.some(
            (m) => m.inviteEmail.toLowerCase() === email.toLowerCase()
        );
        if (alreadyInvited) {
            return res.status(400).json({ success: false, message: 'This email has already been invited.' });
        }

        // Check if email matches an existing user
        const existingUser = await prisma.user.findUnique({ where: { email } });

        const token = crypto.randomBytes(24).toString('hex');
        const newMember = await prisma.householdMember.create({
            data: {
                householdId: household.id,
                inviteEmail: email,
                inviteToken: token,
                status: 'pending',
                role: 'member',
                userId: existingUser?.id ?? null,
            },
        });

        // In production, you'd send an email here with the invite link.
        // For now we return the token so the frontend can simulate the flow.
        return res.json({
            success: true,
            message: `Invite sent to ${email}.`,
            data: { ...newMember, inviteLink: `${process.env.FRONTEND_URL}/join-household?token=${token}` },
        });
    } catch (err) {
        console.error('[inviteMember]', err);
        return res.status(500).json({ success: false, message: 'Failed to send invite.' });
    }
};

// ---------------------------------------------------------------------------
// @route DELETE /api/household/members/:memberId
// Remove a member (owner only, cannot remove self)
// ---------------------------------------------------------------------------
const removeMember = async (req, res) => {
    try {
        const userId = req.user.userId;
        const memberId = parseInt(req.params.memberId);

        const member = await prisma.householdMember.findUnique({ where: { id: memberId } });
        if (!member) return res.status(404).json({ success: false, message: 'Member not found.' });

        const household = await prisma.household.findUnique({ where: { id: member.householdId } });
        if (household.ownerId !== userId) {
            return res.status(403).json({ success: false, message: 'Only the household owner can remove members.' });
        }
        if (member.userId === userId) {
            return res.status(400).json({ success: false, message: 'You cannot remove yourself from the household.' });
        }

        await prisma.householdMember.delete({ where: { id: memberId } });
        return res.json({ success: true, message: 'Member removed.' });
    } catch (err) {
        console.error('[removeMember]', err);
        return res.status(500).json({ success: false, message: 'Failed to remove member.' });
    }
};

// ---------------------------------------------------------------------------
// @route PATCH /api/household/goals/:id/sharing
// Body: { isShared: boolean }
// Toggles sharing on a goal (we store sharing state in the goal's icon field as a prefix trick,
// but since we want it clean we'll store it in a metadata JSON blob that doesn't affect the schema)
// Since the schema has no "isShared" column on Goal, we repurpose the icon field with a prefix "__shared__"
// to track sharing without a migration — a clean migration can add isShared later.
// ---------------------------------------------------------------------------
const updateGoalSharing = async (req, res) => {
    try {
        const userId = req.user.userId;
        const goalId = parseInt(req.params.id);
        const { isShared } = req.body;

        const goal = await prisma.goal.findFirst({ where: { id: goalId, userId } });
        if (!goal) return res.status(404).json({ success: false, message: 'Goal not found.' });

        // Encode sharing state in the icon field:
        // icon = "__shared__<original_icon>" when shared, otherwise just <original_icon>
        let currentIcon = goal.icon || '';
        if (currentIcon.startsWith('__shared__')) {
            currentIcon = currentIcon.replace('__shared__', '');
        }
        const newIcon = isShared ? `__shared__${currentIcon}` : currentIcon;

        const updated = await prisma.goal.update({
            where: { id: goalId },
            data: { icon: newIcon },
        });

        return res.json({ success: true, data: { ...updated, isShared } });
    } catch (err) {
        console.error('[updateGoalSharing]', err);
        return res.status(500).json({ success: false, message: 'Failed to update goal sharing.' });
    }
};

// ---------------------------------------------------------------------------
// @route GET /api/household/expenses
// Returns all shared expenses for this user's household
// ---------------------------------------------------------------------------
const getSharedExpenses = async (req, res) => {
    try {
        const userId = req.user.userId;
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
        const household = await getOrCreateHousehold(userId, user.name);

        return res.json({ success: true, data: household.sharedExpenses });
    } catch (err) {
        console.error('[getSharedExpenses]', err);
        return res.status(500).json({ success: false, message: 'Failed to fetch shared expenses.' });
    }
};

// ---------------------------------------------------------------------------
// @route POST /api/household/expenses
// Body: { name, amount, category, frequency, splitConfig }
// ---------------------------------------------------------------------------
const createSharedExpense = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { name, amount, category, frequency, splitConfig } = req.body;

        if (!name || !amount) {
            return res.status(400).json({ success: false, message: 'Name and amount are required.' });
        }

        const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
        const household = await getOrCreateHousehold(userId, user.name);

        const expense = await prisma.sharedExpense.create({
            data: {
                householdId: household.id,
                name,
                amount: parseFloat(amount),
                category: category || 'Housing & Rent',
                frequency: frequency || 'monthly',
                isShared: true,
                splitConfig: splitConfig || {},
            },
        });

        return res.json({ success: true, data: expense });
    } catch (err) {
        console.error('[createSharedExpense]', err);
        return res.status(500).json({ success: false, message: 'Failed to create shared expense.' });
    }
};

// ---------------------------------------------------------------------------
// @route PATCH /api/household/expenses/:id/split
// Body: { splitConfig, isShared, name, amount, category, frequency }
// ---------------------------------------------------------------------------
const updateExpenseSplit = async (req, res) => {
    try {
        const userId = req.user.userId;
        const expenseId = parseInt(req.params.id);
        const { splitConfig, isShared, name, amount, category, frequency } = req.body;

        const expense = await prisma.sharedExpense.findUnique({ where: { id: expenseId } });
        if (!expense) return res.status(404).json({ success: false, message: 'Expense not found.' });

        const household = await prisma.household.findUnique({ where: { id: expense.householdId } });
        if (household.ownerId !== userId) {
            return res.status(403).json({ success: false, message: 'Only the household owner can modify expenses.' });
        }

        const updated = await prisma.sharedExpense.update({
            where: { id: expenseId },
            data: {
                ...(name !== undefined && { name }),
                ...(amount !== undefined && { amount: parseFloat(amount) }),
                ...(category !== undefined && { category }),
                ...(frequency !== undefined && { frequency }),
                ...(isShared !== undefined && { isShared }),
                ...(splitConfig !== undefined && { splitConfig }),
            },
        });

        return res.json({ success: true, data: updated });
    } catch (err) {
        console.error('[updateExpenseSplit]', err);
        return res.status(500).json({ success: false, message: 'Failed to update expense split.' });
    }
};

// ---------------------------------------------------------------------------
// @route DELETE /api/household/expenses/:id
// ---------------------------------------------------------------------------
const deleteSharedExpense = async (req, res) => {
    try {
        const userId = req.user.userId;
        const expenseId = parseInt(req.params.id);

        const expense = await prisma.sharedExpense.findUnique({ where: { id: expenseId } });
        if (!expense) return res.status(404).json({ success: false, message: 'Expense not found.' });

        const household = await prisma.household.findUnique({ where: { id: expense.householdId } });
        if (household.ownerId !== userId) {
            return res.status(403).json({ success: false, message: 'Only the household owner can delete expenses.' });
        }

        await prisma.sharedExpense.delete({ where: { id: expenseId } });
        return res.json({ success: true, message: 'Expense deleted.' });
    } catch (err) {
        console.error('[deleteSharedExpense]', err);
        return res.status(500).json({ success: false, message: 'Failed to delete expense.' });
    }
};

module.exports = {
    getHouseholdMembers,
    inviteMember,
    removeMember,
    updateGoalSharing,
    getSharedExpenses,
    createSharedExpense,
    updateExpenseSplit,
    deleteSharedExpense,
};
