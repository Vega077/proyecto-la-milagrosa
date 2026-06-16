const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/login',           authController.login);
router.post('/logout',          authController.logout);
router.get('/check',            authController.checkAuth);
router.post('/forgot-password', authController.forgotPassword);
router.get('/validate-token',   authController.validateResetToken);
router.post('/reset-password',  authController.resetPassword);

module.exports = router;
