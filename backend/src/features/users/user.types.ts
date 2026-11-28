/** Usuario tal como lo consume la aplicación (dominio, no fila de MySQL). */
export interface User {
    readonly id: string;
    readonly email: string;
    readonly displayName: string;
    readonly isActive: boolean;
    readonly createdAt: Date;
}

/** Datos para crear un usuario. */
export interface CreateUserInput {
    readonly id: string;
    readonly email: string;
    readonly displayName: string;
}
