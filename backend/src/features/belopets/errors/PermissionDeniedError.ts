import { ForbiddenError } from "../../../core/http/errors/index.js";

/** El pet no tiene esa herramienta, o se intentó apagar algo que protege al usuario. */
export class PermissionDeniedError extends ForbiddenError {
    constructor(message: string) {
        super(message, { code: "PERMISSION_DENIED" });
    }
}
