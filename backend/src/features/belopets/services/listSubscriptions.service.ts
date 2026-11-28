import { getBelopetsState } from "../state/belopetsStore.js";
import type { Subscription } from "../types/index.js";

/** Suscripciones simuladas que vigila Spike. */
export const listSubscriptionsService = async (userId: string): Promise<readonly Subscription[]> =>
    getBelopetsState(userId).subscriptions;
