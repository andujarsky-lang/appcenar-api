# Database setup

## Environments

| Environment | Atlas database | Purpose |
| --- | --- | --- |
| development | `appcenar_development` | Local development and fictional demo data |
| qa | `appcenar_qa` | Controlled integration and acceptance testing |

Both databases are real MongoDB databases in Atlas. Demo records are fictional,
but they are persisted normally and exercise the same models as user-created
records.

## Local environment files

Copy the corresponding example and replace placeholders:

```text
.env.development.example -> .env.development
.env.qa.example          -> .env.qa
```

The real environment files are ignored by Git. Never place passwords or a
complete Atlas URI in a commit, issue, pull request, or chat.

## Commands

Compile all models:

```bash
npm run check:models
```

Verify authenticated Atlas connections:

```bash
npm run check:database:dev
npm run check:database:qa
```

Create missing collections:

```bash
npm run initialize:database:dev
npm run initialize:database:qa
```

Create and verify indexes:

```bash
npm run indexes:dev
npm run indexes:qa
```

Seed system and demo data in development:

```bash
npm run seed:dev
npm run check:seed:dev
```

Seed only system data in QA:

```bash
npm run seed:qa
npm run check:seed:qa
```

All initialization, index, and seed commands are idempotent.

## System seed

The system seed guarantees:

- Roles: `Admin`, `Client`, `Delivery`, and `Commerce`.
- One active default administrator.
- `ITBIS` with initial numeric value `18`.

The administrator's username, email, phone, and password come from local
environment variables. Its password is stored only as a bcrypt hash.

## Development demo

Development includes:

- Three commerce types.
- One active client.
- One active and available delivery.
- One active commerce and its user.
- Three categories and three products.
- One client address and one favorite.
- One pending and one completed order.

Demo usernames are:

```text
demo.client
demo.delivery
demo.commerce
```

Their shared local password is read from `DEMO_USER_PASSWORD`; it is not stored
in this repository.
