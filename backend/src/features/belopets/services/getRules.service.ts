import { getBelopetsState } from "../state/belopetsStore.js";
import type { RuleSet } from "../types/index.js";

export const getRulesService = async (userId: string): Promise<RuleSet> => getBelopetsState(userId).rules;
