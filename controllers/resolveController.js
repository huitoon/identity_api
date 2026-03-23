const db = require('../config/db');

// Internal resolve: logged-in user resolves their own identity by context
exports.resolveIdentity = async (req, res) => {
    try {
        const user_id = req.user.id;
        const { context_id } = req.body;

        if (!context_id) {
            return res.status(400).json({ message: 'context_id is required' });
        }

        // Step 1: find active context rule for this user and context
        const ruleSql = `
            SELECT profile_type
            FROM context_rules
            WHERE user_id = ? AND context_id = ? AND is_active = TRUE
            LIMIT 1
        `;
        const [ruleRows] = await db.query(ruleSql, [user_id, context_id]);

        if (ruleRows.length === 0) {
            return res.status(404).json({
                message: 'No active context rule found for this user and context'
            });
        }

        const { profile_type } = ruleRows[0];

        // Step 2: find active identity profile matching the resolved profile type
        const profileSql = `
            SELECT id, user_id, profile_type, display_name, attributes, is_active, created_at, updated_at
            FROM identity_profiles
            WHERE user_id = ? AND profile_type = ? AND is_active = TRUE
            LIMIT 1
        `;
        const [profileRows] = await db.query(profileSql, [user_id, profile_type]);

        if (profileRows.length === 0) {
            return res.status(404).json({
                message: 'No active identity profile found for the resolved context'
            });
        }

        const profile = {
            ...profileRows[0],
            attributes:
                typeof profileRows[0].attributes === 'string'
                    ? JSON.parse(profileRows[0].attributes)
                    : profileRows[0].attributes
        };

        res.json({
            message: 'Identity resolved successfully',
            context_id,
            resolved_profile: profile
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// External resolve: third party resolves a user's identity using API key + consent token
exports.resolveExternalIdentity = async (req, res) => {
    try {
        const apiKey = req.headers['x-api-key'];
        const { consent_token } = req.body;

        if (!apiKey) {
            return res.status(401).json({ message: 'API key is required' });
        }

        if (!consent_token) {
            return res.status(400).json({ message: 'consent_token is required' });
        }

        // Step 1: validate active third party using API key
        const thirdPartySql = `
            SELECT id, name
            FROM third_parties
            WHERE api_key = ? AND is_active = TRUE
            LIMIT 1
        `;
        const [thirdPartyRows] = await db.query(thirdPartySql, [apiKey]);

        if (thirdPartyRows.length === 0) {
            return res.status(401).json({ message: 'Invalid or inactive API key' });
        }

        const thirdParty = thirdPartyRows[0];

        // Step 2: validate active, unexpired consent token for this third party
        const consentSql = `
            SELECT user_id, third_party_id, context_id, token, expires_at
            FROM consent_tokens
            WHERE token = ?
              AND third_party_id = ?
              AND is_active = TRUE
              AND expires_at > NOW()
            LIMIT 1
        `;
        const [consentRows] = await db.query(consentSql, [consent_token, thirdParty.id]);

        if (consentRows.length === 0) {
            return res.status(403).json({
                message: 'Invalid, inactive, expired, or mismatched consent token'
            });
        }

        const consent = consentRows[0];

        // Step 3: find active context rule for the consented user/context
        const ruleSql = `
            SELECT profile_type
            FROM context_rules
            WHERE user_id = ? AND context_id = ? AND is_active = TRUE
            LIMIT 1
        `;
        const [ruleRows] = await db.query(ruleSql, [consent.user_id, consent.context_id]);

        if (ruleRows.length === 0) {
            return res.status(404).json({
                message: 'No active context rule found for this consent'
            });
        }

        const { profile_type } = ruleRows[0];

        // Step 4: find active identity profile for that user/profile_type
        const profileSql = `
            SELECT id, user_id, profile_type, display_name, attributes, is_active, created_at, updated_at
            FROM identity_profiles
            WHERE user_id = ? AND profile_type = ? AND is_active = TRUE
            LIMIT 1
        `;
        const [profileRows] = await db.query(profileSql, [consent.user_id, profile_type]);

        if (profileRows.length === 0) {
            return res.status(404).json({
                message: 'No active identity profile found for this consent'
            });
        }

        const profile = {
            ...profileRows[0],
            attributes:
                typeof profileRows[0].attributes === 'string'
                    ? JSON.parse(profileRows[0].attributes)
                    : profileRows[0].attributes
        };

        res.json({
            message: 'External identity resolved successfully',
            third_party: {
                id: thirdParty.id,
                name: thirdParty.name
            },
            context_id: consent.context_id,
            resolved_profile: profile
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};