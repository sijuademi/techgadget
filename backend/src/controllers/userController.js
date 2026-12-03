import { userService } from "../services/userService.js";

export function createUserController(service = userService) {
  return {
    async getMe(req, res, next) {
      try {
        const user = await service.getProfile(req.user.id);
        res.status(200).json({ status: "success", data: user });
      } catch (err) {
        next(err);
      }
    },

    async updateMe(req, res, next) {
      try {
        const user = await service.updateProfile(req.user.id, req.body);
        res.status(200).json({ status: "success", data: user });
      } catch (err) {
        next(err);
      }
    },

    async listAddresses(req, res, next) {
      try {
        const addresses = await service.listAddresses(req.user.id);
        res.status(200).json({ status: "success", data: addresses });
      } catch (err) {
        next(err);
      }
    },

    async createAddress(req, res, next) {
      try {
        const address = await service.createAddress(req.user.id, req.body);
        res.status(201).json({ status: "success", data: address });
      } catch (err) {
        next(err);
      }
    },
  };
}

export const userController = createUserController();
