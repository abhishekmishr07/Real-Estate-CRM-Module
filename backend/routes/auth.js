const express  = require('express');
const router   = express.Router();
const { login, register, getMe, changePassword } = require('../controllers/authController');
const { protect }   = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.post('/login',           login);
router.post('/register',        protect, roleCheck('admin'), register);
router.get('/me',               protect, getMe);
router.put('/change-password',  protect, changePassword);

module.exports = router;
