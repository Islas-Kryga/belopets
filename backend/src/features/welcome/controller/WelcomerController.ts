import type { Request, Response } from "express";
import { getWelcomeService } from "../services/getWelcome.service.js";
import { WelcomeMapper } from "../mappers/welcome.mapper.js";
import type { WelcomeResponseDTO } from "../dto/welcome.response.dto.js";
import { ApiResponse } from "../../../core/http/ApiResponse.js";

export class WelcomerController {
    public getWelcome = async (req: Request, res: Response): Promise<void> => {
        try {
            const result = getWelcomeService();

            const responseDto = WelcomeMapper.toResponseDTO(result);

            ApiResponse.ok<WelcomeResponseDTO>(
                res,
                responseDto,
                "Bienvenida obtenida correctamente"
            );
        } catch (error) {
            ApiResponse.error(res, "No se pudo obtener la bienvenida", 500);
        }
    };
}