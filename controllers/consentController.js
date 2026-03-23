const db = require('../config/db');
const crypto = require('crypto');

// Generate a secure random consent token
const generateConsentToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

// Create consent token
exports.createConsentToken = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { third_party_id, context_id, expires_at } = req.body;

        if (!third_party_id || !context_id || !expires_at) {
            return res.status(400).json({
                message: 'third_party_id, context_id, and expires_at are required'
            });
        }

        // Check third party exists and is active
        const [thirdPartyRows] = await db.query(
            `
            SELECT id
            FROM third_parties
            WHERE id = ? AND is_active = TRUE
            LIMIT 1
            `,
            [third_party_id]
        );

        if (thirdPartyRows.length === 0) {
            return res.status(404).json({
                message: 'Active third party not found'
            });
        }

        // Check context exists
        const [contextRows] = await db.query(
            `
            SELECT id
            FROM contexts
            WHERE id = ?
            LIMIT 1
            `,
            [context_id]
        );

        if (contextRows.length === 0) {
            return res.status(404).json({
                message: 'Context not found'
            });
        }

        // Check user has an active rule for this context
        const [ruleRows] = await db.query(
            `
            SELECT id
            FROM context_rules
            WHERE user_id = ? AND context_id = ? AND is_active = TRUE
            LIMIT 1
            `,
            [user_id, context_id]
        );

        if (ruleRows.length === 0) {
            return res.status(400).json({
                message: 'User does not have an active context rule for this context'
            });
        }

        const token = generateConsentToken();

        // Check if a consent record already exists for this user/third party/context
        const [existing] = await db.query(
            `SELECT id FROM consent_tokens 
            WHERE user_id = ? AND third_party_id = ? AND context_id = ?
            LIMIT 1`,
            [user_id, third_party_id, context_id]
        );

        if (existing.length > 0) {
            // Update existing record with new token and expiry
            await db.query(
                `UPDATE consent_tokens 
                SET token = ?, expires_at = ?, is_active = TRUE
                WHERE user_id = ? AND third_party_id = ? AND context_id = ?`,
                [token, expires_at, user_id, third_party_id, context_id]
            );

            return res.status(200).json({
                message: 'Consent token refreshed successfully',
                consent: {
                    user_id,
                    third_party_id,
                    context_id,
                    token,
                    is_active: true,
                    expires_at
                }
            });
        }

        // No existing record — insert new one
        const [result] = await db.query(
            `INSERT INTO consent_tokens (user_id, third_party_id, context_id, token, expires_at)
            VALUES (?, ?, ?, ?, ?)`,
            [user_id, third_party_id, context_id, token, expires_at]
        );

        res.status(201).json({
            message: 'Consent token created successfully',
            consent: {
                id: result.insertId,
                user_id,
                third_party_id,
                context_id,
                token,
                is_active: true,
                expires_at
            }
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                message: 'A consent record already exists for this user, third party, and context'
            });
        }

        res.status(500).json({ error: error.message });
    }
};

// Get all consent tokens for logged-in user
exports.getUserConsentTokens = async (req, res) => {
    try {
        const user_id = req.user.id;

        const [rows] = await db.query(
            `
            SELECT
                ct.id,
                ct.user_id,
                ct.third_party_id,
                tp.name AS third_party_name,
                ct.context_id,
                c.context_name,
                ct.is_active,
                ct.expires_at,
                ct.created_at,
                ct.updated_at
            FROM consent_tokens ct
            JOIN third_parties tp ON ct.third_party_id = tp.id
            JOIN contexts c ON ct.context_id = c.id
            WHERE ct.user_id = ?
            ORDER BY ct.id ASC
            `,
            [user_id]
        );

        res.json(rows);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get single consent token for logged-in user
exports.getConsentToken = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const [rows] = await db.query(
            `
            SELECT
                ct.id,
                ct.user_id,
                ct.third_party_id,
                tp.name AS third_party_name,
                ct.context_id,
                c.context_name,
                ct.is_active,
                ct.expires_at,
                ct.created_at,
                ct.updated_at
            FROM consent_tokens ct
            JOIN third_parties tp ON ct.third_party_id = tp.id
            JOIN contexts c ON ct.context_id = c.id
            WHERE ct.id = ? AND ct.user_id = ?
            LIMIT 1
            `,
            [id, user_id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Consent token not found' });
        }

        res.json(rows[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Activate consent token
exports.activateConsentToken = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const [result] = await db.query(
            `
            UPDATE consent_tokens
            SET is_active = TRUE
            WHERE id = ? AND user_id = ?
            `,
            [id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Consent token not found' });
        }

        res.json({ message: 'Consent token activated successfully' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Revoke / deactivate consent token
exports.revokeConsentToken = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const [result] = await db.query(
            `
            UPDATE consent_tokens
            SET is_active = FALSE
            WHERE id = ? AND user_id = ?
            `,
            [id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Consent token not found' });
        }

        res.json({ message: 'Consent token revoked successfully' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};