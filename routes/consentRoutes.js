const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const consentController = require('../controllers/consentController');
const { createConsentValidator, handleValidationErrors } = require('../middleware/validators');

router.post('/', authMiddleware, createConsentValidator, handleValidationErrors, consentController.createConsentToken);
router.get('/', authMiddleware, consentController.getUserConsentTokens);
router.get('/:id', authMiddleware, consentController.getConsentToken);
router.patch('/:id/activate', authMiddleware, consentController.activateConsentToken);
router.patch('/:id/revoke', authMiddleware, consentController.revokeConsentToken);

module.exports = router;