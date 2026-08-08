const prisma = require('../config/db.js');

// Utility to calculate PMT (Standard EMI)
const calculateEMI = (principal, annualRate, tenureMonths) => {
    const monthlyRate = annualRate / 12 / 100;
    if (monthlyRate === 0) return principal / tenureMonths;
    return principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths) / (Math.pow(1 + monthlyRate, tenureMonths) - 1);
};

// Utility to generate full amortization schedule
const generateSchedule = (principal, annualRate, tenureMonths, startDate, monthlyEmiOverride = null) => {
    const schedule = [];
    const monthlyRate = annualRate / 12 / 100;
    let balance = principal;
    const emi = monthlyEmiOverride || calculateEMI(principal, annualRate, tenureMonths);
    
    let currentDate = new Date(startDate);
    let totalInterest = 0;
    let totalPrincipal = 0;

    for (let month = 1; month <= tenureMonths; month++) {
        const interest = balance * monthlyRate;
        let principalPaid = emi - interest;
        
        // Final month adjustment
        if (month === tenureMonths || balance - principalPaid < 0) {
            principalPaid = balance;
            balance = 0;
        } else {
            balance -= principalPaid;
        }

        totalInterest += interest;
        totalPrincipal += principalPaid;

        schedule.push({
            month,
            date: new Date(currentDate),
            emi: principalPaid + interest,
            principal: principalPaid,
            interest: interest,
            balance: balance > 0 ? balance : 0
        });

        // Increment month
        currentDate.setMonth(currentDate.getMonth() + 1);
        
        if (balance <= 0) break;
    }

    return {
        schedule,
        totalInterest,
        totalPrincipal,
        totalAmount: totalInterest + totalPrincipal
    };
};

// Get current outstanding balance based on schedule and today's date
const getCurrentOutstanding = (schedule) => {
    const today = new Date();
    // Find the latest installment that has a date before or equal to today
    let currentBalance = schedule[0] ? schedule[0].balance + schedule[0].principal : 0; // fallback to starting principal
    
    for (const inst of schedule) {
        if (new Date(inst.date) <= today) {
            currentBalance = inst.balance;
        } else {
            break;
        }
    }
    return currentBalance;
};

// GET /api/loans
const getLoans = async (req, res) => {
    try {
        const loans = await prisma.loan.findMany({
            where: { userId: req.user.userId },
            orderBy: { createdAt: 'desc' }
        });

        let totalMonthlyOutflow = 0;
        let totalOutstanding = 0;

        const loansWithProgress = loans.map(loan => {
            const { schedule } = generateSchedule(
                loan.principalAmount, 
                loan.interestRate, 
                loan.tenureMonths, 
                loan.startDate, 
                loan.emiAmount
            );
            
            const currentBalance = getCurrentOutstanding(schedule);
            const progress = ((loan.principalAmount - currentBalance) / loan.principalAmount) * 100;

            totalMonthlyOutflow += loan.emiAmount;
            totalOutstanding += currentBalance;

            return {
                ...loan,
                currentBalance,
                progress: Math.max(0, Math.min(100, progress)),
                nextDueDate: schedule.find(s => new Date(s.date) > new Date())?.date || null
            };
        });

        res.json({
            success: true,
            data: loansWithProgress,
            summary: {
                totalMonthlyOutflow,
                totalOutstanding
            }
        });
    } catch (error) {
        console.error('Get loans error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch loans' });
    }
};

// GET /api/loans/:id
const getLoan = async (req, res) => {
    try {
        const loan = await prisma.loan.findUnique({
            where: {
                id: Number(req.params.id),
                userId: req.user.userId
            }
        });

        if (!loan) {
            return res.status(404).json({ success: false, message: 'Loan not found' });
        }

        const { schedule, totalInterest, totalPrincipal } = generateSchedule(
            loan.principalAmount, 
            loan.interestRate, 
            loan.tenureMonths, 
            loan.startDate, 
            loan.emiAmount
        );

        res.json({
            success: true,
            data: {
                ...loan,
                currentBalance: getCurrentOutstanding(schedule),
                schedule,
                totalInterest,
                totalPrincipal
            }
        });
    } catch (error) {
        console.error('Get loan error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch loan details' });
    }
};

