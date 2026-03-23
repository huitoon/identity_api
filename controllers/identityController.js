const db = require('../config/db');

const allowedProfileTypes = ['legal', 'professional', 'social', 'academic'];

// Create identity profile
exports.createIdentity = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { profile_type, display_name, attributes } = req.body;

        if (!profile_type || !attributes) {
            return res.status(400).json({
                message: 'profile_type and attributes are required'
            });
        }

        if (!allowedProfileTypes.includes(profile_type)) {
            return res.status(400).json({ message: 'Invalid profile_type' });
        }

        const sql = `
            INSERT INTO identity_profiles (user_id, profile_type, display_name, attributes)
            VALUES (?, ?, ?, ?)
        `;

        await db.query(sql, [
            user_id,
            profile_type,
            display_name || null,
            JSON.stringify(attributes)
        ]);

        res.status(201).json({ message: 'Identity profile created successfully' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                message: 'This user already has a profile of that type'
            });
        }

        res.status(500).json({ error: error.message });
    }
};

// Get all profiles for a user
exports.getUserIdentities = async (req, res) => {
    try {
        const user_id = req.user.id;

        const sql = `
            SELECT id, user_id, profile_type, display_name, attributes, is_active, created_at, updated_at
            FROM identity_profiles
            WHERE user_id = ?
            ORDER BY id ASC
        `;

        const [rows] = await db.query(sql, [user_id]);

        const parsedRows = rows.map(profile => ({
            ...profile,
            attributes:
                typeof profile.attributes === 'string'
                    ? JSON.parse(profile.attributes)
                    : profile.attributes
        }));

        res.json(parsedRows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get single profile
exports.getIdentity = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const sql = `
            SELECT id, user_id, profile_type, display_name, attributes, is_active, created_at, updated_at
            FROM identity_profiles
            WHERE id = ? AND user_id = ?
        `;

        const [rows] = await db.query(sql, [id, user_id]);

        if (rows.length === 0) {
            return res.status(404).json({ message: 'Identity profile not found' });
        }

        const profile = {
            ...rows[0],
            attributes:
                typeof rows[0].attributes === 'string'
                    ? JSON.parse(rows[0].attributes)
                    : rows[0].attributes
        };

        res.json(profile);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Update profile
exports.updateIdentity = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;
        const { display_name, attributes } = req.body;

        if (display_name === undefined && attributes === undefined) {
            return res.status(400).json({ message: 'Nothing to update' });
        }

        if (attributes === undefined) {
            return res.status(400).json({ message: 'attributes is required' });
        }

        const sql = `
            UPDATE identity_profiles
            SET display_name = ?, attributes = ?
            WHERE id = ? AND user_id = ?
        `;

        const [result] = await db.query(sql, [
            display_name || null,
            JSON.stringify(attributes),
            id,
            user_id
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Identity profile not found' });
        }

        res.json({ message: 'Identity profile updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Activate profile
exports.activateIdentity = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const sql = `
            UPDATE identity_profiles
            SET is_active = TRUE
            WHERE id = ? AND user_id = ?
        `;

        const [result] = await db.query(sql, [id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Identity profile not found' });
        }

        res.json({ message: 'Identity profile activated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Deactivate profile
exports.deactivateIdentity = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const sql = `
            UPDATE identity_profiles
            SET is_active = FALSE
            WHERE id = ? AND user_id = ?
        `;

        const [result] = await db.query(sql, [id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Identity profile not found' });
        }

        res.json({ message: 'Identity profile deactivated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Delete profile
exports.deleteIdentity = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { id } = req.params;

        const sql = `
            DELETE FROM identity_profiles
            WHERE id = ? AND user_id = ?
        `;

        const [result] = await db.query(sql, [id, user_id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Identity profile not found' });
        }

        res.json({ message: 'Identity profile deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};