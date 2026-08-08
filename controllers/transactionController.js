const prisma = require('../config/db.js');

// Default built-in categories used worldwide
const DEFAULT_CATEGORIES = [
    'Food & Dining',
    'Groceries',
    'Shopping',
    'Housing & Rent',
    'Utilities',
    'Transportation',
    'Fuel',
    'Entertainment',
    'Health & Medical',
    'Insurance',
    'Education',
    'Personal Care',
    'Clothing',
    'Travel',
    'Gifts & Donations',
    'Bills & Subscriptions',
    'Salary & Income',
    'Freelance',
    'Investments',
    'Dividends',
    'Refunds',
    'Cash Withdrawal',
    'Bank Transfer',
    'EMI / Loan Payment',
    'Taxes',
    'Miscellaneous',
    'Uncategorized',
];

// ------------------------------------
// @route   GET /api/transactions
// Paginated, filterable list of confirmed transactions
// ------------------------------------
const getTransactions = async (req, res) => {
    try {
        const userId = req.user.userId;
        const {
            page = 1,
            limit = 20,
            startDate,
            endDate,
            category,
            source,
            direction,    // "CREDIT" or "DEBIT"
            account,
            search,
            sortBy = 'date',
            sortOrder = 'desc',
        } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        // Build where clause
        const where = {
            userId,
            status: 'confirmed',
        };

        if (startDate || endDate) {
            where.date = {};
            if (startDate) where.date.gte = new Date(startDate);
            if (endDate) where.date.lte = new Date(endDate);
        }

        if (category) where.category = category;
        if (source) where.source = source;
        if (direction) where.transactionType = direction;
        if (account) where.account = account;

        if (search) {
            where.OR = [
                { merchant: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
                { category: { contains: search, mode: 'insensitive' } },
            ];
        }

        // Validate sort field
        const allowedSortFields = ['date', 'amount', 'category', 'merchant', 'createdAt'];
        const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'date';
        const orderDir = sortOrder === 'asc' ? 'asc' : 'desc';

        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where,
                skip,
                take,
                orderBy: { [orderField]: orderDir },
            }),
            prisma.transaction.count({ where }),
        ]);

        return res.status(200).json({
            success: true,
            data: transactions,
            pagination: {
                page: parseInt(page),
                limit: take,
                total,
                totalPages: Math.ceil(total / take),
            },
        });
    } catch (error) {
        console.error('Get Transactions Error:', error);
        return res.status(500).json({ success: false, message: 'Server error fetching transactions.' });
    }
};

// ------------------------------------
// @route   GET /api/transactions/review-queue
// Pending review items
// ------------------------------------
const getReviewQueue = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { page = 1, limit = 20 } = req.query;

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        const where = {
            userId,
            status: 'pending_review',
        };

        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where,
                skip,
                take,
                orderBy: { date: 'desc' },
            }),
            prisma.transaction.count({ where }),
        ]);

        return res.status(200).json({
            success: true,
            data: transactions,
            pagination: {
                page: parseInt(page),
                limit: take,
                total,
                totalPages: Math.ceil(total / take),
            },
        });
    } catch (error) {
        console.error('Get Review Queue Error:', error);
        return res.status(500).json({ success: false, message: 'Server error fetching review queue.' });
    }
};

// ------------------------------------
// @route   POST /api/transactions/manual
// Manually add a transaction
// ------------------------------------
const addManualTransaction = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { amount, transactionType, category, merchant, account, description, date, isRecurring } = req.body;

        if (!amount || !transactionType) {
            return res.status(400).json({ success: false, message: 'Amount and transaction type are required.' });
        }

        if (!['CREDIT', 'DEBIT'].includes(transactionType)) {
            return res.status(400).json({ success: false, message: 'Transaction type must be CREDIT or DEBIT.' });
        }

        const transaction = await prisma.transaction.create({
            data: {
                amount: parseFloat(amount),
                transactionType,
                category: category || 'Uncategorized',
                merchant: merchant || null,
                account: account || null,
                description: description || null,
                date: date ? new Date(date) : new Date(),
                isRecurring: isRecurring || false,
                source: 'Manual',
                confidence: 1.0,
                status: 'confirmed',
                userId,
            },
        });

        return res.status(201).json({
            success: true,
            message: 'Transaction added successfully.',
            data: transaction,
        });
    } catch (error) {
        console.error('Add Manual Transaction Error:', error);
        return res.status(500).json({ success: false, message: 'Server error adding transaction.' });
    }
};

