import type { NotificationResponseDTO } from "../dto/index.js";
import { BILL_DUE_SOON_DAYS } from "../engine/catalog.js";
import { formatLocal, localDueSoon } from "../engine/fxBudget.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { getFxService } from "./getFx.service.js";
import { getStreakService } from "./getStreak.service.js";
import { listProposalsService } from "./listProposals.service.js";
import { listRecommendationsService } from "./listRecommendations.service.js";

type Draft = Omit<NotificationResponseDTO, "read">;
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/**
 * `GET /notifications`: avisos sacados del estado, cada uno con un botón que
 * lleva a resolverlo. Ninguno mueve dinero: solo llevan a la pantalla.
 */
export const listNotificationsService = async (userId: string, now = new Date()): Promise<NotificationResponseDTO[]> => {
    const state = getBelopetsState(userId);
    const pending = (await listProposalsService(userId)).filter((p) => p.status === "pending" && !p.auditorBlocked);
    const fxPending = pending.some((p) => p.rule === "FX_BUDGET");
    const [fx, streak, recs] = await Promise.all([getFxService(now), getStreakService(userId), listRecommendationsService(userId)]);
    const out: Draft[] = [];

    if (pending.length > 0) {
        out.push({
            id: `propuestas-${pending.at(-1)?.id}`,
            title: `Tienes ${pending.length} ${plural(pending.length, "propuesta", "propuestas")} por aprobar`,
            body: "Nada se mueve hasta que tú apruebes.",
            cta: { label: "Revisar", href: "/chat#por-aprobar" },
        });
    }
    if (fx.better) {
        out.push({
            id: `fx-${now.toISOString().slice(0, 10)}`,
            title: "Hoy tu dólar rinde más",
            body: `1 USD = ${fx.current} MXN, ${fx.diffPercent}% más que el promedio de 7 días (${fx.average7d}). Tasas simuladas.`,
            cta: { label: "Ver propuesta", href: fxPending ? "/chat#por-aprobar" : "/#pesos" },
        });
    }
    for (const b of localDueSoon(state.localBills)) {
        out.push({
            id: `pago-${b.id}`,
            title: `${b.name} vence en ${b.dueInDays} días`,
            body: `Son ${formatLocal(b.amount)}. Spike revisa si te alcanzan los pesos.`,
            cta: { label: "Ver mis pesos", href: "/#pesos" },
        });
    }
    for (const b of state.bills.filter((x) => !x.paid && x.dueInDays <= BILL_DUE_SOON_DAYS)) {
        out.push({ id: `pago-${b.id}`, title: `${b.name} vence pronto`, body: "Spike te propone pagarlo a tiempo.", cta: { label: "Revisar", href: "/chat#por-aprobar" } });
    }
    if (!streak.doneThisQuincena && streak.daysLeft <= 3) {
        out.push({
            id: `racha-${streak.nextDeadline}`,
            title: `Tu racha vence en ${streak.daysLeft} ${plural(streak.daysLeft, "día", "días")}`,
            body: "Separa impuestos o ahorra algo esta quincena para no perderla.",
            cta: { label: "Ver mi racha", href: "/#racha" },
        });
    }
    if (recs[0]) out.push({ id: recs[0].id, title: recs[0].title, body: recs[0].body, cta: recs[0].cta });

    return out.map((n) => ({ ...n, read: state.notificationsRead.includes(n.id) }));
};

/** `POST /notifications/:id/read`. */
export const markNotificationReadService = async (userId: string, id: string): Promise<NotificationResponseDTO[]> => {
    const state = getBelopetsState(userId);
    if (!state.notificationsRead.includes(id)) state.notificationsRead = [...state.notificationsRead, id].slice(-100);
    return listNotificationsService(userId);
};
