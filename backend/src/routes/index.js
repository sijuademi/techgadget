import { Router } from "express";
import authRoutes from "./authRoutes.js";
import orderRoutes from "./orderRoutes.js";
import productRoutes from "./productRoutes.js";
import userRoutes from "./userRoutes.js";

export function createApiRouter({
  authRouter = authRoutes,
  userRouter = userRoutes,
  orderRouter = orderRoutes,
  productRouter = productRoutes,
} = {}) {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  router.use("/auth", authRouter);
  router.use("/users", userRouter);
  router.use("/orders", orderRouter);
  router.use("/", productRouter);

  return router;
}

export default createApiRouter();
