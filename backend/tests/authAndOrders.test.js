import { describe, it } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createApiRouter } from "../src/routes/index.js";
import { createAuthRoutes } from "../src/routes/authRoutes.js";
import { createOrderRoutes } from "../src/routes/orderRoutes.js";
import { createAuthController } from "../src/controllers/authController.js";
import { createOrderController } from "../src/controllers/orderController.js";
import { createAuthService } from "../src/services/authService.js";
import { createOrderService } from "../src/services/orderService.js";
import { createEmailService } from "../src/services/emailService.js";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "../src/utils/sessionToken.js";

function buildApp({ authDb, orderDb, googleClient, mailer } = {}) {
  const authService = createAuthService(authDb || {}, {
    googleClient,
    googleClientId: "test-google-client-id",
  });
  const orderService = createOrderService(orderDb || {}, mailer);

  const authRouter = createAuthRoutes(createAuthController(authService));
  const orderRouter = createOrderRoutes(createOrderController(orderService));
  const apiRouter = createApiRouter({ authRouter, orderRouter });
  return createApp({ router: apiRouter });
}

describe("Auth, Orders & Email Outbox", () => {
  it("registers, hashes password with Argon2id, sets HttpOnly cookie, and logs in", async () => {
    const users = [];
    const mockDb = {
      user: {
        findUnique: async ({ where }) =>
          users.find((u) => u.email === where.email || u.id === where.id) || null,
        create: async ({ data }) => {
          const user = {
            id: users.length + 1,
            role: "CUSTOMER",
            createdAt: new Date(),
            ...data,
          };
          users.push(user);
          return user;
        },
      },
    };

    const app = buildApp({ authDb: mockDb });
    const regRes = await request(app).post("/api/v1/auth/register").send({
      fullName: "Jane Doe",
      email: "jane@example.com",
      password: "Password123!",
      phoneNumber: "+15551234",
    });

    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.data.user.email, "jane@example.com");
    assert.equal(regRes.body.data.user.passwordHash, undefined);
    assert.ok(users[0].passwordHash.startsWith("$argon2id$"));

    const setCookie = regRes.headers["set-cookie"]?.[0] || "";
    assert.ok(setCookie.includes(`${SESSION_COOKIE_NAME}=`));
    assert.ok(setCookie.includes("HttpOnly"));

    const loginRes = await request(app).post("/api/v1/auth/login").send({
      email: "jane@example.com",
      password: "Password123!",
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.data.user.fullName, "Jane Doe");
  });

  it("verifies Google credential and rejects expired/invalid tokens", async () => {
    const users = [];
    const oauthAccounts = [];
    const mockDb = {
      oAuthAccount: {
        findUnique: async () => null,
      },
      $transaction: async (fn) =>
        fn({
          user: {
            findUnique: async ({ where }) =>
              users.find((u) => u.email === where.email) || null,
            create: async ({ data }) => {
              const user = { id: 1, role: "CUSTOMER", createdAt: new Date(), ...data };
              users.push(user);
              return user;
            },
          },
          oAuthAccount: {
            create: async ({ data }) => {
              oauthAccounts.push(data);
              return data;
            },
          },
        }),
    };

    const validGoogleClient = {
      verifyIdToken: async () => ({
        getPayload: () => ({
          sub: "google-sub-123",
          email: "googleuser@example.com",
          email_verified: true,
          name: "Google User",
          iss: "https://accounts.google.com",
          aud: "test-google-client-id",
          exp: Math.floor(Date.now() / 1000) + 3600,
        }),
      }),
    };

    const app = buildApp({ authDb: mockDb, googleClient: validGoogleClient });
    const res = await request(app)
      .post("/api/v1/auth/google")
      .send({ credential: "valid-id-token-string" });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, "googleuser@example.com");
    assert.equal(oauthAccounts.length, 1);

    const expiredGoogleClient = {
      verifyIdToken: async () => ({
        getPayload: () => ({
          sub: "google-sub-123",
          email: "googleuser@example.com",
          email_verified: true,
          iss: "https://accounts.google.com",
          aud: "test-google-client-id",
          exp: Math.floor(Date.now() / 1000) - 60,
        }),
      }),
    };
    const expiredApp = buildApp({
      authDb: mockDb,
      googleClient: expiredGoogleClient,
    });
    const expiredRes = await request(expiredApp)
      .post("/api/v1/auth/google")
      .send({ credential: "expired-id-token" });
    assert.equal(expiredRes.status, 401);
  });

  it("rejects unauthenticated and expired sessions on protected endpoints", async () => {
    const app = buildApp();

    const noCookie = await request(app).get("/api/v1/orders");
    assert.equal(noCookie.status, 401);

    const expiredToken = createSessionToken(
      { userId: 1, role: "CUSTOMER" },
      { ttlHours: -1 },
    );
    assert.equal(verifySessionToken(expiredToken), null);

    const expiredRes = await request(app)
      .get("/api/v1/orders")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${expiredToken}`]);
    assert.equal(expiredRes.status, 401);
  });

  it("calculates authoritative totals, decrements stock, enforces idempotency & ownership", async () => {
    const orders = [];
    const stock = new Map([[1, 5]]);
    let mailDispatchedFor = null;

    const mockDb = {
      order: {
        findUnique: async ({ where }) => {
          if (where.idempotencyKey) {
            return (
              orders.find((o) => o.idempotencyKey === where.idempotencyKey) || null
            );
          }
          if (where.id) {
            return orders.find((o) => o.id === where.id) || null;
          }
          return null;
        },
        findMany: async ({ where }) =>
          orders.filter((o) => o.customerId === where.customerId),
      },
      $transaction: async (fn) =>
        fn({
          product: {
            findMany: async () => [
              {
                id: 1,
                name: "Headphones",
                price: "100.00",
                isActive: true,
              },
            ],
            updateMany: async ({ where, data }) => {
              const current = stock.get(where.id) || 0;
              if (current < where.stockQuantity.gte) {
                return { count: 0 };
              }
              stock.set(where.id, current - data.stockQuantity.decrement);
              return { count: 1 };
            },
          },
          order: {
            create: async ({ data }) => {
              const order = {
                id: orders.length + 1,
                createdAt: new Date(),
                ...data,
                items: data.items.create.map((i, idx) => ({ id: idx + 1, ...i })),
                emailOutbox: { status: "PENDING" },
              };
              orders.push(order);
              return order;
            },
          },
          emailOutbox: {
            update: async () => ({}),
          },
        }),
    };

    const mailer = {
      dispatchOrderConfirmation: async (orderId) => {
        mailDispatchedFor = orderId;
      },
    };

    const app = buildApp({ orderDb: mockDb, mailer });
    const user1Token = createSessionToken({ userId: 10, role: "CUSTOMER" });
    const user2Token = createSessionToken({ userId: 20, role: "CUSTOMER" });

    const payload = {
      customer: {
        fullName: "Jane Doe",
        email: "jane@example.com",
        phoneNumber: "+15551234",
      },
      deliveryAddress: {
        streetAddress: "123 Main St",
        city: "Austin",
        state: "TX",
        country: "USA",
      },
      items: [{ productId: 1, quantity: 2 }],
    };

    const createRes = await request(app)
      .post("/api/v1/orders")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${user1Token}`])
      .set("Idempotency-Key", "idem-key-123456")
      .send(payload);

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.subtotal, 200);
    assert.equal(createRes.body.data.deliveryCharges, 10);
    assert.equal(createRes.body.data.finalTotal, 210);
    assert.equal(stock.get(1), 3);
    assert.equal(mailDispatchedFor, 1);

    // Retry with same idempotency key returns same order without decrementing stock again
    const retryRes = await request(app)
      .post("/api/v1/orders")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${user1Token}`])
      .set("Idempotency-Key", "idem-key-123456")
      .send(payload);

    assert.equal(retryRes.status, 201);
    assert.equal(retryRes.body.data.id, 1);
    assert.equal(stock.get(1), 3);

    // Insufficient stock returns 409
    const oversellRes = await request(app)
      .post("/api/v1/orders")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${user1Token}`])
      .send({
        ...payload,
        items: [{ productId: 1, quantity: 10 }],
      });
    assert.equal(oversellRes.status, 409);

    // Order ownership check: user 2 cannot view user 1's order
    const otherUserRes = await request(app)
      .get("/api/v1/orders/1")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${user2Token}`]);
    assert.equal(otherUserRes.status, 404);
  });

  it("retries transient email failures and records outcome without throwing", async () => {
    let attempts = 0;
    let updatedData = null;

    const mockDb = {
      emailOutbox: {
        findUnique: async () => ({
          id: 1,
          orderId: 99,
          recipient: "jane@example.com",
          subject: "SijuTech Order Confirmation #99",
          status: "PENDING",
          attempts: 0,
          order: {
            id: 99,
            customerName: "Jane Doe",
            subtotal: "100.00",
            deliveryCharges: "5.00",
            discount: "0.00",
            finalTotal: "105.00",
            deliveryAddress: {
              streetAddress: "123 Main St",
              city: "Austin",
              state: "TX",
              country: "USA",
            },
            items: [
              {
                productName: "Headphones",
                quantity: 1,
                unitPrice: "100.00",
                lineTotal: "100.00",
              },
            ],
          },
        }),
        update: async ({ data }) => {
          updatedData = data;
          return data;
        },
      },
    };

    const emailSvc = createEmailService(mockDb, {
      sender: async () => {
        attempts += 1;
        if (attempts < 2) throw new Error("Temporary Mailgun timeout");
      },
      sleep: async () => {},
    });

    const result = await emailSvc.dispatchOrderConfirmation(99);
    assert.equal(attempts, 2);
    assert.equal(result.status, "SENT");
    assert.equal(updatedData.attempts, 2);
  });
});
