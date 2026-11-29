import type { RecommendationResponseDTO } from "../dto/index.js";
import { UNUSED_SUB_DAYS, goalsOf } from "../engine/catalog.js";
import { formatUSD as f, round2 } from "../engine/money.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

/** Hasta 3 recomendaciones concretas sacadas de tus datos, cada una con su botón. Sin LLM. */
export const listRecommendationsService = async (userId: string): Promise<RecommendationResponseDTO[]> => {
    const state = getBelopetsState(userId);
    const { emergencias } = balancesOf(await loadBoxAccounts(userId));
    const goal = goalsOf(state.rules).emergencias;
    const out: RecommendationResponseDTO[] = [];

    for (const s of state.subscriptions.filter((x) => !x.cancelled && x.daysSinceLastUse >= UNUSED_SUB_DAYS)) {
        const rose = s.previousAmount && s.amount > s.previousAmount ? ` y subió de ${f(s.previousAmount)}` : "";
        out.push({
            id: `rec-sub-${s.id}`,
            title: `No usas ${s.name} hace ${s.daysSinceLastUse} días`,
            body: `Te cuesta ${f(s.amount)} al mes${rose}. Spike puede proponerte cancelarla; tú decides.`,
            cta: { label: "Revisar suscripción", href: "/pets#suscripciones" },
        });
    }
    for (const b of state.bills.filter((x) => !x.paid && x.amount > x.previousAmount)) {
        out.push({
            id: `rec-bill-${b.id}`,
            title: `${b.name} subió de ${f(b.previousAmount)} a ${f(b.amount)}`,
            body: `Vence en ${b.dueInDays} días. Revisa si el nuevo precio es correcto antes de pagarlo.`,
            cta: { label: "Ver próximos cobros", href: "/cajitas#proximos-cobros" },
        });
    }
    if (emergencias < goal) {
        out.push({
            id: "rec-emergencias",
            title: `Te faltan ${f(round2(goal - emergencias))} para tu fondo de emergencias`,
            body: "Piggie lo llena antes de mover plata a rendimiento.",
            cta: { label: "Ver cajitas", href: "/cajitas" },
        });
    }
    if (!state.rules.taxie.maxPerMonth) {
        out.push({
            id: "rec-taxie-tope",
            title: "Ponle un tope a Taxie",
            body: `Hoy separa el ${state.rules.taxie.percent}% de cada pago sin techo. Escribe una regla como "nunca más de $200 al mes".`,
            cta: { label: "Crear regla", href: "/configuracion#regla" },
        });
    }
    return out.slice(0, 3);
};
