import { DEMO_USERS } from "../../../core/db/seeds/demoData.js";
import { UserAlreadyExistsError } from "../errors/index.js";
import type { CreateUserInput, User } from "../types/index.js";
import type { UsersRepository } from "./UsersRepository.js";

/**
 * Usuarios en RAM (`PERSISTENCE=memory`), sembrados con los datos demo.
 *
 * ⚠️ PUNTO DE CONEXIÓN A BASE DE DATOS: con MySQL se usa
 * `DrizzleUsersRepository`.
 */
export class InMemoryUsersRepository implements UsersRepository {
    private readonly rows: User[] = DEMO_USERS.map((u) => ({ ...u, isActive: true, createdAt: new Date() }));

    public async findById(id: string): Promise<User | null> {
        return this.rows.find((row) => row.id === id) ?? null;
    }

    public async findByEmail(email: string): Promise<User | null> {
        return this.rows.find((row) => row.email === email) ?? null;
    }

    public async findAll(): Promise<User[]> {
        return [...this.rows];
    }

    public async create(input: CreateUserInput): Promise<User> {
        if (this.rows.some((row) => row.id === input.id || row.email === input.email)) {
            throw new UserAlreadyExistsError(input.email);
        }
        const row: User = { ...input, isActive: true, createdAt: new Date() };
        this.rows.push(row);
        return row;
    }
}
