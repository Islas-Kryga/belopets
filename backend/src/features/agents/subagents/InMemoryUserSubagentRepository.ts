import { randomUUID } from "node:crypto";
import type { UserSubagentRepository } from "./UserSubagentRepository.js";
import type {
    CreateUserSubagentInput,
    UserSubagent,
} from "./subagent.types.js";

/**
 * Implementación temporal en memoria.
 *
 * Permite probar la API completa hoy, sin base de datos. Al reiniciar el
 * proceso se pierden los datos, y no sirve con más de una instancia del
 * servidor.
 *
 * ⚠️ PUNTO DE CONEXIÓN A BASE DE DATOS
 * Para migrar a Postgres con Prisma, por ejemplo:
 *
 *   1. model UserSubagent {
 *        id          String   @id @default(uuid())
 *        userId      String
 *        slug        String
 *        displayName String
 *        description String
 *        systemPrompt String
 *        tools       String[]   // o Json
 *        img         String?
 *        model       String
 *        isActive    Boolean  @default(true)
 *        createdAt   DateTime @default(now())
 *        @@unique([userId, slug])
 *        @@index([userId, isActive])
 *      }
 *
 *   2. Implementar esta misma interfaz con `prisma.userSubagent.*`.
 *   3. Cambiar el singleton exportado en `./index.js`. Nada más.
 *
 * El `@@unique([userId, slug])` del esquema es la garantía a nivel de base de
 * datos de la validación que hoy hace `existsBySlug`.
 */
export class InMemoryUserSubagentRepository implements UserSubagentRepository {
    private readonly byId = new Map<string, UserSubagent>();

    public async create(input: CreateUserSubagentInput): Promise<UserSubagent> {
        const subagent: UserSubagent = {
            id: randomUUID(),
            userId: input.userId,
            slug: input.slug,
            displayName: input.displayName,
            description: input.description,
            systemPrompt: input.systemPrompt,
            tools: [...input.tools],
            img: input.img,
            model: input.model,
            isActive: true,
            createdAt: new Date(),
        };

        this.byId.set(subagent.id, subagent);

        return subagent;
    }

    public async findById(
        id: string,
        userId: string,
    ): Promise<UserSubagent | null> {
        const subagent = this.byId.get(id);

        // Filtro por dueño: evita IDOR aunque alguien adivine el id.
        if (!subagent || subagent.userId !== userId) {
            return null;
        }

        return subagent;
    }

    public async findByUserId(userId: string): Promise<UserSubagent[]> {
        return [...this.byId.values()]
            .filter((subagent) => subagent.userId === userId)
            .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    }

    public async findActiveByUserId(userId: string): Promise<UserSubagent[]> {
        const subagents = await this.findByUserId(userId);

        return subagents.filter((subagent) => subagent.isActive);
    }

    public async existsBySlug(userId: string, slug: string): Promise<boolean> {
        for (const subagent of this.byId.values()) {
            if (subagent.userId === userId && subagent.slug === slug) {
                return true;
            }
        }

        return false;
    }

    public async countByUserId(userId: string): Promise<number> {
        let count = 0;

        for (const subagent of this.byId.values()) {
            if (subagent.userId === userId) {
                count += 1;
            }
        }

        return count;
    }

    public async setActive(
        id: string,
        userId: string,
        isActive: boolean,
    ): Promise<UserSubagent | null> {
        const current = await this.findById(id, userId);

        if (!current) {
            return null;
        }

        const updated: UserSubagent = { ...current, isActive };
        this.byId.set(updated.id, updated);

        return updated;
    }
}
