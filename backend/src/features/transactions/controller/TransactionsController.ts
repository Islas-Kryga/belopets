import type { Request, Response } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { getAuthenticatedUserId } from "../../users/middlewares/requireUser.js";
import { listTransactionsQuerySchema } from "../dto/transaction.request.dto.js";
import type { TransactionResponseDTO } from "../dto/transaction.response.dto.js";
import { TransactionMapper } from "../mappers/transaction.mapper.js";
import { listTransactionsService } from "../services/listTransactions.service.js";

export class TransactionsController {
    /** GET /api/transactions?limit=20 */
    public listTransactions = async (
        req: Request,
        res: Response,
    ): Promise<void> => {
        const { limit } = listTransactionsQuerySchema.parse(req.query);

        const transactions = await listTransactionsService(
            getAuthenticatedUserId(req),
            limit,
        );

        ApiResponse.ok<TransactionResponseDTO[]>(
            res,
            TransactionMapper.toResponseDTOList(transactions),
            "Movimientos obtenidos correctamente",
        );
    };
}
