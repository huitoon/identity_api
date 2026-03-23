module.exports = {
    name: "Identity Portfolio API",
    version: "1.0.0",
    description: "A context-aware identity management API that allows users to store different contextual identities and control which identity is shared with third parties based on context.",
    base_url: "http://localhost:5000/api",
    authentication: {
        type: "Bearer JWT Token",
        description: "Most endpoints require a JWT token obtained from /api/auth/login. Include it in the Authorization header as: Bearer <token>",
        external_access: "Third party endpoints use x-api-key header + consent token instead of JWT"
    },
    profile_types: {
        legal: {
            description: "Legal identity used for official and administrative purposes",
            example_attributes: {
                legal_name: "Jane Elizabeth Smith",
                date_of_birth: "1990-05-15",
                nationality: "British",
                id_number: "AB123456C",
                passport_number: "123456789"
            }
        },
        professional: {
            description: "Professional identity used in work and career contexts",
            example_attributes: {
                job_title: "Software Engineer",
                company: "Tech Corp",
                linkedin: "linkedin.com/in/janesmith",
                skills: ["JavaScript", "Node.js", "MySQL"],
                years_experience: 5
            }
        },
        social: {
            description: "Social identity used in personal and online contexts",
            example_attributes: {
                username: "jane_s",
                pronouns: "she/her",
                bio: "Coffee lover and coder",
                website: "janesmith.dev",
                interests: ["music", "hiking", "photography"]
            }
        },
        academic: {
            description: "Academic identity used in educational contexts",
            example_attributes: {
                institution: "University of London",
                degree: "BSc Computer Science",
                field_of_study: "Computer Science",
                student_id: "CS2024001",
                graduation_year: 2024
            }
        }
    },
    endpoints: {
        auth: {
            base: "/auth",
            routes: [
                { method: "POST", path: "/register", auth: false, description: "Register a new user account", body: { full_name: "string", email: "string", password: "string (min 6 chars)" } },
                { method: "POST", path: "/login", auth: false, description: "Login and receive JWT token", body: { email: "string", password: "string" } },
                { method: "GET", path: "/export-data", auth: true, description: "Export all data associated with the logged-in user (GDPR)" },
                { method: "DELETE", path: "/delete-account", auth: true, description: "Permanently delete account and all associated data (GDPR)" }
            ]
        },
        identities: {
            base: "/identities",
            routes: [
                { method: "POST", path: "/", auth: true, description: "Create a new identity profile", body: { profile_type: "legal|professional|social|academic", display_name: "string (optional)", attributes: "object" } },
                { method: "GET", path: "/", auth: true, description: "Get all identity profiles for logged-in user" },
                { method: "GET", path: "/:id", auth: true, description: "Get a single identity profile by ID" },
                { method: "PUT", path: "/:id", auth: true, description: "Update an identity profile", body: { display_name: "string (optional)", attributes: "object" } },
                { method: "PATCH", path: "/:id/activate", auth: true, description: "Activate an identity profile" },
                { method: "PATCH", path: "/:id/deactivate", auth: true, description: "Deactivate an identity profile" },
                { method: "DELETE", path: "/:id", auth: true, description: "Delete an identity profile" }
            ]
        },
        contexts: {
            base: "/contexts",
            routes: [
                { method: "POST", path: "/", auth: true, description: "Create a new context", body: { context_name: "string", description: "string (optional)" } },
                { method: "GET", path: "/", auth: true, description: "Get all contexts" },
                { method: "GET", path: "/:id", auth: true, description: "Get a single context by ID" },
                { method: "PUT", path: "/:id", auth: true, description: "Update a context" },
                { method: "DELETE", path: "/:id", auth: true, description: "Delete a context" },
                { method: "POST", path: "/rules", auth: true, description: "Assign a context rule — map a context to a profile type", body: { context_id: "integer", profile_type: "legal|professional|social|academic" } },
                { method: "GET", path: "/rules/my", auth: true, description: "Get all context rules for logged-in user" },
                { method: "PATCH", path: "/rules/:id/activate", auth: true, description: "Activate a context rule" },
                { method: "PATCH", path: "/rules/:id/deactivate", auth: true, description: "Deactivate a context rule" }
            ]
        },
        third_parties: {
            base: "/third-parties",
            routes: [
                { method: "POST", path: "/", auth: true, description: "Register a new third party — returns API key (shown once)", body: { name: "string", description: "string (optional)" } },
                { method: "GET", path: "/", auth: true, description: "Get all third parties" },
                { method: "GET", path: "/:id", auth: true, description: "Get a single third party by ID" },
                { method: "PATCH", path: "/:id/activate", auth: true, description: "Activate a third party" },
                { method: "PATCH", path: "/:id/deactivate", auth: true, description: "Deactivate a third party" },
                { method: "PATCH", path: "/:id/regenerate-key", auth: true, description: "Regenerate API key for a third party" }
            ]
        },
        consent: {
            base: "/consents",
            routes: [
                { method: "POST", path: "/", auth: true, description: "Create or refresh a consent token granting a third party access to a context", body: { third_party_id: "integer", context_id: "integer", expires_at: "datetime (YYYY-MM-DD HH:MM:SS)" } },
                { method: "GET", path: "/", auth: true, description: "Get all consent tokens for logged-in user" },
                { method: "GET", path: "/:id", auth: true, description: "Get a single consent token by ID" },
                { method: "PATCH", path: "/:id/activate", auth: true, description: "Reactivate a consent token" },
                { method: "PATCH", path: "/:id/revoke", auth: true, description: "Revoke a consent token" }
            ]
        },
        resolve: {
            base: "/resolve",
            routes: [
                { method: "POST", path: "/internal", auth: true, description: "Logged-in user resolves their own identity for a given context", body: { context_id: "integer" } },
                { method: "POST", path: "/external", auth: false, description: "Third party resolves a user identity using API key (x-api-key header) + consent token", body: { consent_token: "string" }, headers: { "x-api-key": "Third party API key" } }
            ]
        }
    },
    content_negotiation: {
        description: "The API supports content negotiation via the Accept header",
        supported_formats: ["application/json (default)", "application/xml"],
        example: "Set Accept: application/xml in your request header to receive XML responses"
    }
};