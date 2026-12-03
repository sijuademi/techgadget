import prisma from "../db/prisma.js";
import { env } from "../config/env.js";

const MAX_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 500;

function formatOrderEmailBody(order) {
  const itemLines = (order.items || [])
    .map(
      (item) =>
        `- ${item.productName} x${item.quantity} ($${Number(item.unitPrice).toFixed(2)}) = $${Number(item.lineTotal).toFixed(2)}`,
    )
    .join("\n");

  const addr = order.deliveryAddress || {};
  const addressLines = [
    addr.streetAddress,
    `${addr.city}, ${addr.state}${addr.postalCode ? ` ${addr.postalCode}` : ""}`,
    addr.country,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    `Hello ${order.customerName},`,
    "",
    `Thank you for your order #${order.id} with SijuTech.`,
    "",
    "Items:",
    itemLines,
    "",
    `Subtotal: $${Number(order.subtotal).toFixed(2)}`,
    `Delivery Charges: $${Number(order.deliveryCharges).toFixed(2)}`,
    `Discount: $${Number(order.discount).toFixed(2)}`,
    `Total: $${Number(order.finalTotal).toFixed(2)}`,
    "",
    "Delivery Address:",
    addressLines,
    "",
    "We will notify you when your order ships.",
  ].join("\n");
}

async function sendViaMailgun({ to, subject, text, fetchImpl = fetch }) {
  if (!env.mailgunApiKey || !env.mailgunDomain) {
    throw new Error("Mailgun credentials are not configured");
  }

  const endpoint = `https://api.mailgun.net/v3/${encodeURIComponent(env.mailgunDomain)}/messages`;
  const authHeader = `Basic ${Buffer.from(`api:${env.mailgunApiKey}`).toString("base64")}`;

  const body = new URLSearchParams({
    from: env.mailgunFromEmail,
    to,
    subject,
    text,
  });

  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Mailgun request failed (${response.status}): ${errorText || "Unknown error"}`,
    );
  }
}

export function createEmailService(
  db = prisma,
  { sender = sendViaMailgun, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {},
) {
  return {
    async dispatchOrderConfirmation(orderId) {
      const outbox = await db.emailOutbox.findUnique({
        where: { orderId },
        include: {
          order: {
            include: { items: true },
          },
        },
      });

      if (!outbox || outbox.status === "SENT") {
        return outbox;
      }

      const text = formatOrderEmailBody(outbox.order);
      let lastErrorMessage = null;

      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        try {
          await sender({
            to: outbox.recipient,
            subject: outbox.subject,
            text,
          });

          return await db.emailOutbox.update({
            where: { id: outbox.id },
            data: {
              status: "SENT",
              attempts: outbox.attempts + attempt,
              lastError: null,
              sentAt: new Date(),
            },
          });
        } catch (err) {
          lastErrorMessage = err.message || "Email delivery failed";
          if (attempt < MAX_ATTEMPTS) {
            await sleep(BASE_BACKOFF_MS * 2 ** (attempt - 1));
          }
        }
      }

      return db.emailOutbox.update({
        where: { id: outbox.id },
        data: {
          status: "FAILED",
          attempts: outbox.attempts + MAX_ATTEMPTS,
          lastError: lastErrorMessage,
        },
      });
    },
  };
}

export const emailService = createEmailService();
