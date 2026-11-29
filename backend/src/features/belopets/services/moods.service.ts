import type { PetMoodResponseDTO } from "../dto/index.js";
import { goalsOf } from "../engine/catalog.js";
import { formatUSD as f } from "../engine/money.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { getStreakService } from "./getStreak.service.js";
import { listProposalsService } from "./listProposals.service.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

type Mood = PetMoodResponseDTO;
const REVIEW = { label: "Revisar", href: "/chat#por-aprobar" } as const;

/**
 * Ánimo de cada pet, sacado de reglas fijas sobre tu estado (sin LLM).
 * Prioridad: dormido → preocupado → atento (te espera) → feliz → tranquilo.
 */
export const listMoodsService = async (userId: string, now = new Date()): Promise<Mood[]> => {
    const state = getBelopetsState(userId);
    const pending = (await listProposalsService(userId)).filter((p) => p.status === "pending");
    const waits = (pet: Mood["petType"]) => pending.some((p) => p.petType === pet);
    const { emergencias, rendimiento } = balancesOf(await loadBoxAccounts(userId));
    const goal = goalsOf(state.rules).emergencias;
    const streak = await getStreakService(userId, now);
    const duplicate = state.subscriptions.find((s) => s.chargesThisMonth > 1 && !s.duplicateFrozen && !s.cancelled);

    const mood = (petType: Mood["petType"], ...cases: [boolean, Mood["mood"], string, Mood["cta"]][]): Mood => {
        if (state.paused) return { petType, mood: "dormido", reason: "Pausaste a todos. Descansa hasta que lo reactives.", cta: null };
        if (!state.pets[petType].enabled) return { petType, mood: "dormido", reason: "Está apagado.", cta: { label: "Encender", href: "/pets" } };
        const [, m, reason, cta] = cases.find(([when]) => when) ?? [true, "tranquilo", "Todo en calma.", null];
        return { petType, mood: m, reason, cta };
    };

    return [
        mood(
            "taxie",
            [!streak.doneThisQuincena && streak.daysLeft <= 3, "preocupado", `Tu racha vence en ${streak.daysLeft} días y esta quincena no has separado impuestos.`, REVIEW],
            [waits("taxie"), "atento", "Te propuso separar impuestos y espera tu decisión.", REVIEW],
            [streak.doneThisQuincena, "feliz", "Ya separaste impuestos esta quincena.", null],
            [true, "tranquilo", "Espera tu próximo pago para proponerte algo.", null],
        ),
        mood(
            "piggie",
            [emergencias < goal, "preocupado", `Tu fondo de emergencias va en ${f(emergencias)} de ${f(goal)}.`, { label: "Ver cajitas", href: "/cajitas" }],
            [waits("piggie"), "atento", "Tiene una idea para tu plata quieta y espera tu decisión.", REVIEW],
            [rendimiento > 0, "feliz", "Tu fondo está completo y tu plata quieta ya rinde.", null],
            [true, "tranquilo", "Tu fondo está completo.", null],
        ),
        mood(
            "spike",
            [duplicate !== undefined, "preocupado", `${duplicate?.name ?? "Una suscripción"} te cobró dos veces este mes.`, REVIEW],
            [waits("spike"), "atento", "Tiene algo para que revises.", REVIEW],
            [true, "feliz", "Tus suscripciones están en orden.", null],
        ),
    ];
};
