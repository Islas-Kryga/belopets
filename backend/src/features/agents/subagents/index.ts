import { METACONFIG } from "../../../core/metaconfig/index.js";
import { DrizzleUserSubagentRepository } from "./repositories/index.js";
import { InMemoryUserSubagentRepository } from "./repositories/index.js";
import type { UserSubagentRepository } from "./repositories/index.js";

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

export type { UserSubagentRepository } from "./repositories/index.js";
export type { CreateUserSubagentInput, UserSubagent } from "./types/index.js";
export {
    DrizzleUserSubagentRepository,
    InMemoryUserSubagentRepository,
} from "./repositories/index.js";
