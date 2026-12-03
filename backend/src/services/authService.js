import argon2 from "argon2";
import { OAuth2Client } from "google-auth-library";
import prisma from "../db/prisma.js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errorHandler.js";
import { createSessionToken } from "../utils/sessionToken.js";

const VALID_GOOGLE_ISSUERS = new Set([
  "accounts.google.com",
  "https://accounts.google.com",
]);

function serializeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function createAuthService(
  db = prisma,
  {
    googleClient = env.googleClientId
      ? new OAuth2Client(env.googleClientId)
      : null,
    googleClientId = env.googleClientId,
  } = {},
) {
  return {
    async register({ fullName, email, password, phoneNumber }) {
      const existing = await db.user.findUnique({ where: { email } });
      if (existing) {
        throw new AppError("An account with this email already exists", 409);
      }

      const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
      });

      const user = await db.user.create({
        data: {
          fullName,
          email,
          passwordHash,
          phoneNumber: phoneNumber || null,
        },
      });

      const token = createSessionToken({ userId: user.id, role: user.role });
      return { user: serializeUser(user), token };
    },

    async login({ email, password }) {
      const user = await db.user.findUnique({ where: { email } });
      if (!user || !user.passwordHash) {
        throw new AppError("Invalid email or password", 401);
      }

      const isValid = await argon2.verify(user.passwordHash, password);
      if (!isValid) {
        throw new AppError("Invalid email or password", 401);
      }

      const token = createSessionToken({ userId: user.id, role: user.role });
      return { user: serializeUser(user), token };
    },

    async authenticateWithGoogle(credential) {
      if (!googleClient || !googleClientId) {
        throw new AppError("Google authentication is not configured", 503);
      }

      let payload;
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: credential,
          audience: googleClientId,
        });
        payload = ticket.getPayload();
      } catch {
        throw new AppError("Invalid Google credential", 401);
      }

      if (
        !payload ||
        !payload.sub ||
        !payload.email ||
        !payload.email_verified ||
        !VALID_GOOGLE_ISSUERS.has(payload.iss) ||
        payload.aud !== googleClientId ||
        !payload.exp ||
        payload.exp * 1000 <= Date.now()
      ) {
        throw new AppError("Google credential verification failed", 401);
      }

      const email = payload.email.toLowerCase();
      const providerAccountId = payload.sub;

      let oauthAccount = await db.oAuthAccount.findUnique({
        where: {
          provider_providerAccountId: {
            provider: "google",
            providerAccountId,
          },
        },
        include: { user: true },
      });

      let user = oauthAccount?.user || null;

      if (!user) {
        user = await db.$transaction(async (tx) => {
          let existingUser = await tx.user.findUnique({ where: { email } });
          if (!existingUser) {
            existingUser = await tx.user.create({
              data: {
                fullName: payload.name || email.split("@")[0],
                email,
              },
            });
          }

          await tx.oAuthAccount.create({
            data: {
              userId: existingUser.id,
              provider: "google",
              providerAccountId,
            },
          });

          return existingUser;
        });
      }

      const token = createSessionToken({ userId: user.id, role: user.role });
      return { user: serializeUser(user), token };
    },

    async getSafeUserById(userId) {
      const user = await db.user.findUnique({
        where: { id: Number(userId) },
      });

      if (!user) {
        throw new AppError("User not found", 404);
      }

      return serializeUser(user);
    },
  };
}

export const authService = createAuthService();
