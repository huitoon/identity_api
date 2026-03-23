# Identity Portfolio API

A context-aware REST API for managing multiple contextual identities. Users can store different identity profiles and control which identity is shared with third parties based on context.

---

## Project Overview

Many people present themselves differently in different contexts — professionally, legally, socially, or academically. This API allows users to:

- Store multiple identity profiles under one account
- Define contexts (e.g. recruitment, hospital, university)
- Set rules for which profile is shown in each context
- Grant third parties access to specific contextual identities via consent tokens
- Revoke access at any time

The system implements a dual-layer access control model combining JWT-based user authentication with a consent token mechanism, ensuring identity disclosure is always intentional, authorised, and context-specific.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | Server-side JavaScript runtime |
| Express.js | Web framework for routing and middleware |
| MySQL | Relational database for identity data storage |
| mysql2 | MySQL driver with connection pooling |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT generation and verification |
| express-validator | Input validation and sanitisation |
| dotenv | Environment variable management |
| cors | Cross-origin resource sharing |
| nodemon | Auto-restart during development |
| crypto | Cryptographic API key and token generation |

---

## Prerequisites

Before running this project make sure you have the following installed:

- Node.js v18 or higher
- MySQL Community Server 8.0 or higher
- npm

---

## Installation

**1. Clone the repository**

```bash
git clone <your-repo-url>
cd identity_api
```

**2. Install dependencies**

```bash
npm install
```

**3. Set up your environment variables**

Create a `.env` file in the root directory:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=identity_api
JWT_SECRET=yoursecretkey
```

Replace `yourpassword` with your MySQL root password and `yoursecretkey` with any long random string.

**4. Set up the database**

Open MySQL Workbench and run:

```sql
CREATE DATABASE identity_api;
USE identity_api;
```

Then open and execute `schema.sql` to create all six tables.

**5. Start the development server**

```bash
npm run dev
```

**6. Open the frontend**

Visit `http://localhost:5000` in your browser to access the frontend interface.

---

## API Documentation

Full API documentation is available at:

```
GET http://localhost:5000/api/docs
```

No authentication required. Returns a structured JSON description of all endpoints, supported profile types, example attributes, and content negotiation options.

---

## API Endpoints Summary

### Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | No | Register a new user account |
| POST | /api/auth/login | No | Login and receive JWT token |
| GET | /api/auth/export-data | Yes | Export all user data (GDPR) |
| DELETE | /api/auth/delete-account | Yes | Delete account and all data (GDPR) |

### Identity Profiles
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/identities | Yes | Create an identity profile |
| GET | /api/identities | Yes | Get all identity profiles |
| GET | /api/identities/:id | Yes | Get a single profile |
| PUT | /api/identities/:id | Yes | Update a profile |
| PATCH | /api/identities/:id/activate | Yes | Activate a profile |
| PATCH | /api/identities/:id/deactivate | Yes | Deactivate a profile |
| DELETE | /api/identities/:id | Yes | Delete a profile |

### Contexts
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/contexts | Yes | Create a context |
| GET | /api/contexts | Yes | Get all contexts |
| GET | /api/contexts/:id | Yes | Get a single context |
| PUT | /api/contexts/:id | Yes | Update a context |
| DELETE | /api/contexts/:id | Yes | Delete a context |
| POST | /api/contexts/rules | Yes | Assign a context rule |
| GET | /api/contexts/rules/my | Yes | Get user's context rules |
| PATCH | /api/contexts/rules/:id/activate | Yes | Activate a rule |
| PATCH | /api/contexts/rules/:id/deactivate | Yes | Deactivate a rule |

### Third Parties
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/third-parties | Yes | Register a third party |
| GET | /api/third-parties | Yes | Get all third parties |
| GET | /api/third-parties/:id | Yes | Get a single third party |
| PATCH | /api/third-parties/:id/activate | Yes | Activate a third party |
| PATCH | /api/third-parties/:id/deactivate | Yes | Deactivate a third party |
| PATCH | /api/third-parties/:id/regenerate-key | Yes | Regenerate API key |

