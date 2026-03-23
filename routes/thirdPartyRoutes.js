const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const thirdPartyController = require('../controllers/thirdPartyController');
const { createThirdPartyValidator, handleValidationErrors } = require('../middleware/validators');

router.post('/', authMiddleware, createThirdPartyValidator, handleValidationErrors, thirdPartyController.createThirdParty);
router.get('/', authMiddleware, thirdPartyController.getThirdParties);
router.get('/:id', authMiddleware, thirdPartyController.getThirdParty);
router.patch('/:id/activate', authMiddleware, thirdPartyController.activateThirdParty);
router.patch('/:id/deactivate', authMiddleware, thirdPartyController.deactivateThirdParty);
router.patch('/:id/regenerate-key', authMiddleware, thirdPartyController.regenerateApiKey);

module.exports = router;