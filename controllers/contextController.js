const db = require('../config/db');

const allowedProfileTypes = ['legal', 'professional', 'social', 'academic'];

// Create a new context
exports.createContext = async (req, res) => {
    try {
        const { context_name, description } = req.body;

        if (!context_name) {
            return res.status(400).json({ message: 'context_name is required' });
        }

        const sql = `
            INSERT INTO contexts (context_name, description)
            VALUES (?, ?)
        `;

        await db.query(sql, [context_name, description || null]);

        res.status(201).json({ message: 'Context created successfully' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Context already exists' });
        }

        res.status(500).json({ error: error.message });
    }
};

// Get all contexts
exports.getContexts = async (req, res) => {
    try {
        const sql = `
            SELECT id, context_name, description, created_at, updated_at
            FROM contexts
            ORDER BY id ASC
        `;

        const [rows] = await db.query(sql);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get single context
exports.getContext = async (req, res) => {
    try {
        const { id } = req.params;

        const sql = `
            SELECT id, context_name, description, created_at, updated_at
            FROM contexts
            WHERE id = ?
        `;

        const [rows] = await db.query(sql, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Context not found' });
        }

        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Update context
exports.updateContext = async (req, res) => {
    try {
        const { id } = req.params;
        const { context_name, description } = req.body;

        if (!context_name) {
            return res.status(400).json({ message: 'context_name is required' });
        }

        const sql = `
            UPDATE contexts
            SET context_name = ?, description = ?
            WHERE id = ?
        `;

        const [result] = await db.query(sql, [context_name, description || null, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Context not found' });
        }

        res.json({ message: 'Context updated successfully' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Context name already exists' });
        }

        res.status(500).json({ error: error.message });
    }
};

// Delete context
exports.deleteContext = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            'DELETE FROM contexts WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Context not found' });
        }

        res.json({ message: 'Context deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Assign a context rule for a user
exports.assignContextRule = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { context_id, profile_type } = req.body;

        if (!context_id || !profile_type) {
            return res.status(400).json({
                message: 'context_id and profile_type are required'
            });
        }

        if (!allowedProfileTypes.includes(profile_type)) {
            return res.status(400).json({ message: 'Invalid profile_type' });
        }

        // Check context exists
        const checkContextSql = `
            SELECT id FROM contexts WHERE id = ?
        `;
        const [contextRows] = await db.query(checkContextSql, [context_id]);

        if (contextRows.length === 0) {
            return res.status(404).json({ message: 'Context not found' });
        }

        // Check user has an ACTIVE profile of that type
        const checkProfileSql = `
            SELECT id FROM identity_profiles
            WHERE user_id = ? AND profile_type = ? AND is_active = TRUE
        `;
        const [profileRows] = await db.query(checkProfileSql, [user_id, profile_type]);

        if (profileRows.length === 0) {
            return res.status(400).json({
                message: 'User does not have an active profile of that type'
            });
        }

        const sql = `
            INSERT INTO context_rules (user_id, context_id, profile_type)
            VALUES (?, ?, ?)
        `;

        await db.query(sql, [user_id, context_id, profile_type]);

        res.status(201).json({ message: 'Context rule assigned successfully' });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                message: 'This user already has a rule for that context'
            });
        }

        res.status(500).json({ error: error.message });
    }
};

// Get all context rules for logged-in user
exports.getUserContextRules = async (req, res) => {
    try {
        const user_id = req.user.id;

        const sql = `
            SELECT
                cr.id,
                cr.user_id,
                cr.context_id,
                c.context_name,
                c.description,
                cr.profile_type,
                cr.is_active,
                cr.created_at,
                cr.updated_at
            FROM context_rules cr
            JOIN contexts c ON cr.context_id = c.id
            WHERE cr.user_id = ?
            ORDER BY cr.id ASC
        `;

        const [rows] = await db.query(sql, [user_id]);

        res.json(rows);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Activate context rule
exports.activateContextRule = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const sql = `
            UPDATE context_rules
            SET is_active = TRUE
            WHERE id = ? AND user_id = ?
        `;

        const [result] = await db.query(sql, [id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Context rule not found' });
        }

        res.json({ message: 'Context rule activated successfully' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Deactivate context rule
exports.deactivateContextRule = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const sql = `
            UPDATE context_rules
            SET is_active = FALSE
            WHERE id = ? AND user_id = ?
        `;

        const [result] = await db.query(sql, [id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Context rule not found' });
        }

        res.json({ message: 'Context rule deactivated successfully' });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};