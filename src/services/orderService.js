import { apiRequest } from "./apiClient";

export async function createOrder(orderPayload, idempotencyKey) {
  const payload = await apiRequest("/orders", {
    method: "POST",
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
    body: JSON.stringify(orderPayload),
  });
  return payload?.data || payload;
}

export async function getOrders(options = {}) {
  const payload = await apiRequest("/orders", options);
  return payload?.data || payload;
}

export async function getOrderById(id, options = {}) {
  const payload = await apiRequest(`/orders/${encodeURIComponent(id)}`, options);
  return payload?.data || payload;
}
