import { METACONFIG } from "../../core/metaconfig/index.js";
import {
    DrizzleUsersRepository,
    InMemoryUsersRepository,
} from "./repositories/index.js";
import type { UsersRepository } from "./repositories/index.js";

/** Instancia única del repositorio de usuarios. */
export const usersRepository: UsersRepository =
    METACONFIG.db.persistence === "memory"
        ? new InMemoryUsersRepository()
        : new DrizzleUsersRepository();

export type { UsersRepository } from "./repositories/index.js";
export { DrizzleUsersRepository, InMemoryUsersRepository } from "./repositories/index.js";
export type { CreateUserInput, User } from "./types/index.js";
