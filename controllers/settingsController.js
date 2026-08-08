const prisma = require('../config/db.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { DEFAULT_CATEGORIES } = require('./transactionController.js');

// ---------------------------------------------------------------------------
// @route GET /api/settings/profile
// Returns user profile + preferences (stored in a simple JSON column via userMeta)
// Since the schema has no preferences column we encode them in a best-effort way,
// reading from the user record directly and supplementing with sensible defaults.
// ---------------------------------------------------------------------------
const getProfile = async (req, res) => {
    try {
        const userId = req.user.userId;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, name: true, email: true, createdAt: true },
        });

        if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

        return res.json({
            success: true,
            data: {
                ...user,
                // Default preferences (would be stored in a JSON prefs column in production)
                preferences: {
                    currency: 'INR',
                    incomeType: 'salaried',
                    notifications: {
                        weeklyDigest: true,
                        monthlyStatement: true,
                        budgetAlerts: true,
                        goalMilestones: true,
                        unusualActivity: true,
                        pushEnabled: false,
                    },
                },
            },
        });
    } catch (err) {
        console.error('[getProfile]', err);
        return res.status(500).json({ success: false, message: 'Failed to fetch profile.' });
    }
};

// ---------------------------------------------------------------------------
// @route PATCH /api/settings/profile
// Updates user name (email is immutable after signup for now)
// ---------------------------------------------------------------------------
const updateProfile = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { name } = req.body;

        if (!name || name.trim().length < 2) {
            return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
        }

        const updated = await prisma.user.update({
            where: { id: userId },
            data: { name: name.trim() },
            select: { id: true, name: true, email: true },
        });

        // Also update the user in localStorage-stored JWT by issuing a refreshed token
        const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

        return res.json({ success: true, data: updated, token });
    } catch (err) {
        console.error('[updateProfile]', err);
        return res.status(500).json({ success: false, message: 'Failed to update profile.' });
    }
};

// ---------------------------------------------------------------------------
// @route POST /api/settings/security/change-password
// ---------------------------------------------------------------------------
const changePassword = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'Both current and new passwords are required.' });
        }
        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, message: 'New password must be at least 8 characters.' });
        }

        const user = await prisma.user.findUnique({ where: { id: userId } });
        const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isValid) {
            return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(newPassword, salt);
        await prisma.user.update({ where: { id: userId }, data: { passwordHash } });

        return res.json({ success: true, message: 'Password changed successfully.' });
    } catch (err) {
        console.error('[changePassword]', err);
        return res.status(500).json({ success: false, message: 'Failed to change password.' });
    }
};

