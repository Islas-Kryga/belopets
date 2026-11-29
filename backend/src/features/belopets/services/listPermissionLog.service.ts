import { getBelopetsState } from "../state/belopetsStore.js";
import type { PermissionChange, PetType } from "../types/index.js";

/** Cuándo se otorgó o revocó cada permiso de un pet (más reciente primero). */
export const listPermissionLogService = async (userId: string, petType: PetType): Promise<readonly PermissionChange[]> =>
    getBelopetsState(userId).permissionLog.filter((c) => c.petType === petType);