// POST /api/loans
const createLoan = async (req, res) => {
    try {
        const { lenderName, loanType, principalAmount, interestRate, tenureMonths, startDate } = req.body;

        const principal = parseFloat(principalAmount);
        const rate = parseFloat(interestRate);
        const tenure = parseInt(tenureMonths, 10);
        
        const emiAmount = calculateEMI(principal, rate, tenure);

        const loan = await prisma.loan.create({
            data: {
                lenderName,
                loanType,
                principalAmount: principal,
                interestRate: rate,
                tenureMonths: tenure,
                startDate: new Date(startDate),
                emiAmount,
                userId: req.user.userId
            }
        });

        res.status(201).json({ success: true, data: loan });
    } catch (error) {
        console.error('Create loan error:', error);
        res.status(500).json({ success: false, message: 'Failed to create loan' });
    }
};

// POST /api/loans/:id/simulate-prepayment
const simulatePrepayment = async (req, res) => {
    try {
        const { lumpSumAmount } = req.body;
        const lumpSum = parseFloat(lumpSumAmount);
        
        if (isNaN(lumpSum) || lumpSum <= 0) {
            return res.status(400).json({ success: false, message: 'Invalid lump sum amount' });
        }

        const loan = await prisma.loan.findUnique({
            where: {
                id: Number(req.params.id),
                userId: req.user.userId
            }
        });

        if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });

        const { schedule: originalSchedule, totalInterest: originalTotalInterest } = generateSchedule(
            loan.principalAmount, 
            loan.interestRate, 
            loan.tenureMonths, 
            loan.startDate, 
            loan.emiAmount
        );

        // Find current outstanding
        const currentBalance = getCurrentOutstanding(originalSchedule);
        if (currentBalance <= 0) {
            return res.status(400).json({ success: false, message: 'Loan is already fully paid.' });
        }

        // Apply lump sum to current balance
        const newBalance = Math.max(0, currentBalance - lumpSum);
        
        // Generate new schedule from today with the remaining balance and same EMI
        // To find remaining months, we project forward.
        const { schedule: simulatedSchedule, totalInterest: simulatedRemainingInterest } = generateSchedule(
            newBalance,
            loan.interestRate,
            loan.tenureMonths, // Max possible remaining, will break early
            new Date(),
            loan.emiAmount
        );

        // Calculate interest already paid up to today
        let interestPaidToDate = 0;
        const today = new Date();
        for (const inst of originalSchedule) {
            if (new Date(inst.date) <= today) {
                interestPaidToDate += inst.interest;
            } else {
                break;
            }
        }

        const newTotalInterest = interestPaidToDate + simulatedRemainingInterest;
        const interestSaved = originalTotalInterest - newTotalInterest;
        const originalRemainingMonths = originalSchedule.filter(s => new Date(s.date) > today).length;
        const newRemainingMonths = simulatedSchedule.length;
        const monthsSaved = Math.max(0, originalRemainingMonths - newRemainingMonths);

        res.json({
            success: true,
            data: {
                originalTotalInterest,
                newTotalInterest,
                interestSaved,
                originalRemainingMonths,
                newRemainingMonths,
                monthsSaved
            }
        });
    } catch (error) {
        console.error('Simulate prepayment error:', error);
        res.status(500).json({ success: false, message: 'Simulation failed' });
    }
};

// GET /api/loans/:id/linked-transactions
const getLinkedTransactions = async (req, res) => {
    try {
        const transactions = await prisma.transaction.findMany({
            where: {
                loanId: Number(req.params.id),
                userId: req.user.userId
            },
            orderBy: { date: 'desc' }
        });

        res.json({ success: true, data: transactions });
    } catch (error) {
        console.error('Get linked transactions error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch linked transactions' });
    }
};

module.exports = {
    getLoans,
    getLoan,
    createLoan,
    simulatePrepayment,
    getLinkedTransactions
};
