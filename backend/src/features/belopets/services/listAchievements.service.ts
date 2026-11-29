import type { AchievementResponseDTO } from "../dto/index.js";
import { DEMO_TAX_QUINCENAS } from "../engine/catalog.js";
import { quincenaOf } from "../engine/streak.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { RuleId } from "../types/index.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

const TAX_TARGET = 3;

/** Insignias por hábitos sanos, calculadas de lo que ya pasó. Ninguna premia montos. */
export const listAchievementsService = async (userId: string, now = new Date()): Promise<AchievementResponseDTO[]> => {
    const state = getBelopetsState(userId);
    const approved = state.proposals
        .filter((p) => p.status === "approved" && p.approvedAt)
        .sort((a, b) => a.approvedAt!.localeCompare(b.approvedAt!));
    const firstOf = (rule: RuleId) => approved.find((p) => p.rule === rule)?.approvedAt ?? null;

    // Quincenas separando impuestos: las de la demo y luego cada aprobación de Taxie, en orden.
    const cur = quincenaOf(now);
    const taxQuincenas = new Set(Array.from({ length: DEMO_TAX_QUINCENAS }, (_, i) => cur - 1 - i));
    let taxUnlockedAt: string | null = null;
    for (const p of approved.filter((x) => x.rule === "TAX_SPLIT")) {
        taxQuincenas.add(quincenaOf(new Date(p.approvedAt!)));
        if (!taxUnlockedAt && taxQuincenas.size >= TAX_TARGET) taxUnlockedAt = p.approvedAt;
    }

    const { emergencias } = balancesOf(await loadBoxAccounts(userId));
    const goal = state.rules.piggie.emergencyGoal;
    const badge = (
        id: string,
        title: string,
        description: string,
        unlocked: boolean,
        unlockedAt: string | null,
        progress: AchievementResponseDTO["progress"] = null,
    ): AchievementResponseDTO => ({ id, title, description, unlocked, unlockedAt: unlocked ? unlockedAt : null, progress });

    const yieldAt = firstOf("IDLE_SWEEP");
    const duplicateAt = firstOf("DUPLICATE_SUB");
    return [
        badge("primer-rendimiento", "Primer ahorro en rendimiento", "Aprobaste tu primer movimiento a MEXt.", yieldAt !== null, yieldAt),
        badge(
            "tres-quincenas-impuestos",
            "3 quincenas separando impuestos",
            "Taxie separó tus impuestos tres quincenas. Es una estimación, no asesoría fiscal.",
            taxQuincenas.size >= TAX_TARGET,
            taxUnlockedAt,
            { current: Math.min(taxQuincenas.size, TAX_TARGET), target: TAX_TARGET },
        ),
        badge("duplicado-congelado", "Duplicado congelado", "Frenaste un cobro repetido con Spike.", duplicateAt !== null, duplicateAt),
        badge("pausaste-a-tiempo", "Pausaste a tiempo", "Usaste Pausar todos: tú tienes el control.", state.pausedAt !== null, state.pausedAt),
        badge(
            "fondo-completo",
            "Fondo de emergencia completo",
            `Tu fondo de emergencias llegó a su meta.`,
            goal > 0 && emergencias >= goal,
            null,
            { current: Math.min(emergencias, goal), target: goal },
        ),
    ];
};
