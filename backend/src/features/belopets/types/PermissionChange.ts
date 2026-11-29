import type { PetType } from "./PetType.js";
import type { ToolId } from "./ToolId.js";

/** Registro de un permiso otorgado o revocado a un pet (lo muestra "Permisos"). */
export interface PermissionChange {
    readonly id: string;
    readonly petType: PetType;
    readonly tool: ToolId;
    readonly action: "granted" | "revoked";
    readonly at: string;
}
