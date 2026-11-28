import { DrizzleUsersRepository } from "./DrizzleUsersRepository.js";
import type { UsersRepository } from "./users.repository.js";

/** Instancia única del repositorio de usuarios. */
export const usersRepository: UsersRepository = new DrizzleUsersRepository();

export type { UsersRepository } from "./users.repository.js";
export type { CreateUserInput, User } from "./types/index.js";
