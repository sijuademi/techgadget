import prisma from "../db/prisma.js";
import { AppError } from "../middleware/errorHandler.js";
import { emailService } from "./emailService.js";

function serializeOrder(order) {
  return {
    id: order.id,
    customerId: order.customerId,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    subtotal: Number(order.subtotal),
    deliveryCharges: Number(order.deliveryCharges),
    discount: Number(order.discount),
    finalTotal: Number(order.finalTotal),
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    emailStatus: order.emailOutbox?.status || "PENDING",
    createdAt: order.createdAt,
    items: (order.items || []).map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      unitPrice: Number(item.unitPrice),
      quantity: item.quantity,
      lineTotal: Number(item.lineTotal),
    })),
  };
}

function consolidateItems(items) {
  const map = new Map();
  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Number(item.quantity);
    map.set(productId, (map.get(productId) || 0) + quantity);
  }
  return Array.from(map.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

export function createOrderService(db = prisma, mailer = emailService) {
  return {
    async createOrder({
      customerId,
      customer,
      deliveryAddress,
      items,
      idempotencyKey,
    }) {
      if (idempotencyKey) {
        const existingOrder = await db.order.findUnique({
          where: { idempotencyKey },
          include: { items: true, emailOutbox: true },
        });
        if (existingOrder) {
          if (existingOrder.customerId !== customerId) {
            throw new AppError("Idempotency key conflict", 409);
          }
          return serializeOrder(existingOrder);
        }
      }

      const normalizedItems = consolidateItems(items);

      const createdOrder = await db.$transaction(async (tx) => {
        const productIds = normalizedItems.map((i) => i.productId);
        const products = await tx.product.findMany({
          where: {
            id: { in: productIds },
            isActive: true,
          },
        });

        const productMap = new Map(products.map((p) => [p.id, p]));
        let subtotalCents = 0;
        const orderItemsData = [];

        for (const item of normalizedItems) {
          const product = productMap.get(item.productId);
          if (!product) {
            throw new AppError(
              `Product #${item.productId} is unavailable`,
              404,
            );
          }

          // Atomic conditional decrement prevents overselling under concurrency
          const updated = await tx.product.updateMany({
            where: {
              id: product.id,
              isActive: true,
              stockQuantity: { gte: item.quantity },
            },
            data: {
              stockQuantity: { decrement: item.quantity },
            },
          });

          if (updated.count !== 1) {
            throw new AppError(
              `Insufficient stock for ${product.name}`,
              409,
            );
          }

          const unitPriceCents = Math.round(Number(product.price) * 100);
          const lineTotalCents = unitPriceCents * item.quantity;
          subtotalCents += lineTotalCents;

          orderItemsData.push({
            productId: product.id,
            productName: product.name,
            unitPrice: (unitPriceCents / 100).toFixed(2),
            quantity: item.quantity,
            lineTotal: (lineTotalCents / 100).toFixed(2),
          });
        }

        const deliveryCents = Math.min(2500, Math.ceil(subtotalCents * 0.05));
        const discountCents = 0;
        const finalTotalCents = subtotalCents + deliveryCents - discountCents;

        const order = await tx.order.create({
          data: {
            customerId,
            idempotencyKey: idempotencyKey || null,
            customerName: customer.fullName,
            customerEmail: customer.email,
            customerPhone: customer.phoneNumber,
            deliveryAddress,
            subtotal: (subtotalCents / 100).toFixed(2),
            deliveryCharges: (deliveryCents / 100).toFixed(2),
            discount: (discountCents / 100).toFixed(2),
            finalTotal: (finalTotalCents / 100).toFixed(2),
            orderStatus: "CONFIRMED",
            paymentStatus: "UNPAID",
            items: {
              create: orderItemsData,
            },
            emailOutbox: {
              create: {
                recipient: customer.email,
                subject: "SijuTech Order Confirmation",
                status: "PENDING",
              },
            },
          },
          include: {
            items: true,
            emailOutbox: true,
          },
        });

        await tx.emailOutbox.update({
          where: { orderId: order.id },
          data: {
            subject: `SijuTech Order Confirmation #${order.id}`,
          },
        });

        return order;
      });

      // Dispatch confirmation email asynchronously; failure must never roll back the order
      if (mailer?.dispatchOrderConfirmation) {
        Promise.resolve(mailer.dispatchOrderConfirmation(createdOrder.id)).catch(
          (err) => {
            console.error(
              `Failed to dispatch confirmation email for order #${createdOrder.id}:`,
              err?.message || err,
            );
          },
        );
      }

      return serializeOrder(createdOrder);
    },

    async listUserOrders(customerId) {
      const orders = await db.order.findMany({
        where: { customerId: Number(customerId) },
        include: { items: true, emailOutbox: true },
        orderBy: { createdAt: "desc" },
      });
      return orders.map(serializeOrder);
    },

    async getUserOrderById(customerId, orderId) {
      const order = await db.order.findUnique({
        where: { id: Number(orderId) },
        include: { items: true, emailOutbox: true },
      });

      if (!order || order.customerId !== Number(customerId)) {
        throw new AppError("Order not found", 404);
      }

      return serializeOrder(order);
    },
  };
}

export const orderService = createOrderService();
