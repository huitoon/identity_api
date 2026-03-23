const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const contextController = require('../controllers/contextController');
const { createContextValidator, assignContextRuleValidator, handleValidationErrors } = require('../middleware/validators');

// context rule routes
router.post('/rules', authMiddleware, assignContextRuleValidator, handleValidationErrors, contextController.assignContextRule);
router.get('/rules/my', authMiddleware, contextController.getUserContextRules);
router.patch('/rules/:id/activate', authMiddleware, contextController.activateContextRule);
router.patch('/rules/:id/deactivate', authMiddleware, contextController.deactivateContextRule);

//context routes
router.post('/', authMiddleware, createContextValidator, handleValidationErrors, contextController.createContext);
router.get('/', authMiddleware, contextController.getContexts);
router.get('/:id', authMiddleware, contextController.getContext);
router.put('/:id', authMiddleware, createContextValidator, handleValidationErrors, contextController.updateContext);
router.delete('/:id', authMiddleware, contextController.deleteContext);

module.exports = router;