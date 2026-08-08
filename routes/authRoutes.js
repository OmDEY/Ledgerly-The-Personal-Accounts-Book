const Router = require('express').Router;
const { signup, login } = require('../controllers/authController.js');

const router = Router();

router.post('/signup', signup);
router.post('/login', login);

module.exports = router;