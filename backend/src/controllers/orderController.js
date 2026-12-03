import { orderService } from "../services/orderService.js";

export function createOrderController(service = orderService) {
  return {
    async createOrder(req, res, next) {
      try {
        const headerKey = req.get("Idempotency-Key");
        const idempotencyKey =
          (headerKey && headerKey.trim()) || req.body.idempotencyKey;

        const order = await service.createOrder({
          customerId: req.user.id,
          customer: req.body.customer,
          deliveryAddress: req.body.deliveryAddress,
          items: req.body.items,
          idempotencyKey,
        });

        res.status(201).json({
          status: "success",
          data: order,
        });
      } catch (err) {
        next(err);
      }
    },

    async listOrders(req, res, next) {
      try {
        const orders = await service.listUserOrders(req.user.id);
        res.status(200).json({
          status: "success",
          data: orders,
        });
      } catch (err) {
        next(err);
      }
    },

    async getOrderById(req, res, next) {
      try {
        const order = await service.getUserOrderById(req.user.id, req.params.id);
        res.status(200).json({
          status: "success",
          data: order,
        });
      } catch (err) {
        next(err);
      }
    },
  };
}

export const orderController = createOrderController();