// ------------------------------------
// @route   PATCH /api/transactions/:id
// Update a transaction (edit category, approve from review, etc.)
// ------------------------------------
const updateTransaction = async (req, res) => {
    try {
        const userId = req.user.userId;
        const transactionId = parseInt(req.params.id);

        // Verify ownership
        const existing = await prisma.transaction.findFirst({
            where: { id: transactionId, userId },
        });

        if (!existing) {
            return res.status(404).json({ success: false, message: 'Transaction not found.' });
        }

        const allowedFields = [
            'category', 'merchant', 'account', 'description',
            'isRecurring', 'status', 'transactionType', 'amount', 'date',
        ];

        const updateData = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                if (field === 'amount') {
                    updateData[field] = parseFloat(req.body[field]);
                } else if (field === 'date') {
                    updateData[field] = new Date(req.body[field]);
                } else if (field === 'isRecurring') {
                    updateData[field] = Boolean(req.body[field]);
                } else {
                    updateData[field] = req.body[field];
                }
            }
        }

        // When approving from review queue, set confidence to 1 and status to confirmed
        if (req.body.status === 'confirmed' && existing.status === 'pending_review') {
            updateData.confidence = 1.0;
        }

        const transaction = await prisma.transaction.update({
            where: { id: transactionId },
            data: updateData,
        });

        return res.status(200).json({
            success: true,
            message: 'Transaction updated successfully.',
            data: transaction,
        });
    } catch (error) {
        console.error('Update Transaction Error:', error);
        return res.status(500).json({ success: false, message: 'Server error updating transaction.' });
    }
};

// ------------------------------------
// @route   DELETE /api/transactions/:id
// Delete a transaction
// ------------------------------------
const deleteTransaction = async (req, res) => {
    try {
        const userId = req.user.userId;
        const transactionId = parseInt(req.params.id);

        const existing = await prisma.transaction.findFirst({
            where: { id: transactionId, userId },
        });

        if (!existing) {
            return res.status(404).json({ success: false, message: 'Transaction not found.' });
        }

        await prisma.transaction.delete({
            where: { id: transactionId },
        });

        return res.status(200).json({
            success: true,
            message: 'Transaction deleted successfully.',
        });
    } catch (error) {
        console.error('Delete Transaction Error:', error);
        return res.status(500).json({ success: false, message: 'Server error deleting transaction.' });
    }
};

// ------------------------------------
// @route   DELETE /api/transactions/bulk-delete
// Delete multiple transactions
// ------------------------------------
const bulkDelete = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { ids } = req.body;

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, message: 'Transaction IDs array is required.' });
        }

        const result = await prisma.transaction.deleteMany({
            where: {
                id: { in: ids.map(Number) },
                userId,
            },
        });

        return res.status(200).json({
            success: true,
            message: `${result.count} transaction(s) deleted.`,
        });
    } catch (error) {
        console.error('Bulk Delete Error:', error);
        return res.status(500).json({ success: false, message: 'Server error deleting transactions.' });
    }
};

// ------------------------------------
// @route   PATCH /api/transactions/bulk-update
// Bulk re-categorize transactions
// ------------------------------------
const bulkUpdate = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { ids, category, status } = req.body;

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, message: 'Transaction IDs array is required.' });
        }

        const updateData = {};
        if (category) updateData.category = category;
        if (status) updateData.status = status;

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ success: false, message: 'At least one field to update is required.' });
        }

        // Mirror the single-update confidence bump so bulk-approved transactions
        // carry the same audit trail as ones approved individually.
        if (status === 'confirmed') {
            updateData.confidence = 1.0;
        }

        const result = await prisma.transaction.updateMany({
            where: {
                id: { in: ids.map(Number) },
                userId,
                // only flip rows that were actually pending review — don't touch
                // already-confirmed rows if this call also carries a category change
                ...(status === 'confirmed' ? { status: 'pending_review' } : {}),
            },
            data: updateData,
        });

        return res.status(200).json({
            success: true,
            message: `${result.count} transaction(s) updated.`,
        });
    } catch (error) {
        console.error('Bulk Update Error:', error);
        return res.status(500).json({ success: false, message: 'Server error updating transactions.' });
    }
};

