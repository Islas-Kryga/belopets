import type { AppError } from "../../../core/http/errors/index.js";
import type { AuditCode, AuditIssue } from "../types/index.js";
import { AlreadyResolvedError } from "./AlreadyResolvedError.js";
import { CapExceededError } from "./CapExceededError.js";
import { DailyCapExceededError } from "./DailyCapExceededError.js";
import { InsufficientBalanceError } from "./InsufficientBalanceError.js";
import { InvalidAmountError } from "./InvalidAmountError.js";
import { PermissionDeniedError } from "./PermissionDeniedError.js";
import { PetDisabledError } from "./PetDisabledError.js";
import { ProposalExpiredError } from "./ProposalExpiredError.js";

const BY_CODE: Record<AuditCode, new (message: string) => AppError> = {
    PET_DISABLED: PetDisabledError,
    PERMISSION_DENIED: PermissionDeniedError,
    PROPOSAL_EXPIRED: ProposalExpiredError,
    ALREADY_RESOLVED: AlreadyResolvedError,
    VALIDATION_ERROR: InvalidAmountError,
    CAP_EXCEEDED: CapExceededError,
    DAILY_CAP_EXCEEDED: DailyCapExceededError,
    INSUFFICIENT_BALANCE: InsufficientBalanceError,
};

/** El motivo del Auditor, como el error HTTP con su código fijo. */
export const fromAuditIssue = (issue: AuditIssue): AppError => new BY_CODE[issue.code](issue.reason);