### Consent Tokens
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/consents | Yes | Create or refresh a consent token |
| GET | /api/consents | Yes | Get all consent tokens |
| GET | /api/consents/:id | Yes | Get a single consent token |
| PATCH | /api/consents/:id/activate | Yes | Reactivate a consent token |
| PATCH | /api/consents/:id/revoke | Yes | Revoke a consent token |

### Identity Resolution
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/resolve/internal | Yes - JWT | Logged-in user resolves their own identity |
| POST | /api/resolve/external | Yes - API key | Third party resolves a user's identity |

### Documentation
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | /api/docs | No | Full API documentation |

---

## Authentication

### User Authentication
Most endpoints require a JWT token obtained from `/api/auth/login`. Include it in the request header:

```
Authorization: Bearer <your-token>
```

Tokens are valid for 24 hours.

### Third Party Authentication
External resolution uses API key authentication. Include the API key in the request header:

```
x-api-key: <third-party-api-key>
```

The request body must also include a valid user-issued consent token:

```json
{
    "consent_token": "your-consent-token"
}
```

---

## Content Negotiation

The API supports both JSON and XML responses. Set the Accept header to choose your preferred format:

```
Accept: application/json    (default)
Accept: application/xml     (returns XML formatted response)
```

---

## Identity Profile Types

| Type | Use Case | Example Attributes |
|---|---|---|
| legal | Official and administrative purposes | legal_name, date_of_birth, nationality, id_number |
| professional | Work and career contexts | job_title, company, linkedin, skills |
| social | Personal and online contexts | username, pronouns, bio, website |
| academic | Educational contexts | institution, degree, field_of_study, student_id |

Attributes are stored as a flexible JSON object, allowing each profile to store any relevant identity information for its context.

---

## How Identity Resolution Works

1. User creates identity profiles (e.g. professional, legal)
2. User creates contexts (e.g. recruitment, hospital)
3. User assigns context rules (e.g. recruitment maps to professional profile)
4. User registers a third party and receives an API key
5. User creates a consent token granting that third party access to a specific context
6. Third party sends API key and consent token to /api/resolve/external
7. API validates credentials, evaluates context rule, and returns the correct identity profile

---

## GDPR Compliance

The system includes two GDPR-aligned features accessible to all authenticated users:

- **Data Export** - GET /api/auth/export-data returns all data associated with the user's account as a downloadable JSON file, fulfilling the right to data portability
- **Account Deletion** - DELETE /api/auth/delete-account permanently deletes the user's account and all associated data, fulfilling the right to erasure

---

## Project Structure

```
identity_api/
├── config/
│   ├── db.js                   # Database connection pool
│   └── docs.js                 # API documentation
├── controllers/
│   ├── authController.js       # Register, login, export, delete
│   ├── identityController.js   # Identity profile CRUD
│   ├── contextController.js    # Context and rule management
│   ├── resolveController.js    # Internal and external resolution
│   ├── thirdPartyController.js # Third party management
│   └── consentController.js    # Consent token management
├── middleware/
│   ├── authMiddleware.js       # JWT verification
│   ├── contentNegotiation.js   # JSON/XML content negotiation
│   └── validators.js           # Input validation rules
├── routes/
│   ├── authRoutes.js
│   ├── identityRoutes.js
│   ├── contextRoutes.js
│   ├── resolveRoutes.js
│   ├── thirdPartyRoutes.js
│   ├── consentRoutes.js
│   └── docsRoutes.js
├── public/
│   ├── index.html              # Frontend single-page interface
│   ├── css/style.css           # Frontend styles
│   └── js/app.js               # Frontend JavaScript
├── schema.sql                  # Database schema
├── .env                        # Environment variables (not committed)
├── app.js                      # Express app entry point
└── package.json
```

---

## Available Scripts

```bash
npm run dev     # Start development server with nodemon (auto-restart)
npm start       # Start production server with node
```

---

*This project was developed as part of a Final Project Module submission.*
