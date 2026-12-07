# AppCenar API

REST API for AppCenar, built with Express, Mongoose, and MongoDB Atlas.

## Requirements

- Node.js 20 or newer.
- Access to the AppCenar MongoDB Atlas project.
- A Brevo account (API key and verified sender) for activation and password
  reset emails.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```text
   .env.development.example -> .env.development
   ```

3. Replace every placeholder. Real `.env` files are ignored by Git and must
   never be shared or committed.

4. Initialize development data if needed:

   ```bash
   npm run initialize:database:dev
   npm run indexes:dev
   npm run seed:dev
   ```

5. Start the API:

   ```bash
   npm run dev
   ```

The default local URLs are:

```text
API:         http://localhost:3000/api
Health:      http://localhost:3000/api/health
Swagger UI:  http://localhost:3000/api-docs
OpenAPI JSON http://localhost:3000/api-docs.json
```

## Architecture

MVC with a service layer; controllers contain no business logic:

| Folder | Responsibility |
| --- | --- |
| `src/routes/` | Endpoints, authentication, roles, validation and Swagger docs. |
| `src/validators/` | express-validator rules. |
| `src/controllers/` | Read the request, call a service and send the response. |
| `src/services/` | Business rules and database access. |
| `src/mappers/` | Shape documents into the JSON responses. |
| `src/models/` | Mongoose models. |

## Email

Emails are sent with Nodemailer. Railway blocks outbound SMTP, so the default
transport (`MAIL_PROVIDER=brevo-api`) delivers through Brevo's HTTPS API.
`MAIL_PROVIDER=smtp` uses the `SMTP_*` variables instead.

## Deployment

See [`docs/deployment.md`](docs/deployment.md) for the Railway and MongoDB
Atlas deployment guide.

## Main modules

The API supports:

- `POST /api/auth/register-client` for `Client`.
- `POST /api/auth/register-delivery` for `Delivery`.
- `POST /api/auth/register-commerce` for `Commerce`.
- `POST /api/auth/login`, `POST /api/auth/forgot-password`, and
  `POST /api/auth/reset-password` for authentication and recovery.
- `GET/PATCH /api/account/me` for role-aware profiles.
- `GET /api/admin/dashboard` for dashboard metrics.
- `/api/admin/users/*` for administrative user management.
- `/api/addresses/*` for client addresses.
- `/api/commerce-types` and `/api/commerce/*` for client commerce discovery.
- `/api/categories/*` and `/api/products/*` for catalog management.
- `/api/favorites/*` for client favorites.
- `/api/orders/*` for the client, commerce, and delivery order flows.
- `GET/PUT /api/configurations` for administrative configuration and ITBIS.
- `GET/POST/PUT/DELETE /api/admin/commerce-types` for commerce type
  administration.

Registration requests use `multipart/form-data`. The complete fields and
responses are documented in Swagger.

Passwords are stored as bcrypt hashes. Activation tokens are emailed to the
user, while only SHA-256 token hashes are persisted. Commerce registration
creates the `User` and `Commerce` documents in one database transaction.

Deleting a commerce type performs a hard delete in one database transaction,
including its commerces, commerce users, categories, products, orders, and
favorites.

## Verification

```bash
npm test
npm run check:models
npm run check:database:dev
npm run check:seed:dev
npm run check:database:qa
npm run check:seed:qa
npm audit
```

## QA environment

QA uses the `appcenar_qa` database and the same code as development:

```bash
npm run indexes:qa
npm run seed:qa
npm run check:seed:qa
npm run start:qa
```

The QA seed creates only system data (roles, default admin, and ITBIS). Demo
users and sample orders remain in development.

See [`docs/database.md`](docs/database.md) for database initialization,
indexes, and seed commands.

## Demo

Demo data lives only in the development database. Prepare it before a
presentation:

```bash
npm run seed:dev
npm run demo:prepare
npm run demo:check
```

`demo:prepare` verifies the demo data, synchronizes delivery availability, and
releases the demo delivery user from stale in-progress orders. The full demo
runbook lives in the web repository at `docs/demo.md`.
