const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
    try {
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = `
            INSERT INTO users (full_name, email, password_hash)
            VALUES (?, ?, ?)
        `;

        await db.query(sql, [full_name, email, hashedPassword]);

        res.status(201).json({ message: 'User registered successfully' });

    } catch (error) {

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'Email already exists' });
        }

        res.status(500).json({ error: error.message });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const sql = `SELECT * FROM users WHERE email = ?`;

        const [rows] = await db.query(sql, [email]);

        if (rows.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const user = rows[0];

        const passwordMatch = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            message: 'Login successful',
            token
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Delete account - removes all user data
exports.deleteAccount = async (req, res) => {
    try {
        const user_id = req.user.id;

        // Delete in correct order to respect foreign keys
        await db.query('DELETE FROM consent_tokens WHERE user_id = ?', [user_id]);
        await db.query('DELETE FROM context_rules WHERE user_id = ?', [user_id]);
        await db.query('DELETE FROM identity_profiles WHERE user_id = ?', [user_id]);
        await db.query('DELETE FROM users WHERE id = ?', [user_id]);

        res.json({ message: 'Account and all associated data deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Export all user data
exports.exportData = async (req, res) => {
    try {
        const user_id = req.user.id;

        const [[user]] = await db.query(
            'SELECT id, full_name, email, created_at FROM users WHERE id = ?',
            [user_id]
        );

        const [profiles] = await db.query(
            `SELECT id, profile_type, display_name, attributes, is_active, created_at
             FROM identity_profiles WHERE user_id = ?`,
            [user_id]
        );

        const [contextRules] = await db.query(
            `SELECT cr.id, c.context_name, cr.profile_type, cr.is_active, cr.created_at
             FROM context_rules cr
             JOIN contexts c ON cr.context_id = c.id
             WHERE cr.user_id = ?`,
            [user_id]
        );

        const [consentTokens] = await db.query(
            `SELECT ct.id, tp.name as third_party_name, c.context_name, 
                    ct.is_active, ct.expires_at, ct.created_at
             FROM consent_tokens ct
             JOIN third_parties tp ON ct.third_party_id = tp.id
             JOIN contexts c ON ct.context_id = c.id
             WHERE ct.user_id = ?`,
            [user_id]
        );

        const exportData = {
            exported_at: new Date().toISOString(),
            user,
            identity_profiles: profiles.map(p => ({
                ...p,
                attributes: typeof p.attributes === 'string'
                    ? JSON.parse(p.attributes)
                    : p.attributes
            })),
            context_rules: contextRules,
            consent_tokens: consentTokens
        };

        res.json({
            message: 'Data export successful',
            data: exportData
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};