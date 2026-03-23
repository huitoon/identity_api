const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { registerValidator, loginValidator, handleValidationErrors } = require('../middleware/validators');

router.post('/register', registerValidator, handleValidationErrors, authController.register);
router.post('/login', loginValidator, handleValidationErrors, authController.login);
router.delete('/delete-account', authMiddleware, authController.deleteAccount);
router.get('/export-data', authMiddleware, authController.exportData);


module.exports = router;