import prisma from "../db/prisma.js";
import { AppError } from "../middleware/errorHandler.js";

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

export function createUserService(db = prisma) {
  return {
    async getProfile(userId) {
      const user = await db.user.findUnique({
        where: { id: Number(userId) },
      });
      if (!user) {
        throw new AppError("User not found", 404);
      }
      return serializeUser(user);
    },

    async updateProfile(userId, updates) {
      const user = await db.user.update({
        where: { id: Number(userId) },
        data: {
          ...(updates.fullName !== undefined ? { fullName: updates.fullName } : {}),
          ...(updates.phoneNumber !== undefined
            ? { phoneNumber: updates.phoneNumber }
            : {}),
        },
      });
      return serializeUser(user);
    },

    async listAddresses(userId) {
      return db.address.findMany({
        where: { userId: Number(userId) },
        orderBy: { createdAt: "desc" },
      });
    },

    async createAddress(userId, address) {
      return db.address.create({
        data: {
          userId: Number(userId),
          ...address,
        },
      });
    },
  };
}

export const userService = createUserService();
