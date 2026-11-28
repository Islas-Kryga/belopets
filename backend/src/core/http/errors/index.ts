/**
 * Barril de errores HTTP.
 *
 * Las features importan de aquí:
 *
 *   import { ConflictError } from "../../../core/http/errors/index.js";
 */
export { AppError } from "./AppError.js";
export type { AppErrorOptions } from "./AppError.js";
export {
    BadGatewayError,
    BadRequestError,
    ConflictError,
    ForbiddenError,
    InternalError,
    NotFoundError,
    ServiceUnavailableError,
    TooManyRequestsError,
    UnauthorizedError,
} from "./AppError.js";
export { errorHandler } from "./errorHandler.js";
export { notFoundHandler } from "./notFoundHandler.js";
export { formatZodIssues } from "./zodIssues.js";
export type { FieldIssue } from "./zodIssues.js";
