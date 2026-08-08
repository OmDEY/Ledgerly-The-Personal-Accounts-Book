const prisma = require('../config/db.js');

// Utility to calculate current liabilities from loans
const calculateTotalLiabilities = async (userId) => {
    const loans = await prisma.loan.findMany({
        where: { userId }
    });

    // Simple calculation: sum of principal - we should ideally calculate amortization to today,
    // but for simplicity in this aggregated function, we can just use the same logic or a basic sum
    let totalOutstanding = 0;
    const today = new Date();

    loans.forEach(loan => {
        // basic standard EMI schedule generator just to get current balance
        const monthlyRate = loan.interestRate / 12 / 100;
        const emi = loan.emiAmount;
        let balance = loan.principalAmount;
        let currentDate = new Date(loan.startDate);
        
        for (let month = 1; month <= loan.tenureMonths; month++) {
            if (currentDate > today) break;
            const interest = balance * monthlyRate;
            const principalPaid = emi - interest;
            balance -= principalPaid;
            currentDate.setMonth(currentDate.getMonth() + 1);
            if (balance <= 0) break;
        }
        
        totalOutstanding += Math.max(0, balance);
    });

    return totalOutstanding;
};

// Utility to calculate auto-tracked bank balance from transactions
const calculateBankBalance = async (userId) => {
    const transactions = await prisma.transaction.findMany({
        where: { userId, status: 'confirmed' }
    });

    let balance = 0;
    transactions.forEach(tx => {
        if (tx.transactionType === 'CREDIT') balance += tx.amount;
        else balance -= tx.amount;
    });

    return balance;
};

// GET /api/networth/assets
const getAssets = async (req, res) => {
    try {
        const userId = req.user.userId;

        // Fetch manual assets
        const manualAssets = await prisma.asset.findMany({
            where: { userId },
            orderBy: { value: 'desc' }
        });

        // Calculate auto bank balance
        const bankBalance = await calculateBankBalance(userId);
        
        const allAssets = [...manualAssets];
        if (bankBalance !== 0 || manualAssets.length === 0) {
            allAssets.push({
                id: 'auto-bank',
                name: 'Auto-Tracked Bank Balance',
                type: 'Bank',
                value: bankBalance,
                isAuto: true
            });
        }

        const totalAssets = allAssets.reduce((sum, asset) => sum + asset.value, 0);
        const totalLiabilities = await calculateTotalLiabilities(userId);
        const netWorth = totalAssets - totalLiabilities;

        res.json({
            success: true,
            data: {
                assets: allAssets,
                totalAssets,
                totalLiabilities,
                netWorth
            }
        });
    } catch (error) {
        console.error('Get assets error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch assets' });
    }
};

// POST /api/networth/assets
const createAsset = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { name, type, value } = req.body;

        const asset = await prisma.asset.create({
            data: {
                name,
                type,
                value: parseFloat(value),
                userId
            }
        });

        res.status(201).json({ success: true, data: asset });
    } catch (error) {
        console.error('Create asset error:', error);
        res.status(500).json({ success: false, message: 'Failed to create asset' });
    }
};

// GET /api/networth/history
const getHistory = async (req, res) => {
    try {
        const userId = req.user.userId;

        let snapshots = await prisma.netWorthSnapshot.findMany({
            where: { userId },
            orderBy: { date: 'asc' }
        });

        // Generate mock data for existing users if no history exists
        if (snapshots.length === 0) {
            const manualAssets = await prisma.asset.count({ where: { userId } });
            const txCount = await prisma.transaction.count({ where: { userId } });
            const loansCount = await prisma.loan.count({ where: { userId } });

            // If user has some data, generate 6 months of history
            if (manualAssets > 0 || txCount > 0 || loansCount > 0) {
                const currentLiabilities = await calculateTotalLiabilities(userId);
                const bankBalance = await calculateBankBalance(userId);
                
                const assets = await prisma.asset.findMany({ where: { userId } });
                const currentAssets = assets.reduce((sum, a) => sum + a.value, 0) + bankBalance;

                const mockSnapshots = [];
                const today = new Date();

                for (let i = 5; i >= 0; i--) {
                    const d = new Date(today.getFullYear(), today.getMonth() - i, 15);
                    
                    // Simple retro-projection: assume assets grew slightly, liabilities decreased
                    const assetVariance = currentAssets > 0 ? (1 - (i * 0.02)) : 1; // 2% growth per month
                    const liabVariance = currentLiabilities > 0 ? (1 + (i * 0.015)) : 1; // liabilities were 1.5% higher per month ago

                    const totalAssets = currentAssets * assetVariance;
                    const totalLiabilities = currentLiabilities * liabVariance;

                    mockSnapshots.push({
                        date: d,
                        totalAssets: Math.round(totalAssets),
                        totalLiabilities: Math.round(totalLiabilities),
                        netWorth: Math.round(totalAssets - totalLiabilities),
                        userId
                    });
                }

                // Save them
                await prisma.netWorthSnapshot.createMany({
                    data: mockSnapshots
                });

                snapshots = await prisma.netWorthSnapshot.findMany({
                    where: { userId },
                    orderBy: { date: 'asc' }
                });
            } else {
                // Completely new user, just return empty
                snapshots = [];
            }
        }

        res.json({ success: true, data: snapshots });
    } catch (error) {
        console.error('Get net worth history error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch net worth history' });
    }
};

module.exports = {
    getAssets,
    createAsset,
    getHistory
};
