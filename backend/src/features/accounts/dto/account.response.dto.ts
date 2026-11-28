import type { AccountKind } from "../../../core/db/index.js";

export interface AccountResponseDTO {
    readonly id: string;
    readonly kind: AccountKind;
    readonly alias: string;
    readonly currency: string;
    readonly balance: number;
    readonly isActive: boolean;
    readonly createdAt: string;
}
