import { AppError } from "./errorHandler.js";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "../utils/sessionToken.js";

export function requireAuth(req, _res, next) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) {
    return next(new AppError("Authentication required", 401));
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return next(new AppError("Session expired or invalid", 401));
  }

  req.user = {
    id: Number(payload.sub),
    role: payload.role || "CUSTOMER",
  };
  return next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError("Authentication required", 401));
  }
  if (req.user.role !== "ADMIN") {
    return next(new AppError("Insufficient permissions", 403));
  }
  return next();
}
