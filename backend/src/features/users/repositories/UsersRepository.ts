import type { CreateUserInput, User } from "../types/index.js";

/**
 * Contrato de persistencia de `users`.
 *
 * `findById` no recibe `userId` porque el propio id ES el usuario: aquí no hay
 * nada que aislar. El aislamiento entre cuentas empieza en `accounts`.
 */
export interface UsersRepository {
    findById(id: string): Promise<User | null>;

    findByEmail(email: string): Promise<User | null>;

    findAll(): Promise<User[]>;

    create(input: CreateUserInput): Promise<User>;
}
