import { METACONFIG } from "../../../core/metaconfig/index.js";
import { DrizzleUserSubagentRepository } from "./DrizzleUserSubagentRepository.js";
import { InMemoryUserSubagentRepository } from "./InMemoryUserSubagentRepository.js";
import type { UserSubagentRepository } from "./UserSubagentRepository.js";

/**
 * Instancia única del repositorio de subagentes.
 *
 * El resto de la app depende de la interfaz `UserSubagentRepository`, así que
 * cambiar de MySQL a memoria (o a otra base) es este único `if`:
 *
 *   PERSISTENCE=drizzle  -> MySQL          (por defecto)
 *   PERSISTENCE=memory   -> RAM            (tests / demo sin base de datos)
 */
export const userSubagentRepository: UserSubagentRepository =
    METACONFIG.db.persistence === "memory"
        ? new InMemoryUserSubagentRepository()
        : new DrizzleUserSubagentRepository();

export type { UserSubagentRepository } from "./UserSubagentRepository.js";
export type { CreateUserSubagentInput, UserSubagent } from "./subagent.types.js";
export { InMemoryUserSubagentRepository } from "./InMemoryUserSubagentRepository.js";
export { DrizzleUserSubagentRepository } from "./DrizzleUserSubagentRepository.js";
