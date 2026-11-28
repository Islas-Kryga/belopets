import type { Request, Response } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { getAuthenticatedUserId } from "../../users/middlewares/requireUser.js";
import { accountIdParamsSchema } from "../dto/account.request.dto.js";
import type { AccountResponseDTO } from "../dto/account.response.dto.js";
import { AccountMapper } from "../mappers/account.mapper.js";
import { getAccountService } from "../services/getAccount.service.js";
import { listAccountsService } from "../services/listAccounts.service.js";

export class AccountsController {
    /** GET /api/accounts */
    public listAccounts = async (
        req: Request,
        res: Response,
    ): Promise<void> => {
        const accounts = await listAccountsService(getAuthenticatedUserId(req));

        ApiResponse.ok<AccountResponseDTO[]>(
            res,
            AccountMapper.toResponseDTOList(accounts),
            "Cuentas obtenidas correctamente",
        );
    };

    /** GET /api/accounts/:id */
    public getAccount = async (req: Request, res: Response): Promise<void> => {
        const { id } = accountIdParamsSchema.parse(req.params);

        const account = await getAccountService(
            getAuthenticatedUserId(req),
            id,
        );

        ApiResponse.ok<AccountResponseDTO>(
            res,
            AccountMapper.toResponseDTO(account),
            "Cuenta obtenida correctamente",
        );
    };
}
