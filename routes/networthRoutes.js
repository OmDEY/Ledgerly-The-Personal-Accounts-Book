const express = require('express');
const { getAssets, createAsset, getHistory } = require('../controllers/networthController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/assets', getAssets);
router.post('/assets', createAsset);
router.get('/history', getHistory);

module.exports = router;
