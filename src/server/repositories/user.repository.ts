import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

// Единственное место, где код обращается к таблице User (кроме OAuth-входа)
export const userRepository = {
  findById: (id: string) => prisma.user.findUnique({ where: { id } }),
  updateState: (id: string, data: { profile?: Prisma.InputJsonValue; settings?: Prisma.InputJsonValue; nutrition?: Prisma.InputJsonValue }) =>
    prisma.user.update({ where: { id }, data, select: { id: true } }),
};
