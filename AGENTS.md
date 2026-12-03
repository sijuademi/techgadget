# AGENTS.md — SijuTech Frontend

## Project context

This is the existing SijuTech e-commerce frontend.

Technology:

- React 19
- Vite 7
- React Router 7
- Redux Toolkit
- Tailwind CSS 3
- JavaScript ES modules

The frontend must remain compatible with the existing Vite build and deployment on Netlify.

## Instructions for coding agents

### 1. Inspect before modifying

Before making changes:

- Inspect package.json, src/, public/, and the existing routes.
- Identify the current authentication, cart, product, and checkout implementations.
- Preserve existing functionality and the current visual design.
- Reuse existing Redux slices, components, and utilities where appropriate.
- Do not replace the project with a new React scaffold.

### 2. Application architecture

Use the existing React and Redux Toolkit architecture.

Keep:

- Pages and reusable UI components in the existing component structure.
- API requests in a dedicated service layer.
- Shared application state in Redux Toolkit.
- Authentication state in a dedicated Redux slice or existing authentication context.
- Form validation and reusable utilities in appropriate shared modules.

Use React Router for navigation and protected routes.

Use Tailwind CSS for styling. Preserve the existing design system and responsive layouts.

Do not introduce another state-management library without approval.

### 3. Backend integration

The Node.js backend is the authoritative source for users, products, prices, inventory, and orders.

Configure the backend URL using:

VITE_API_BASE_URL

Example:

VITE_API_BASE_URL=http://localhost:5000/api/v1

Use a centralized API client and the documented backend API contract.

Do not hardcode production URLs in application components.

Handle:

- Loading states.
- Network failures.
- Validation errors.
- Unauthorized requests.
- Expired sessions.
- Empty product and order lists.

Never trust prices, inventory, roles, or order totals supplied by the browser.

### 4. Authentication

Remove placeholder credentials and simulated authentication.

Implement:

- Customer registration.
- Email and password sign-in.
- Google authentication.
- Sign-out.
- Session persistence.
- Protected customer routes.

Use the backend authentication API.

For Google authentication:

1. Start the Google sign-in flow.
2. Send the resulting credential to the backend.
3. Wait for the backend to validate the credential and establish an application session.
4. Update the authentication state using the backend response.
5. Handle cancelled sign-in and authentication failures.

Do not consider a successful Google popup sufficient proof of application authentication.

Use secure HttpOnly cookies for session storage where supported by the backend.

Do not store passwords, session secrets, or long-lived tokens in localStorage.

### 5. Checkout

Implement a complete checkout page.

Required customer information:

- Full name.
- Email address.
- Phone number.

Required delivery information:

- Street address.
- City or town.
- State.
- Postal code, where applicable.
- Country.

Display:

- Products and quantities.
- Unit prices.
- Subtotal.
- Delivery charges.
- Discounts, where applicable.
- Final order total.

Requirements:

- Prefill authenticated customer information where available.
- Validate required fields.
- Display clear validation errors.
- Allow customers to review their order.
- Prevent accidental duplicate submissions.
- Preserve the cart if checkout fails.
- Display the confirmed order identifier returned by the backend.

The backend must calculate the authoritative order total and validate inventory.

Do not mark an order as successful until the backend confirms it.

Do not collect payment-card information unless an approved payment provider is implemented.

### 6. Order confirmation

After a successful order:

- Display the confirmed order details.
- Inform the customer that an order confirmation email will be sent.
- Handle email delivery failures without creating another order.

The backend sends confirmation emails through Mailgun.

Never send email directly from the frontend using Mailgun credentials.

### 7. Security

- Never commit .env files or credentials.
- Never expose Mailgun credentials or Google OAuth client secrets.
- Never trust client-supplied prices or order totals.
- Do not bypass authentication checks.
- Do not expose protected customer information.
- Do not render untrusted HTML.

### 8. Testing and completion

Run the existing scripts:

- npm run lint
- npm run build

Test affected routes, forms, authentication states, checkout submission, and API error handling.

Do not claim that a test passed unless it was executed.

A feature is complete when it works with the documented backend API, preserves existing functionality, handles errors, and passes the relevant tests.
