import { usersRepository } from "../index.js";
import { UserNotFoundError } from "../errors.js";
import type { User } from "../user.types.js";

/**
 * Usuario autenticado.
 *
 * @throws {UserNotFoundError} si el id no existe en la base.
 */
export const getCurrentUserService = async (userId: string): Promise<User> => {
    const user = await usersRepository.findById(userId);

    if (!user) {
        throw new UserNotFoundError(userId);
    }

    return user;
};
