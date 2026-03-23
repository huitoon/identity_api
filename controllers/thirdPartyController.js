const db = require('../config/db');
const crypto = require('crypto');

// Generate a secure random API key
const generateApiKey = () => {
    return crypto.randomBytes(32).toString('hex');
};

// Create third party
exports.createThirdParty = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'name is required' });
        }

        const apiKey = generateApiKey();

        const user_id = req.user.id;

        const sql = `
            INSERT INTO third_parties (name, api_key, description, created_by)
            VALUES (?, ?, ?, ?)
        `;

        const [result] = await db.query(sql, [
            name,
            apiKey,
            description || null,
            user_id
        ]);

        res.status(201).json({
            message: 'Third party created successfully',
            third_party: {
                id: result.insertId,
                name,
                api_key: apiKey,
                description: description || null,
                is_active: true
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get all third parties
exports.getThirdParties = async (req, res) => {
    try {
        const sql = `
            SELECT id, name, description, is_active, created_at, updated_at
            FROM third_parties
            ORDER BY id ASC
        `;

        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get single third party
exports.getThirdParty = async (req, res) => {
    try {
        const { id } = req.params;

        const sql = `
            SELECT id, name, description, is_active, created_at, updated_at
            FROM third_parties
            WHERE id = ?
            LIMIT 1
        `;

        const [rows] = await db.query(sql, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Third party not found' });
        }

        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Activate third party
exports.activateThirdParty = async (req, res) => {
    try {
        const { id } = req.params;

        const user_id = req.user.id;

        const sql = `
            UPDATE third_parties
            SET is_active = TRUE
            WHERE id = ? AND created_by = ?
        `;

        const [result] = await db.query(sql, [id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Third party not found' });
        }

        res.json({ message: 'Third party activated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Deactivate third party
exports.deactivateThirdParty = async (req, res) => {
    try {
        const { id } = req.params;

        const user_id = req.user.id;

        const sql = `
            UPDATE third_parties
            SET is_active = FALSE
            WHERE id = ? AND created_by = ?
        `;

        const [result] = await db.query(sql, [id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Third party not found' });
        }

        res.json({ message: 'Third party deactivated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Regenerate API key
exports.regenerateApiKey = async (req, res) => {
    try {
        const { id } = req.params;

        const user_id = req.user.id;
        const api_key = generateApiKey();

        const [result] = await db.query(
            'UPDATE third_parties SET api_key = ? WHERE id = ? AND created_by = ?',
            [api_key, id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Third party not found' });
        }

        res.json({
            message: 'API key regenerated successfully',
            third_party_id: Number(id),
            api_key
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};