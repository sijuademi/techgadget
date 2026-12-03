import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const dataPath = path.resolve(__dirname, "../data/products.json");
  const raw = await fs.readFile(dataPath, "utf-8");
  const parsed = JSON.parse(raw);
  const products = Array.isArray(parsed?.products) ? parsed.products : [];

  if (products.length === 0) {
    console.log("No products found in backend/data/products.json.");
    return;
  }

  for (const item of products) {
    const sku = item.sku || `SKU-${String(item.id).padStart(4, "0")}`;
    const images = Array.isArray(item.images) && item.images.length > 0
      ? item.images
      : item.image
        ? [item.image]
        : [];

    await prisma.product.upsert({
      where: { id: Number(item.id) },
      update: {
        name: item.name,
        description: item.description,
        sku,
        price: Number(item.price).toFixed(2),
        currency: item.currency || "USD",
        stockQuantity: item.stockQuantity ?? 25,
        category: item.category,
        image: item.image,
        images,
        isActive: item.isActive ?? true,
      },
      create: {
        id: Number(item.id),
        name: item.name,
        description: item.description,
        sku,
        price: Number(item.price).toFixed(2),
        currency: item.currency || "USD",
        stockQuantity: item.stockQuantity ?? 25,
        category: item.category,
        image: item.image,
        images,
        isActive: item.isActive ?? true,
      },
    });
  }

  // Ensure Postgres sequence stays ahead of seeded explicit IDs
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"Product"', 'id'), COALESCE((SELECT MAX(id) FROM "Product"), 1), true);`,
  );

  console.log(`Seeded ${products.length} products.`);
}

main()
  .catch((error) => {
    console.error("Failed to seed products:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
