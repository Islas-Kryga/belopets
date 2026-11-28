import { asc, eq } from "drizzle-orm";
import { getDb, isDuplicateEntryError, schema } from "../../../core/db/index.js";
import type { UserRow } from "../../../core/db/index.js";
import { UserAlreadyExistsError } from "../errors/index.js";
import type { CreateUserInput, User } from "../types/index.js";
import type { UsersRepository } from "./UsersRepository.js";

const table = schema.users;

/** Fila de MySQL → modelo de dominio. */
function toDomain(row: UserRow): User {
    return {
        id: row.id,
        email: row.email,
        displayName: row.displayName,
        isActive: row.isActive,
        createdAt: row.createdAt,
    };
}

export class DrizzleUsersRepository implements UsersRepository {
    public async findById(id: string): Promise<User | null> {
        const [row] = await getDb()
            .select()
            .from(table)
            .where(eq(table.id, id))
            .limit(1);

        return row ? toDomain(row) : null;
    }

    public async findByEmail(email: string): Promise<User | null> {
        const [row] = await getDb()
            .select()
            .from(table)
            .where(eq(table.email, email))
            .limit(1);

        return row ? toDomain(row) : null;
    }

    public async findAll(): Promise<User[]> {
        const rows = await getDb().select().from(table).orderBy(asc(table.createdAt));

        return rows.map(toDomain);
    }

    public async create(input: CreateUserInput): Promise<User> {
        const row: UserRow = {
            id: input.id,
            email: input.email,
            displayName: input.displayName,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        try {
            await getDb().insert(table).values(row);
        } catch (error) {
            // MySQL no tiene RETURNING ni "upsert" implícito: el choque de
            // email/id lo detecta el índice único y aquí se traduce.
            if (isDuplicateEntryError(error)) {
                throw new UserAlreadyExistsError(input.email);
            }

            throw error;
        }

        return toDomain(row);
    }
}
