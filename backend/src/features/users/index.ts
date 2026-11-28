import { DrizzleUsersRepository } from "./repositories/index.js";
import type { UsersRepository } from "./repositories/index.js";

/** Instancia única del repositorio de usuarios. */
export const usersRepository: UsersRepository = new DrizzleUsersRepository();

export type { UsersRepository } from "./repositories/index.js";
export { DrizzleUsersRepository } from "./repositories/index.js";
export type { CreateUserInput, User } from "./types/index.js";
