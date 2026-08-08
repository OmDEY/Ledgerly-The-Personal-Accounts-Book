const prisma = require('../config/db.js');

// ---------------------------------------------------------------------------
// Helper: Format currency (INR)
// ---------------------------------------------------------------------------
const formatINR = (amount) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

// ---------------------------------------------------------------------------
// Helper: Build monthly summary from transactions
// ---------------------------------------------------------------------------
const buildMonthlySummary = (transactions) => {
    let totalIncome = 0;
    let totalExpenses = 0;
    const categoryBreakdown = {};
    const merchantBreakdown = {};

    transactions.forEach((tx) => {
        if (tx.transactionType === 'CREDIT') {
            totalIncome += tx.amount;
        } else {
            totalExpenses += tx.amount;
            // Category breakdown
            const cat = tx.category || 'Uncategorized';
            categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + tx.amount;
            // Merchant breakdown
            if (tx.merchant) {
                merchantBreakdown[tx.merchant] = (merchantBreakdown[tx.merchant] || 0) + tx.amount;
            }
        }
    });

    return {
        totalIncome,
        totalExpenses,
        netSavings: totalIncome - totalExpenses,
        transactionCount: transactions.length,
        categoryBreakdown: Object.entries(categoryBreakdown)
            .map(([category, amount]) => ({ category, amount }))
            .sort((a, b) => b.amount - a.amount),
        merchantBreakdown: Object.entries(merchantBreakdown)
            .map(([merchant, amount]) => ({ merchant, amount }))
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 10),
    };
};

// ---------------------------------------------------------------------------
// @route GET /api/statements
// Returns auto-generated monthly statement metadata for all months user has data
// ---------------------------------------------------------------------------
const getStatements = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Fetch all confirmed transactions
        const transactions = await prisma.transaction.findMany({
            where: { userId, status: 'confirmed' },
            orderBy: { date: 'asc' },
        });

        if (transactions.length === 0) {
            return res.json({ success: true, data: [] });
        }

        // Group by year-month
        const months = {};
        transactions.forEach((tx) => {
            const d = new Date(tx.date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (!months[key]) months[key] = [];
            months[key].push(tx);
        });

        // Build statement list (most recent first)
        const statements = Object.entries(months)
            .map(([key, txns]) => {
                const [year, month] = key.split('-');
                const summary = buildMonthlySummary(txns);
                const monthName = new Date(parseInt(year), parseInt(month) - 1, 1)
                    .toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

                return {
                    id: key,
                    period: key,
                    monthName,
                    year: parseInt(year),
                    month: parseInt(month),
                    ...summary,
                    generatedAt: new Date().toISOString(),
                };
            })
            .sort((a, b) => b.period.localeCompare(a.period));

        return res.json({ success: true, data: statements });
    } catch (err) {
        console.error('[getStatements]', err);
        return res.status(500).json({ success: false, message: 'Failed to fetch statements.' });
    }
};

// ---------------------------------------------------------------------------
// @route GET /api/statements/:id/download
// Returns full statement data for a given month (id = "YYYY-MM")
// ---------------------------------------------------------------------------
const downloadStatement = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { id } = req.params; // "YYYY-MM"

        const [year, month] = id.split('-').map(Number);
        if (!year || !month) {
            return res.status(400).json({ success: false, message: 'Invalid statement ID.' });
        }

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);

        const transactions = await prisma.transaction.findMany({
            where: {
                userId,
                status: 'confirmed',
                date: { gte: startDate, lte: endDate },
            },
            orderBy: { date: 'asc' },
        });

        const summary = buildMonthlySummary(transactions);
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });

        // Build CSV
        const csvLines = [
            `Ledgerly Monthly Statement — ${new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`,
            `Generated for: ${user.name} <${user.email}>`,
            ``,
            `SUMMARY`,
            `Total Income,${summary.totalIncome.toFixed(2)}`,
            `Total Expenses,${summary.totalExpenses.toFixed(2)}`,
            `Net Savings,${summary.netSavings.toFixed(2)}`,
            `Transaction Count,${summary.transactionCount}`,
            ``,
            `TRANSACTIONS`,
            `Date,Type,Amount,Category,Merchant,Account,Description`,
            ...transactions.map(
                (tx) =>
                    `${new Date(tx.date).toLocaleDateString('en-IN')},${tx.transactionType},${tx.amount.toFixed(2)},${tx.category || ''},${tx.merchant || ''},${tx.account || ''},${tx.description || ''}`
            ),
        ];

        const csv = csvLines.join('\n');
        const filename = `ledgerly_statement_${id}.csv`;

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(csv);
    } catch (err) {
        console.error('[downloadStatement]', err);
        return res.status(500).json({ success: false, message: 'Failed to generate statement.' });
    }
};

// ---------------------------------------------------------------------------
// @route POST /api/reports/custom
// Body: { startDate, endDate, groupBy: "category" | "merchant" }
// Returns a custom report for any date range
// ---------------------------------------------------------------------------
const generateCustomReport = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { startDate, endDate, groupBy = 'category' } = req.body;

        if (!startDate || !endDate) {
            return res.status(400).json({ success: false, message: 'startDate and endDate are required.' });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({ success: false, message: 'Invalid date format.' });
        }

        const transactions = await prisma.transaction.findMany({
            where: {
                userId,
                status: 'confirmed',
                date: { gte: start, lte: end },
            },
            orderBy: { date: 'asc' },
        });

        const summary = buildMonthlySummary(transactions);

        // Build a more detailed daily trend
        const dailyTrend = {};
        transactions.forEach((tx) => {
            const day = new Date(tx.date).toISOString().split('T')[0];
            if (!dailyTrend[day]) dailyTrend[day] = { income: 0, expense: 0 };
            if (tx.transactionType === 'CREDIT') dailyTrend[day].income += tx.amount;
            else dailyTrend[day].expense += tx.amount;
        });

        const dailyData = Object.entries(dailyTrend)
            .map(([date, { income, expense }]) => ({ date, income, expense, net: income - expense }))
            .sort((a, b) => a.date.localeCompare(b.date));

        const breakdown =
            groupBy === 'merchant' ? summary.merchantBreakdown : summary.categoryBreakdown;

        return res.json({
            success: true,
            data: {
                startDate: start.toISOString(),
                endDate: end.toISOString(),
                groupBy,
                summary: {
                    totalIncome: summary.totalIncome,
                    totalExpenses: summary.totalExpenses,
                    netSavings: summary.netSavings,
                    transactionCount: summary.transactionCount,
                },
                breakdown,
                dailyData,
                transactions: transactions.slice(0, 200), // cap for performance
            },
        });
    } catch (err) {
        console.error('[generateCustomReport]', err);
        return res.status(500).json({ success: false, message: 'Failed to generate report.' });
    }
};

module.exports = { getStatements, downloadStatement, generateCustomReport };
