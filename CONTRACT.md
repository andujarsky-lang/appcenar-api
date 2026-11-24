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
