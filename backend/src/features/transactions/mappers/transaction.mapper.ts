import type { Transaction } from "../transaction.types.js";
import type { TransactionResponseDTO } from "../dto/transaction.response.dto.js";

export class TransactionMapper {
    public static toResponseDTO(transaction: Transaction): TransactionResponseDTO {
        return {
            id: transaction.id,
            type: transaction.type,
            description: transaction.description,
            category: transaction.category,
            amount: transaction.amount,
            currency: transaction.currency,
            occurredAt: transaction.occurredAt.toISOString(),
            agent: transaction.agent,
        };
    }

    public static toResponseDTOList(
        transactions: readonly Transaction[],
    ): TransactionResponseDTO[] {
        return transactions.map((transaction) => this.toResponseDTO(transaction));
    }
}
