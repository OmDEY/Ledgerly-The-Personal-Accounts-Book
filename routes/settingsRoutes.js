const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
    getProfile,
    updateProfile,
    changePassword,
    exportData,
    deleteAccount,
    getSettingsCategories,
    deleteCategory,
    getMerchantRules,
    deleteMerchantRule,
} = require('../controllers/settingsController');

const router = express.Router();
router.use(authenticateToken);

// ── Profile ──────────────────────────────────────────────
router.get('/profile', getProfile);
router.patch('/profile', updateProfile);

// ── Security ──────────────────────────────────────────────
router.post('/security/change-password', changePassword);

// ── Privacy / Data ────────────────────────────────────────
router.get('/privacy/export', exportData);
router.delete('/privacy/delete-account', deleteAccount);

// ── Categories & Rules ────────────────────────────────────
router.get('/categories', getSettingsCategories);
router.delete('/categories/:id', deleteCategory);
router.get('/categories/merchant-rules', getMerchantRules);
router.delete('/categories/merchant-rules/:merchant', deleteMerchantRule);

module.exports = router;
