/**
 * Errores de negocio de `agents`: un archivo por clase, con este barril como
 * único punto de import.
 *
 * `UnknownToolError` NO vive aquí: pertenece a `core/tools/errors/` porque el
 * registro de herramientas es infraestructura y `core` no debe depender de
 * `features`.
 */
export { SubagentSlugConflictError } from "./SubagentSlugConflictError.js";
export { SubagentLimitReachedError } from "./SubagentLimitReachedError.js";
export { InvalidSubagentNameError } from "./InvalidSubagentNameError.js";
export { SubagentNotFoundError } from "./SubagentNotFoundError.js";
export { ApprovalNotFoundError } from "./ApprovalNotFoundError.js";
export { ApprovalExpiredError } from "./ApprovalExpiredError.js";
export { ApprovalAlreadyResolvedError } from "./ApprovalAlreadyResolvedError.js";
export { ApprovalPendingError } from "./ApprovalPendingError.js";
