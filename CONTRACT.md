# AppCenar shared contract

This file is the agreement between `appcenar-api` and `appcenar-web`.
Changes to names, enums, relationships, or calculations must be discussed by
the team before they are merged.

## Language and conventions

- Routes, model names, fields, request properties, and response properties use English.
- MongoDB identifiers are represented as strings in HTTP responses.
- Dates use UTC and ISO 8601 in HTTP responses.
- Money uses JavaScript `Number`, is stored in DOP, and is rounded to two decimals.
- Mongoose timestamps provide `createdAt` and `updatedAt`.

## Roles and order states

```text
Roles: Admin | Client | Delivery | Commerce
OrderStatus: Pending | InProgress | Completed
```

There is no `Canceled` order state.

## Collections

1. `roles`
2. `users`
3. `commerceTypes`
4. `commerces`
5. `categories`
6. `products`
7. `addresses`
8. `favorites`
9. `orders`
10. `configurations`

Activation and password-reset tokens belong to `users`. Order items and the
delivery-address snapshot belong to `orders`; neither requires a collection.

## Ownership and relationships

- `User` is the identity shared by every role.
- `Commerce` contains commerce-specific data and has exactly one related user.
- A category and its products belong to one commerce.
- An address belongs to one client.
- A favorite connects one client with one commerce.
- An order belongs to one client and one commerce, and can have one delivery.
- Every product in an order must belong to that same order's commerce.

## Database-enforced invariants

- `userName` and `email` are globally unique.
- There can be only one user with `isDefaultAdmin: true`.
- Category names are unique inside the same commerce.
- A client cannot mark the same commerce as favorite more than once.
- A delivery cannot have more than one `InProgress` order.
- Configuration keys and role names are unique.

These rules are backed by MongoDB indexes. Controllers must still convert
duplicate-key errors into the HTTP status required by the API contract.

## Historical order data

An order stores snapshots of product name, image, unit price, and delivery
address. Editing or deleting source records must not alter an existing order's
history. The delivery API only exposes `addressSnapshot` while the order is
`InProgress`.

## Money calculation

```text
lineTotal = round(unitPrice * quantity, 2)
subtotal = round(sum(lineTotal), 2)
itbisAmount = round(subtotal * (itbisPercentage / 100), 2)
total = round(subtotal + itbisAmount, 2)
```

The active `ITBIS` configuration is copied into each new order. Later ITBIS
changes affect new orders only.

## Security-sensitive data

- Passwords are persisted only as `passwordHash`.
- Activation and reset tokens are persisted only as hashes.
- Hash and token fields are excluded from normal Mongoose queries.
- The default admin has `isDefaultAdmin: true` and cannot be edited or disabled.
- An authenticated admin cannot edit or disable itself.

## Environments

Both applications use the same database for a given environment:

| Environment | Database |
| --- | --- |
| development | `appcenar_development` |
| qa | `appcenar_qa` |

Secrets are stored in local `.env.development` and `.env.qa` files. Those files
must never be committed. Only their `.example` templates belong in Git.

## Seed strategy

- Both environments receive the four roles, one immutable default admin, and
  the initial `ITBIS` configuration.
- ITBIS starts at `18` and is not reset if an administrator changes it later.
- The default admin password is hashed only when the admin is first created.
- Development receives fictional demo records.
- QA does not receive demo records through its normal seed command.
- Seed commands are idempotent and can be executed repeatedly.
