import type {
    CreateUserSubagentInput,
    UserSubagent,
} from "./subagent.types.js";

/**
 * Contrato de persistencia de `user_subagents`.
 *
 * Todos los métodos son `async` a propósito: cuando se conecte la base de datos
 * real (Prisma/Drizzle/pg) la implementación cambia, pero ni los servicios ni
 * los controllers se tocan.
 *
 * Regla de aislamiento: todo método que lee o modifica un subagente recibe
 * `userId` y filtra por él. No existe `findById(id)` a secas, para que sea
 * imposible leer el subagente de otro usuario por error.
 */
export interface UserSubagentRepository {
    create(input: CreateUserSubagentInput): Promise<UserSubagent>;

    /** Devuelve `null` si el subagente no existe **o no pertenece** al usuario. */
    findById(id: string, userId: string): Promise<UserSubagent | null>;

    findByUserId(userId: string): Promise<UserSubagent[]>;

    /** Subagentes que se cargan en el orquestador (`isActive = true`). */
    findActiveByUserId(userId: string): Promise<UserSubagent[]>;

    /** `true` si el usuario ya tiene un subagente con ese slug. */
    existsBySlug(userId: string, slug: string): Promise<boolean>;

    countByUserId(userId: string): Promise<number>;

    /**
     * Activa o desactiva un subagente del usuario.
     * Devuelve `null` si no existe o no le pertenece.
     *
     * TODO(api): exponer `PATCH /api/agents/subagents/:id` cuando el frontend
     * necesite ocultar subagentes sin borrarlos.
     */
    setActive(
        id: string,
        userId: string,
        isActive: boolean,
    ): Promise<UserSubagent | null>;
}