// ------------------------------------
// @route   POST /api/transactions/import-csv
// Import transactions from CSV file
// ------------------------------------
const importCSV = async (req, res) => {
    try {
        const userId = req.user.userId;

        if (!req.file) {
            return res.status(400).json({ success: false, message: 'CSV file is required.' });
        }

        const csvContent = req.file.buffer.toString('utf-8');
        const lines = csvContent.split('\n').filter((line) => line.trim());

        if (lines.length < 2) {
            return res.status(400).json({ success: false, message: 'CSV file must have a header row and at least one data row.' });
        }

        // Parse header — flexible column name matching
        const headerLine = lines[0].toLowerCase();
        const headers = headerLine.split(',').map((h) => h.trim().replace(/"/g, ''));

        // Map common header names to our fields
        const colMap = {};
        headers.forEach((h, i) => {
            if (['date', 'transaction date', 'txn date', 'trans date', 'value date'].includes(h)) colMap.date = i;
            else if (['merchant', 'payee', 'vendor', 'name', 'description', 'narration', 'particulars', 'remarks'].includes(h)) colMap.merchant = i;
            else if (['amount', 'value', 'transaction amount', 'txn amount'].includes(h)) colMap.amount = i;
            else if (['category', 'type', 'transaction type'].includes(h)) colMap.category = i;
            else if (['credit', 'credit amount', 'deposit'].includes(h)) colMap.credit = i;
            else if (['debit', 'debit amount', 'withdrawal'].includes(h)) colMap.debit = i;
            else if (['account', 'account name', 'account no'].includes(h)) colMap.account = i;
            else if (['note', 'notes', 'memo'].includes(h)) colMap.description = i;
        });

        if (colMap.amount === undefined && colMap.credit === undefined && colMap.debit === undefined) {
            return res.status(400).json({
                success: false,
                message: 'CSV must have an "Amount", "Credit", or "Debit" column.',
            });
        }

        const transactions = [];
        const errors = [];

        for (let i = 1; i < lines.length; i++) {
            try {
                // Simple CSV parser (handles basic quoting)
                const cols = parseCSVLine(lines[i]);

                let amount = 0;
                let transactionType = 'DEBIT';

                if (colMap.amount !== undefined) {
                    const rawAmount = parseFloat(cols[colMap.amount]?.replace(/[^0-9.\-]/g, '') || '0');
                    amount = Math.abs(rawAmount);
                    transactionType = rawAmount >= 0 ? 'CREDIT' : 'DEBIT';
                } else {
                    const credit = parseFloat(cols[colMap.credit]?.replace(/[^0-9.]/g, '') || '0');
                    const debit = parseFloat(cols[colMap.debit]?.replace(/[^0-9.]/g, '') || '0');
                    if (credit > 0) {
                        amount = credit;
                        transactionType = 'CREDIT';
                    } else {
                        amount = debit;
                        transactionType = 'DEBIT';
                    }
                }

                if (amount === 0) continue; // Skip zero-amount rows

                const merchant = colMap.merchant !== undefined ? cols[colMap.merchant]?.trim() || null : null;
                const category = colMap.category !== undefined ? cols[colMap.category]?.trim() || 'Uncategorized' : 'Uncategorized';
                const account = colMap.account !== undefined ? cols[colMap.account]?.trim() || null : null;
                const description = colMap.description !== undefined ? cols[colMap.description]?.trim() || null : null;

                let date = new Date();
                if (colMap.date !== undefined && cols[colMap.date]) {
                    const parsedDate = new Date(cols[colMap.date].trim());
                    if (!isNaN(parsedDate.getTime())) {
                        date = parsedDate;
                    }
                }

                transactions.push({
                    amount,
                    transactionType,
                    category,
                    merchant,
                    account,
                    description,
                    date,
                    source: 'CSV',
                    sourceRef: req.file.originalname,
                    confidence: 0.7, // CSV imports get moderate confidence
                    status: 'pending_review',
                    userId,
                });
            } catch (lineError) {
                errors.push({ line: i + 1, error: lineError.message });
            }
        }

        if (transactions.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid transactions found in CSV.',
                errors,
            });
        }

        const created = await prisma.transaction.createMany({
            data: transactions,
        });

        return res.status(201).json({
            success: true,
            message: `${created.count} transaction(s) imported for review.`,
            imported: created.count,
            errors: errors.length > 0 ? errors : undefined,
        });
    } catch (error) {
        console.error('Import CSV Error:', error);
        return res.status(500).json({ success: false, message: 'Server error importing CSV.' });
    }
};

