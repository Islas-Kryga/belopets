import type { Request, Response } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import type { UserResponseDTO } from "../dto/user.response.dto.js";
import { getAuthenticatedUserId } from "../middlewares/requireUser.js";
import { UserMapper } from "../mappers/user.mapper.js";
import { getCurrentUserService } from "../services/getCurrentUser.service.js";
import { listUsersService } from "../services/listUsers.service.js";

export class UsersController {
    /** GET /api/users */
    public listUsers = async (_req: Request, res: Response): Promise<void> => {
        const users = await listUsersService();

        ApiResponse.ok<UserResponseDTO[]>(
            res,
            UserMapper.toResponseDTOList(users),
            "Usuarios obtenidos correctamente",
        );
    };

    /** GET /api/users/me */
    public getMe = async (req: Request, res: Response): Promise<void> => {
        const user = await getCurrentUserService(getAuthenticatedUserId(req));

        ApiResponse.ok<UserResponseDTO>(
            res,
            UserMapper.toResponseDTO(user),
            "Usuario obtenido correctamente",
        );
    };
}
