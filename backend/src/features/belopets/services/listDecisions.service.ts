import { getBelopetsState } from "../state/belopetsStore.js";
import type { SkippedDecision } from "../types/index.js";

/** Lo que una regla decidió NO proponer y por qué (más reciente primero). */
export const listDecisionsService = async (userId: string): Promise<readonly SkippedDecision[]> =>
    getBelopetsState(userId).skipped;
