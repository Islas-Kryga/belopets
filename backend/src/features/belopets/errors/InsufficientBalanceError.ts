import { ConflictError } from "../../../core/http/errors/index.js";

/** El saldo cambió entre la revisión y la ejecución; no se movió nada. */
export class InsufficientBalanceError extends ConflictError {
    constructor(message = "No hay saldo suficiente; no se movió nada.") {
        super(message, { code: "INSUFFICIENT_BALANCE" });
    }
}