// ---------------------------------------------------------------------------
// @route GET /api/settings/privacy/export
// Exports all user data as JSON (DPDP / GDPR data portability)
// ---------------------------------------------------------------------------
const exportData = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [user, transactions, goals, goalContributions, loans, assets, categories, snapshots] =
            await Promise.all([
                prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, createdAt: true } }),
                prisma.transaction.findMany({ where: { userId } }),
                prisma.goal.findMany({ where: { userId } }),
                prisma.goalContribution.findMany({ where: { goal: { userId } } }),
                prisma.loan.findMany({ where: { userId } }),
                prisma.asset.findMany({ where: { userId } }),
                prisma.category.findMany({ where: { userId } }),
                prisma.netWorthSnapshot.findMany({ where: { userId } }),
            ]);

        const exportPayload = {
            exportedAt: new Date().toISOString(),
            exportedFor: user,
            data: { transactions, goals, goalContributions, loans, assets, customCategories: categories, networthSnapshots: snapshots },
            notice: 'This export contains all personal financial data held by Ledgerly on your behalf, pursuant to DPDP Act 2023 (India) and GDPR Article 20.',
        };

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="ledgerly_data_export_${userId}_${Date.now()}.json"`);
        return res.send(JSON.stringify(exportPayload, null, 2));
    } catch (err) {
        console.error('[exportData]', err);
        return res.status(500).json({ success: false, message: 'Failed to export data.' });
    }
};

// ---------------------------------------------------------------------------
// @route DELETE /api/settings/privacy/delete-account
// Body: { password } — requires confirmation
// Real cascading delete (Prisma onDelete: Cascade handles child rows)
// ---------------------------------------------------------------------------
const deleteAccount = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({ success: false, message: 'Password confirmation is required.' });
        }

        const user = await prisma.user.findUnique({ where: { id: userId } });
        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
            return res.status(401).json({ success: false, message: 'Password is incorrect. Account not deleted.' });
        }

        // Cascade delete: Prisma schema has onDelete: Cascade on all child relations
        await prisma.user.delete({ where: { id: userId } });

        return res.json({ success: true, message: 'Account and all associated data permanently deleted.' });
    } catch (err) {
        console.error('[deleteAccount]', err);
        return res.status(500).json({ success: false, message: 'Failed to delete account.' });
    }
};

// ---------------------------------------------------------------------------
// @route GET /api/settings/categories
// Returns all custom categories + default categories list
// ---------------------------------------------------------------------------
const getSettingsCategories = async (req, res) => {
    try {
        const userId = req.user.userId;
        const customCategories = await prisma.category.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });

        return res.json({
            success: true,
            data: {
                defaults: DEFAULT_CATEGORIES,
                custom: customCategories,
            },
        });
    } catch (err) {
        console.error('[getSettingsCategories]', err);
        return res.status(500).json({ success: false, message: 'Failed to fetch categories.' });
    }
};

// ---------------------------------------------------------------------------
// @route DELETE /api/settings/categories/:id
// Deletes a custom category; re-assigns affected transactions to "Uncategorized"
// ---------------------------------------------------------------------------
const deleteCategory = async (req, res) => {
    try {
        const userId = req.user.userId;
        const catId = parseInt(req.params.id);

        const cat = await prisma.category.findFirst({ where: { id: catId, userId } });
        if (!cat) return res.status(404).json({ success: false, message: 'Category not found.' });

        // Re-assign transactions with this category to "Uncategorized"
        await prisma.transaction.updateMany({
            where: { userId, category: cat.name },
            data: { category: 'Uncategorized' },
        });

        await prisma.category.delete({ where: { id: catId } });
        return res.json({ success: true, message: `Category "${cat.name}" deleted. Transactions reassigned to Uncategorized.` });
    } catch (err) {
        console.error('[deleteCategory]', err);
        return res.status(500).json({ success: false, message: 'Failed to delete category.' });
    }
};

// ---------------------------------------------------------------------------
// @route GET /api/settings/categories/merchant-rules
// Returns merchant → category mappings learned by the system from confirmed transactions
// ---------------------------------------------------------------------------
const getMerchantRules = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Derive merchant rules from confirmed transactions: most-frequent category per merchant
        const transactions = await prisma.transaction.findMany({
            where: { userId, status: 'confirmed', merchant: { not: null } },
            select: { merchant: true, category: true },
        });

        const merchantMap = {};
        transactions.forEach(({ merchant, category }) => {
            if (!merchantMap[merchant]) merchantMap[merchant] = {};
            merchantMap[merchant][category] = (merchantMap[merchant][category] || 0) + 1;
        });

        const rules = Object.entries(merchantMap).map(([merchant, catCounts]) => {
            const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0];
            return {
                merchant,
                category: topCategory[0],
                confidence: Math.round((topCategory[1] / Object.values(catCounts).reduce((s, v) => s + v, 0)) * 100),
                transactionCount: Object.values(catCounts).reduce((s, v) => s + v, 0),
            };
        }).sort((a, b) => b.transactionCount - a.transactionCount);

        return res.json({ success: true, data: rules });
    } catch (err) {
        console.error('[getMerchantRules]', err);
        return res.status(500).json({ success: false, message: 'Failed to fetch merchant rules.' });
    }
};

// ---------------------------------------------------------------------------
// @route DELETE /api/settings/categories/merchant-rules/:merchant
// "Forget" a merchant rule by resetting all its transactions to Uncategorized
// ---------------------------------------------------------------------------
const deleteMerchantRule = async (req, res) => {
    try {
        const userId = req.user.userId;
        const merchant = decodeURIComponent(req.params.merchant);

        await prisma.transaction.updateMany({
            where: { userId, merchant, status: 'confirmed' },
            data: { category: 'Uncategorized' },
        });

        return res.json({ success: true, message: `Merchant rule for "${merchant}" cleared.` });
    } catch (err) {
        console.error('[deleteMerchantRule]', err);
        return res.status(500).json({ success: false, message: 'Failed to delete merchant rule.' });
    }
};

module.exports = {
    getProfile,
    updateProfile,
    changePassword,
    exportData,
    deleteAccount,
    getSettingsCategories,
    deleteCategory,
    getMerchantRules,
    deleteMerchantRule,
};
