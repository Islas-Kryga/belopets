import { usersRepository } from "../index.js";
import type { User } from "../user.types.js";

/** Lista de usuarios (para la demo y el seed). */
export const listUsersService = async (): Promise<User[]> =>
    usersRepository.findAll();
