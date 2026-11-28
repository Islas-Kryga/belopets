import type { UserResponseDTO } from "../dto/user.response.dto.js";
import type { User } from "../types/index.js";

export class UserMapper {
    public static toResponseDTO(user: User): UserResponseDTO {
        return {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            isActive: user.isActive,
            createdAt: user.createdAt.toISOString(),
        };
    }

    public static toResponseDTOList(users: readonly User[]): UserResponseDTO[] {
        return users.map((user) => this.toResponseDTO(user));
    }
}
