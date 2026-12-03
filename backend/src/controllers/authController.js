import { authService } from "../services/authService.js";
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "../utils/sessionToken.js";

export function createAuthController(service = authService) {
  return {
    async register(req, res, next) {
      try {
        const { user, token } = await service.register(req.body);
        res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
        res.status(201).json({
          status: "success",
          data: { user },
        });
      } catch (err) {
        next(err);
      }
    },

    async login(req, res, next) {
      try {
        const { user, token } = await service.login(req.body);
        res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
        res.status(200).json({
          status: "success",
          data: { user },
        });
      } catch (err) {
        next(err);
      }
    },

    async googleAuth(req, res, next) {
      try {
        const { user, token } = await service.authenticateWithGoogle(
          req.body.credential,
        );
        res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
        res.status(200).json({
          status: "success",
          data: { user },
        });
      } catch (err) {
        next(err);
      }
    },

    async logout(_req, res) {
      res.clearCookie(SESSION_COOKIE_NAME, {
        ...getSessionCookieOptions(),
        maxAge: undefined,
      });
      res.status(200).json({
        status: "success",
        message: "Signed out successfully",
      });
    },

    async me(req, res, next) {
      try {
        const user = await service.getSafeUserById(req.user.id);
        res.status(200).json({
          status: "success",
          data: { user },
        });
      } catch (err) {
        next(err);
      }
    },
  };
}

export const authController = createAuthController();
