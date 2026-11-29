import type { RuleUpdateRequest } from "../dto/belopets.request.dto.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { RuleSet } from "../types/index.js";

/**
 * Cambia la regla fija de un pet. Aplica desde el próximo pago: las propuestas
 * ya hechas no se recalculan (el Auditor sí las revisa contra los topes actuales).
 */
export const updateRulesService = async (userId: string, update: RuleUpdateRequest): Promise<RuleSet> => {
    const state = getBelopetsState(userId);
    const { rules } = state;

    switch (update.petType) {
        case "taxie":
            state.rules = {
                ...rules,
                taxie: {
                    percent: update.rules.percent ?? rules.taxie.percent,
                    maxPerMonth: update.rules.maxPerMonth ?? rules.taxie.maxPerMonth,
                },
            };
            break;
        case "piggie": {
            const piggie = {
                minFree: update.rules.minFree ?? rules.piggie.minFree,
                maxToYield: update.rules.maxToYield ?? rules.piggie.maxToYield,
                mode: update.rules.mode ?? rules.piggie.mode,
                emergencyGoal: update.rules.emergencyGoal ?? rules.piggie.emergencyGoal,
            };
            state.rules = { ...rules, piggie };
            // El modo de Piggie es el mismo dato en su regla y en su pet.
            state.pets = { ...state.pets, piggie: { ...state.pets.piggie, mode: piggie.mode } };
            break;
        }
        case "spike":
            state.rules = {
                ...rules,
                spike: {
                    duplicates: update.rules.duplicates ?? rules.spike.duplicates,
                    unused: update.rules.unused ?? rules.spike.unused,
                    unusual: update.rules.unusual ?? rules.spike.unusual,
                },
            };
            break;
    }

    return state.rules;
};
