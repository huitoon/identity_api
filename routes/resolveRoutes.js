const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const resolveController = require('../controllers/resolveController');
const { internalResolveValidator, externalResolveValidator, handleValidationErrors } = require('../middleware/validators');

router.post('/internal', authMiddleware, internalResolveValidator, handleValidationErrors, resolveController.resolveIdentity);
router.post('/external', externalResolveValidator, handleValidationErrors, resolveController.resolveExternalIdentity);

module.exports = router;