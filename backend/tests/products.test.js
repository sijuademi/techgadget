import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createApiRouter } from "../src/routes/index.js";
import { createProductRoutes } from "../src/routes/productRoutes.js";
import { createProductController } from "../src/controllers/productController.js";
import { createProductService } from "../src/services/productService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sampleProducts = [
  {
    id: 1,
    name: "Wireless Noise Cancelling Headphones",
    description: "Premium sound with active noise cancellation.",
    sku: "SKU-0001",
    price: "299.99",
    currency: "USD",
    stockQuantity: 25,
    category: "Audio",
    image: "/headphones/one.png",
    images: ["/headphones/one.png"],
    isActive: true,
  },
  {
    id: 2,
    name: "Smart Fitness Watch",
    description: "Track your health and workouts in style.",
    sku: "SKU-0002",
    price: "199.50",
    currency: "USD",
    stockQuantity: 15,
    category: "Wearables",
    image: "/smartwatch/one.png",
    images: ["/smartwatch/one.png"],
    isActive: true,
  },
];

function buildTestApp(mockDb) {
  const service = createProductService(mockDb);
  const controller = createProductController(service);
  const productRouter = createProductRoutes(controller);
  const apiRouter = createApiRouter({ productRouter });
  return createApp({ router: apiRouter });
}

describe("Product API", () => {
  it("GET /api/v1/health returns ok", async () => {
    const app = buildTestApp({});
    const res = await request(app).get("/api/v1/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: "ok" });
  });

  it("GET /api/v1/products returns serialized active products", async () => {
    const mockDb = {
      product: {
        findMany: async () => sampleProducts,
      },
    };
    const app = buildTestApp(mockDb);
    const res = await request(app).get("/api/v1/products");

    assert.equal(res.status, 200);
    assert.equal(res.body.status, "success");
    assert.equal(res.body.data.length, 2);
    assert.equal(typeof res.body.data[0].price, "number");
    assert.equal(res.body.data[0].price, 299.99);
  });

  it("GET /api/v1/products passes category and search filters to query", async () => {
    let capturedArgs = null;
    const mockDb = {
      product: {
        findMany: async (args) => {
          capturedArgs = args;
          return [sampleProducts[0]];
        },
      },
    };
    const app = buildTestApp(mockDb);
    const res = await request(app).get(
      "/api/v1/products?category=Audio&search=Headphones",
    );

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.deepEqual(capturedArgs.where.category, {
      equals: "Audio",
      mode: "insensitive",
    });
    assert.equal(capturedArgs.where.isActive, true);
    assert.ok(Array.isArray(capturedArgs.where.OR));
  });

  it("GET /api/v1/products/:id returns product when found", async () => {
    const mockDb = {
      product: {
        findFirst: async ({ where }) =>
          where.id === 1 ? sampleProducts[0] : null,
      },
    };
    const app = buildTestApp(mockDb);
    const res = await request(app).get("/api/v1/products/1");

    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, 1);
    assert.equal(res.body.data.price, 299.99);
  });

  it("GET /api/v1/products/:id returns 404 when not found", async () => {
    const mockDb = {
      product: {
        findFirst: async () => null,
      },
    };
    const app = buildTestApp(mockDb);
    const res = await request(app).get("/api/v1/products/999");

    assert.equal(res.status, 404);
    assert.equal(res.body.status, "error");
    assert.equal(res.body.message, "Product not found");
  });

  it("GET /api/v1/products/:id returns 400 for invalid id", async () => {
    const app = buildTestApp({});
    const res = await request(app).get("/api/v1/products/abc");

    assert.equal(res.status, 400);
    assert.equal(res.body.status, "error");
    assert.equal(res.body.message, "Validation failed");
  });

  it("GET /api/v1/categories returns distinct category names", async () => {
    const mockDb = {
      product: {
        findMany: async () => [
          { category: "Audio" },
          { category: "Wearables" },
        ],
      },
    };
    const app = buildTestApp(mockDb);
    const res = await request(app).get("/api/v1/categories");

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, ["Audio", "Wearables"]);
  });

  it("does not leak internal database errors on 500", async () => {
    const mockDb = {
      product: {
        findMany: async () => {
          throw new Error("ECONNREFUSED postgres://secret@localhost:5432/db");
        },
      },
    };
    const app = buildTestApp(mockDb);
    const res = await request(app).get("/api/v1/products");

    assert.equal(res.status, 500);
    assert.equal(res.body.status, "error");
    assert.equal(
      res.body.message,
      "An unexpected error occurred. Please try again later.",
    );
    assert.equal(JSON.stringify(res.body).includes("postgres://"), false);
  });

  it("migrated backend/data/products.json contains valid product records", async () => {
    const filePath = path.resolve(__dirname, "../data/products.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);

    assert.ok(Array.isArray(parsed.products));
    assert.equal(parsed.products.length, 37);
    for (const product of parsed.products) {
      assert.equal(typeof product.id, "number");
      assert.equal(typeof product.name, "string");
      assert.equal(typeof product.price, "number");
      assert.equal(typeof product.category, "string");
      assert.equal(typeof product.image, "string");
      assert.equal(typeof product.description, "string");
    }
  });
});
