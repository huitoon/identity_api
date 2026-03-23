const { body, param } = require('express-validator');

// Auth validators
exports.registerValidator = [
    body('full_name')
        .trim()
        .notEmpty().withMessage('full_name is required')
        .isLength({ min: 2, max: 100 }).withMessage('full_name must be between 2 and 100 characters'),

    body('email')
        .trim()
        .notEmpty().withMessage('email is required')
        .isEmail().withMessage('Must be a valid email address')
        .normalizeEmail(),

    body('password')
        .notEmpty().withMessage('password is required')
        .isLength({ min: 6 }).withMessage('password must be at least 6 characters')
];

exports.loginValidator = [
    body('email')
        .trim()
        .notEmpty().withMessage('email is required')
        .isEmail().withMessage('Must be a valid email address')
        .normalizeEmail(),

    body('password')
        .notEmpty().withMessage('password is required')
];

// Identity validators
exports.createIdentityValidator = [
    body('profile_type')
        .notEmpty().withMessage('profile_type is required')
        .isIn(['legal', 'professional', 'social', 'academic'])
        .withMessage('profile_type must be legal, professional, social or academic'),

    body('display_name')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('display_name must be under 100 characters'),

    body('attributes')
        .notEmpty().withMessage('attributes is required')
        .isObject().withMessage('attributes must be a JSON object')
];

exports.updateIdentityValidator = [
    param('id')
        .isInt({ min: 1 }).withMessage('id must be a positive integer'),

    body('display_name')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('display_name must be under 100 characters'),

    body('attributes')
        .notEmpty().withMessage('attributes is required')
        .isObject().withMessage('attributes must be a JSON object')
];

// Context validators
exports.createContextValidator = [
    body('context_name')
        .trim()
        .notEmpty().withMessage('context_name is required')
        .isLength({ min: 2, max: 100 }).withMessage('context_name must be between 2 and 100 characters'),

    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('description must be under 500 characters')
];

exports.assignContextRuleValidator = [
    body('context_id')
        .notEmpty().withMessage('context_id is required')
        .isInt({ min: 1 }).withMessage('context_id must be a positive integer'),

    body('profile_type')
        .notEmpty().withMessage('profile_type is required')
        .isIn(['legal', 'professional', 'social', 'academic'])
        .withMessage('profile_type must be legal, professional, social or academic')
];

// Third party validators
exports.createThirdPartyValidator = [
    body('name')
        .trim()
        .notEmpty().withMessage('name is required')
        .isLength({ min: 2, max: 100 }).withMessage('name must be between 2 and 100 characters'),

    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('description must be under 500 characters')
];

// Consent validators
exports.createConsentValidator = [
    body('third_party_id')
        .notEmpty().withMessage('third_party_id is required')
        .isInt({ min: 1 }).withMessage('third_party_id must be a positive integer'),

    body('context_id')
        .notEmpty().withMessage('context_id is required')
        .isInt({ min: 1 }).withMessage('context_id must be a positive integer'),

    body('expires_at')
        .notEmpty().withMessage('expires_at is required')
        .isISO8601().withMessage('expires_at must be a valid date e.g. 2026-12-31T00:00:00')
];

// Resolve validators
exports.internalResolveValidator = [
    body('context_id')
        .notEmpty().withMessage('context_id is required')
        .isInt({ min: 1 }).withMessage('context_id must be a positive integer')
];

exports.externalResolveValidator = [
    body('consent_token')
        .notEmpty().withMessage('consent_token is required')
        .isLength({ min: 64, max: 64 }).withMessage('Invalid consent token format')
];

// Handle validation errors
const { validationResult } = require('express-validator');

exports.handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};