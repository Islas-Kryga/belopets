import type { Account } from "../account.types.js";
import type { AccountResponseDTO } from "../dto/account.response.dto.js";

export class AccountMapper {
    /** No expone `userId`: el cliente ya sabe quién es. */
    public static toResponseDTO(account: Account): AccountResponseDTO {
        return {
            id: account.id,
            kind: account.kind,
            alias: account.alias,
            currency: account.currency,
            balance: account.balance,
            isActive: account.isActive,
            createdAt: account.createdAt.toISOString(),
        };
    }

    public static toResponseDTOList(
        accounts: readonly Account[],
    ): AccountResponseDTO[] {
        return accounts.map((account) => this.toResponseDTO(account));
    }
}
