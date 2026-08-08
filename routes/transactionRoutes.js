const Router = require('express').Router;
const multer = require('multer');
const authenticateToken = require('../middleware/authMiddleware.js');
const {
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
} = require('../controllers/transactionController.js');

const router = Router();

// Multer config — store CSV in memory buffer
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
            cb(null, true);
        } else {
            cb(new Error('Only CSV files are allowed.'), false);
        }
    },
});

// All routes require authentication
router.use(authenticateToken);

// Categories
router.get('/categories', getCategories);
router.post('/categories', createCategory);

// Export (must be before /:id to avoid route conflict)
router.get('/export-csv', exportCSV);

// Review queue (must be before /:id)
router.get('/review-queue', getReviewQueue);

// Bulk operations (must be before /:id)
router.delete('/bulk-delete', bulkDelete);
router.patch('/bulk-update', bulkUpdate);

// CSV import
router.post('/import-csv', upload.single('file'), importCSV);

// Manual add
router.post('/manual', addManualTransaction);

// Main list (paginated, filterable)
router.get('/', getTransactions);

// Single transaction operations
router.patch('/:id', updateTransaction);
router.delete('/:id', deleteTransaction);

module.exports = router;
