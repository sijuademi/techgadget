# AGENTS.md — SijuTech Backend

## Project context

This is the Node.js backend for the SijuTech e-commerce application.

The backend provides authentication, product management, inventory management, checkout, order storage, and email notifications.

Recommended stack:

- Node.js
- Express
- PostgreSQL
- Prisma ORM
- Mailgun
- Google OAuth

Use the existing backend stack if one has already been established.

## Instructions for coding agents

### 1. Inspect before modifying

Inspect the existing backend, package.json, database configuration, environment variables, and API routes before making changes.

Preserve working functionality and existing conventions.

Do not replace an existing database or authentication system without approval.

If the backend does not exist, establish a maintainable Node.js application using the recommended stack.

### 2. Architecture

Separate responsibilities into:

- Routes.
- Controllers.
- Services.
- Database access.
- Middleware.
- Validation schemas.
- Configuration.

Keep controllers thin.

Business logic belongs in services, not directly in route handlers.

Use consistent API responses, HTTP status codes, and error handling.

### 3. Database

Use PostgreSQL for persistent application data.

The database must support:

#### Users

- ID.
- Full name.
- Email.
- Password hash.
- Phone number.
- Creation and update timestamps.

#### OAuth accounts

- User ID.
- Provider.
- Provider account ID.

#### Products

- ID.
- Name.
- Description.
- SKU.
- Price.
- Currency.
- Stock quantity.
- Category.
- Product images.
- Active status.

#### Addresses

- User ID.
- Recipient name.
- Phone number.
- Street address.
- City.
- State.
- Postal code.
- Country.

#### Orders

- Order ID.
- Customer ID, where applicable.
- Customer contact information.
- Delivery address snapshot.
- Subtotal.
- Delivery charges.
- Discount.
- Final total.
- Order status.
- Payment status.
- Creation timestamp.

#### Order items

- Order ID.
- Product ID.
- Product name snapshot.
- Unit price.
- Quantity.
- Line total.

Use database migrations, foreign keys, appropriate indexes, and unique constraints.

Use a decimal or integer representation for monetary values. Never use floating-point arithmetic for financial calculations.

Store historical product and delivery information in orders so that subsequent changes do not alter previous orders.

### 4. Authentication

Implement:

- Customer registration.
- Email and password sign-in.
- Google authentication.
- Sign-out.
- Session expiration and renewal.
- Protected customer endpoints.

Use a secure password-hashing algorithm such as Argon2id.

Never store plaintext passwords.

For Google authentication:

1. Receive the Google credential.
2. Verify it on the backend using Google's supported verification mechanisms.
3. Validate the issuer, audience, expiration, and subject.
4. Find or create the associated user.
5. Establish an application session.
6. Return a safe user profile and session response.

Do not trust client-supplied user IDs or email addresses without verification.

Use secure HttpOnly cookies for application sessions where appropriate.

Implement appropriate CSRF protection, cookie settings, and session expiration.

Never expose password hashes, private credentials, or session secrets.

### 5. API contract

Use a versioned API namespace:

/api/v1

Proposed endpoints:

Authentication:

- POST /auth/register
- POST /auth/login
- POST /auth/google
- POST /auth/logout
- GET /auth/me

Products:

- GET /products
- GET /products/:id
- GET /categories

Customer:

- GET /users/me
- PATCH /users/me
- GET /users/me/addresses
- POST /users/me/addresses

Orders:

- POST /orders
- GET /orders
- GET /orders/:id

Administration:

- POST /admin/products
- PATCH /admin/products/:id
- DELETE /admin/products/:id
- GET /admin/orders
- PATCH /admin/orders/:id

These endpoints are the proposed contract. Keep the frontend and backend synchronized if the contract changes.

Administrative endpoints must require appropriate authorization.

### 6. Checkout and order creation

The backend is responsible for validating and creating orders.

The order creation workflow must:

1. Validate the request body.
2. Authenticate the customer where required.
3. Validate customer contact and delivery information.
4. Retrieve product prices and stock from the database.
5. Validate product availability and quantities.
6. Calculate the authoritative order total.
7. Create the order and order items in a database transaction.
8. Safely reserve or decrement inventory.
9. Record an email delivery job.
10. Return the confirmed order identifier and summary.

Never accept a client-supplied total as authoritative.

Do not accept a user ID from the request body as proof of ownership.

Use database transactions and concurrency controls to prevent overselling.

Implement idempotency to prevent duplicate orders when requests are retried.

Do not mark orders as paid without confirmation from an approved payment provider.

Never store sensitive payment-card details.

### 7. Mailgun

The backend must send order confirmation emails through Mailgun.

Required environment variables:

MAILGUN_API_KEY
MAILGUN_DOMAIN
MAILGUN_FROM_EMAIL

Never expose these credentials to the frontend.

After an order is successfully created:

- Record an email delivery job.
- Send the confirmation email asynchronously.
- Include the order number, purchased items, quantities, total, and delivery summary.
- Record delivery attempts and outcomes.
- Retry transient failures with bounded backoff.
- Prevent duplicate confirmation emails where possible.

Use a transactional outbox or equivalent reliable job mechanism.

Email failure must not roll back a successfully created order.

Do not report successful email delivery merely because Mailgun accepted the request.

Use a verified sending domain and appropriate email authentication records in production.

### 8. Validation and security

Validate all external input.

Implement:

- Request validation.
- Authentication and authorization middleware.
- Rate limiting.
- Secure password handling.
- Appropriate CORS configuration.
- HTTPS in production.
- Secure cookie settings.
- Safe database access.
- Structured error handling.

Never trust client-supplied prices, inventory, roles, or ownership identifiers.

Never expose internal database errors or stack traces.

Keep credentials in environment variables or a secret manager.

Never commit .env files.

Do not log passwords, session tokens, or private OAuth credentials.

### 9. Testing and completion

Test:

- Registration and sign-in.
- Google credential verification.
- Session expiration.
- Protected endpoints.
- Product retrieval.
- Order creation and total calculation.
- Inventory concurrency.
- Duplicate order prevention.
- Order ownership.
- Email delivery and retry behavior.

Use isolated test databases and mock external services where appropriate.

Run the project's lint, type-check, migration, and test commands before completing changes.

A feature is complete when its API contract, validation, authorization, database changes, and relevant tests are implemented.
