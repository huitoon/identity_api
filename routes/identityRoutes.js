const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const identityController = require('../controllers/identityController');
const { createIdentityValidator, updateIdentityValidator, handleValidationErrors } = require('../middleware/validators');

router.post('/', authMiddleware, createIdentityValidator, handleValidationErrors, identityController.createIdentity);
router.get('/', authMiddleware, identityController.getUserIdentities);
router.get('/:id', authMiddleware, identityController.getIdentity);
router.put('/:id', authMiddleware, updateIdentityValidator, handleValidationErrors, identityController.updateIdentity);
router.patch('/:id/activate', authMiddleware, identityController.activateIdentity);
router.patch('/:id/deactivate', authMiddleware, identityController.deactivateIdentity);
router.delete('/:id', authMiddleware, identityController.deleteIdentity);

module.exports = router;