// ------------------------------------
// @route   GET /api/transactions/categories
// Get all categories (default + custom)
// ------------------------------------
const getCategories = async (req, res) => {
    try {
        const userId = req.user.userId;

        const customCategories = await prisma.category.findMany({
            where: { userId },
            orderBy: { name: 'asc' },
        });

        const customNames = customCategories.map((c) => c.name);
        const allCategories = [
            ...DEFAULT_CATEGORIES.map((name) => ({ name, isCustom: false })),
            ...customCategories.map((c) => ({ id: c.id, name: c.name, icon: c.icon, isCustom: true })),
        ];

        return res.status(200).json({
            success: true,
            data: allCategories,
        });
    } catch (error) {
        console.error('Get Categories Error:', error);
        return res.status(500).json({ success: false, message: 'Server error fetching categories.' });
    }
};

// ------------------------------------
// @route   POST /api/transactions/categories
// Create a custom category
// ------------------------------------
const createCategory = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { name, icon } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, message: 'Category name is required.' });
        }

        // Check if it already exists (default or custom)
        if (DEFAULT_CATEGORIES.includes(name)) {
            return res.status(400).json({ success: false, message: 'This is already a default category.' });
        }

        const existing = await prisma.category.findFirst({
            where: { userId, name },
        });

        if (existing) {
            return res.status(400).json({ success: false, message: 'You already have this custom category.' });
        }

        const category = await prisma.category.create({
            data: {
                name,
                icon: icon || null,
                userId,
            },
        });

        return res.status(201).json({
            success: true,
            message: 'Custom category created.',
            data: category,
        });
    } catch (error) {
        console.error('Create Category Error:', error);
        return res.status(500).json({ success: false, message: 'Server error creating category.' });
    }
};

// ------------------------------------
// @route   GET /api/transactions/export-csv
// Export transactions as CSV
// ------------------------------------
const exportCSV = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { startDate, endDate, category, source, direction, account } = req.query;

        const where = { userId, status: 'confirmed' };
        if (startDate || endDate) {
            where.date = {};
            if (startDate) where.date.gte = new Date(startDate);
            if (endDate) where.date.lte = new Date(endDate);
        }
        if (category) where.category = category;
        if (source) where.source = source;
        if (direction) where.transactionType = direction;
        if (account) where.account = account;

        const transactions = await prisma.transaction.findMany({
            where,
            orderBy: { date: 'desc' },
        });

        // Build CSV
        const csvHeaders = 'Date,Merchant,Category,Account,Amount,Type,Description,Source\n';
        const csvRows = transactions
            .map((t) => {
                const row = [
                    t.date.toISOString().split('T')[0],
                    `"${(t.merchant || '').replace(/"/g, '""')}"`,
                    `"${t.category.replace(/"/g, '""')}"`,
                    `"${(t.account || '').replace(/"/g, '""')}"`,
                    t.amount,
                    t.transactionType,
                    `"${(t.description || '').replace(/"/g, '""')}"`,
                    t.source,
                ];
                return row.join(',');
            })
            .join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=ledgerly_transactions.csv');
        return res.status(200).send(csvHeaders + csvRows);
    } catch (error) {
        console.error('Export CSV Error:', error);
        return res.status(500).json({ success: false, message: 'Server error exporting CSV.' });
    }
};

// Helper: Simple CSV line parser
function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
}

module.exports = {
    getTransactions,
    getReviewQueue,
    addManualTransaction,
    updateTransaction,
    deleteTransaction,
    bulkDelete,
    bulkUpdate,
    importCSV,
    getCategories,
    createCategory,
    exportCSV,
    DEFAULT_CATEGORIES,
};
