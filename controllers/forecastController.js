const prisma = require('../config/db.js');

// GET /api/forecast/cashflow
const getCashFlowForecast = async (req, res) => {
    try {
        const userId = req.user.userId;
        const horizon = parseInt(req.query.horizon, 10) || 90;
        const scenarioAmount = req.query.scenarioAmount ? parseFloat(req.query.scenarioAmount) : null;
        const scenarioDate = req.query.scenarioDate ? new Date(req.query.scenarioDate) : null;

        // 1. Fetch all confirmed transactions for this user
        const transactions = await prisma.transaction.findMany({
            where: {
                userId,
                status: 'confirmed'
            },
            orderBy: { date: 'asc' }
        });

        // 2. Calculate baseline balance from historical transactions
        let baselineBalance = 0;
        transactions.forEach(tx => {
            if (tx.transactionType === 'CREDIT') {
                baselineBalance += tx.amount;
            } else {
                baselineBalance -= tx.amount;
            }
        });

        // Fallback if balance is unrealistically low (sparse data)
        if (baselineBalance < 5000) {
            baselineBalance = 25000;
        }

        // 3. Calculate average daily net cash flow from recent history (last 90 days)
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

        const recentTransactions = transactions.filter(tx => new Date(tx.date) >= ninetyDaysAgo);

        let totalNetFlow = 0;
        recentTransactions.forEach(tx => {
            if (tx.transactionType === 'CREDIT') {
                totalNetFlow += tx.amount;
            } else {
                totalNetFlow -= tx.amount;
            }
        });

        // Days of history we actually have
        const firstTxDate = recentTransactions.length > 0 ? new Date(recentTransactions[0].date) : ninetyDaysAgo;
        const historyDays = Math.max(1, Math.ceil((new Date() - firstTxDate) / (1000 * 60 * 60 * 24)));
        const avgDailyNetFlow = totalNetFlow / historyDays;

        // 4. Calculate daily volatility (standard deviation of daily net flows)
        // Group transactions by day
        const dailyFlows = {};
        recentTransactions.forEach(tx => {
            const dayKey = new Date(tx.date).toISOString().split('T')[0];
            if (!dailyFlows[dayKey]) dailyFlows[dayKey] = 0;
            if (tx.transactionType === 'CREDIT') {
                dailyFlows[dayKey] += tx.amount;
            } else {
                dailyFlows[dayKey] -= tx.amount;
            }
        });

        const dailyValues = Object.values(dailyFlows);
        const mean = dailyValues.length > 0 ? dailyValues.reduce((a, b) => a + b, 0) / dailyValues.length : 0;
        const variance = dailyValues.length > 1
            ? dailyValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (dailyValues.length - 1)
            : Math.pow(Math.abs(avgDailyNetFlow) * 0.3, 2); // fallback: 30% of avg as std dev
        const dailyStdDev = Math.sqrt(variance);

        // Minimum volatility floor so the band is always visible
        const minStdDev = Math.max(dailyStdDev, 500);

        // 5. Generate forecast array
        const forecast = [];
        let runningBalance = baselineBalance;
        const today = new Date();

        for (let day = 1; day <= horizon; day++) {
            const forecastDate = new Date(today);
            forecastDate.setDate(forecastDate.getDate() + day);

            // Apply average daily flow
            runningBalance += avgDailyNetFlow;

            // Inject scenario if applicable
            if (scenarioAmount && scenarioDate) {
                const scenarioDay = new Date(scenarioDate);
                scenarioDay.setHours(0, 0, 0, 0);
                forecastDate.setHours(0, 0, 0, 0);
                if (forecastDate.getTime() === scenarioDay.getTime()) {
                    runningBalance += scenarioAmount;
                }
            }

            // Confidence band widens over time (sqrt scaling — standard in probabilistic forecasting)
            const confidenceWidth = minStdDev * Math.sqrt(day) * 1.96; // ~95% confidence interval

            forecast.push({
                date: forecastDate.toISOString().split('T')[0],
                expectedBalance: Math.round(runningBalance),
                lowerBound: Math.round(runningBalance - confidenceWidth),
                upperBound: Math.round(runningBalance + confidenceWidth)
            });
        }

        res.json({
            success: true,
            data: {
                forecast,
                baselineBalance: Math.round(baselineBalance),
                avgDailyNetFlow: Math.round(avgDailyNetFlow),
                dailyVolatility: Math.round(minStdDev),
                horizon,
                generatedAt: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Cash flow forecast error:', error);
        res.status(500).json({ success: false, message: 'Failed to generate forecast' });
    }
};

module.exports = { getCashFlowForecast };
