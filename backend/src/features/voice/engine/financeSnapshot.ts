import { PET_CATALOG } from "../../belopets/engine/catalog.js";
import { formatLocal, localDueSoon, localShortfall } from "../../belopets/engine/fxBudget.js";
import { formatUSD as f, round2 } from "../../belopets/engine/money.js";
import { outOfFree } from "../../belopets/engine/rules.js";
import { getFxService } from "../../belopets/services/getFx.service.js";
import { getRulesService } from "../../belopets/services/getRules.service.js";
import { getSettingsService } from "../../belopets/services/getSettings.service.js";
import { getStreakService } from "../../belopets/services/getStreak.service.js";
import { listMemoryService } from "../../belopets/services/memory.service.js";
import { listMovementsService } from "../../belopets/services/listMovements.service.js";
import { listProposalsService } from "../../belopets/services/listProposals.service.js";
import { listRecommendationsService } from "../../belopets/services/listRecommendations.service.js";
import { listSubscriptionsService } from "../../belopets/services/listSubscriptions.service.js";
import { balancesOf, loadBoxAccounts } from "../../belopets/services/loadBoxAccounts.service.js";
import { getMissionsService } from "../../belopets/services/missions.service.js";
import { listMoodsService } from "../../belopets/services/moods.service.js";
import { getBelopetsState } from "../../belopets/state/belopetsStore.js";
import type { Proposal } from "../../belopets/types/index.js";

const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
export const pendingOf = (list: readonly Proposal[]): Proposal[] => list.filter((p) => p.status === "pending");

/** Lo que queda libre si se aprueba todo lo que sale de la cajita libre. */
export const freeAfter = (free: number, pending: readonly Proposal[]): number =>
    round2(free - pending.reduce((sum, p) => sum + outOfFree(p.effect), 0));

/** "Taxie propone separar $75 para impuestos, Piggie mover $100 a rendimiento y Spike congelar…". */
export function describeProposals(pending: readonly Proposal[]): string {
    const ok = pending.filter((p) => !p.auditorBlocked).map((p) => `${PET_CATALOG[p.petType].name} ${lowerFirst(p.title)}`);
    const list = ok.length > 1 ? `${ok.slice(0, -1).join(", ")} y ${ok.at(-1)}` : (ok[0] ?? "");
    const blocked = pending
        .filter((p) => p.auditorBlocked)
        .map((p) => `El Auditor detuvo a ${PET_CATALOG[p.petType].name}: ${lowerFirst(p.auditorBlocked ?? "")}`);
    return [list && `${list.replace(/^(\S+) /, "$1 propone ")}.`, ...blocked].filter(Boolean).join(" ");
}

const days = (n: number): string => (n === 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`);

/**
 * Todo lo que Pulpi puede contar, ya calculado y formateado por código. El LLM
 * solo elige qué decir de aquí; no calcula ni inventa cifras.
 */
export async function buildFinanceSnapshot(
    userId: string,
    now = new Date(),
): Promise<{ facts: Record<string, string>; money: Record<"libre" | "impuestos" | "rindiendo" | "emergencias", string> }> {
    const state = getBelopetsState(userId);
    const [settings, b, rules, subs, proposals, fx, streak, missions, moods, recs, memory, movements] = await Promise.all([
        getSettingsService(userId),
        loadBoxAccounts(userId).then(balancesOf),
        getRulesService(userId),
        listSubscriptionsService(userId),
        listProposalsService(userId),
        getFxService(now),
        getStreakService(userId, now),
        getMissionsService(userId, now),
        listMoodsService(userId, now),
        listRecommendationsService(userId),
        listMemoryService(userId),
        listMovementsService(userId),
    ]);
    const pending = pendingOf(proposals);
    const active = subs.filter((s) => !s.cancelled);
    const upcoming = [
        ...active.filter((s) => s.nextChargeInDays !== undefined).map((s) => ({ name: s.name, amount: f(s.amount), in: s.nextChargeInDays! })),
        ...state.bills.filter((x) => !x.paid).map((x) => ({ name: x.name, amount: f(x.amount), in: x.dueInDays })),
        ...state.localBills.filter((x) => !x.paid).map((x) => ({ name: x.name, amount: formatLocal(x.amount), in: x.dueInDays })),
    ].sort((x, y) => x.in - y.in);
    const { taxie, piggie } = rules;
    const dueTotal = round2(localDueSoon(state.localBills).reduce((s, x) => s + x.amount, 0));
    const shortfall = localShortfall(state.localBalance, state.localBills);
    const fxPending = pending.find((p) => p.rule === "FX_BUDGET");
    const money = { libre: f(b.disponible), impuestos: f(b.impuestos), rindiendo: f(b.rendimiento), emergencias: f(b.emergencias) };

    const facts: Record<string, string> = {
        nombre: settings.name,
        estado: state.paused ? "Tus pets están en pausa: no proponen nada hasta que los reactives." : "Tus pets están activos.",
        saldo: `Tienes ${money.libre} libres para usar. Separados para impuestos, ${money.impuestos}. Rindiendo, ${money.rindiendo}. En el fondo de emergencias, ${money.emergencias} de una meta de ${f(piggie.emergencyGoal)}. Con todo lo reservado, tu total es ${f(round2(b.disponible + b.impuestos + b.rendimiento + b.emergencias))}. Saldos simulados en USDT.`,
        propuestas_pendientes: pending.length
            ? `${describeProposals(pending)} Si apruebas todo, te quedan ${f(freeAfter(b.disponible, pending))} libres.`
            : "No hay nada por aprobar.",
        regla_taxie: `Taxie separa ${taxie.percent}% de cada pago para impuestos${taxie.maxPerMonth ? `, con tope de ${f(taxie.maxPerMonth)} al mes` : ", sin tope"}.`,
        regla_piggie: `Piggie deja al menos ${f(piggie.minFree)} libres y mueve hasta ${f(piggie.maxToYield)} por pago a rendimiento, en modo ${piggie.mode}.`,
        topes: "Ningún pet mueve más de $500 por movimiento ni $1,000 al día, y nada se mueve sin tu aprobación.",
        suscripciones: active.length
            ? `${active
                  .map((s) => `${s.name} ${f(s.amount)} al mes${s.chargesThisMonth > 1 && !s.duplicateFrozen ? ", cobró dos veces este mes" : ""}${s.daysSinceLastUse >= 60 ? `, sin uso hace ${s.daysSinceLastUse} días` : ""}${s.previousAmount && s.amount > s.previousAmount ? `, subió de ${f(s.previousAmount)}` : ""}`)
                  .join("; ")}. En total ${f(round2(active.reduce((s, x) => s + x.amount, 0)))} al mes.`
            : "No tienes suscripciones activas.",
        proximos_cobros: upcoming.length ? upcoming.slice(0, 4).map((u) => `${u.name} ${u.amount} ${days(u.in)}`).join("; ") + "." : "No tienes cobros próximos.",
        pesos: `Tienes ${formatLocal(state.localBalance)} para tus pagos en pesos. ${
            shortfall > 0
                ? `Los de esta semana suman ${formatLocal(dueTotal)}: te faltan ${formatLocal(shortfall)}.${fxPending ? ` Spike te propuso convertir ${fxPending.amount} USDT para cubrirlo; está en pantalla para que lo apruebes.` : ""}`
                : `Te alcanzan para los de esta semana (${formatLocal(dueTotal)}).`
        } Hoy 1 USD = ${fx.current} MXN y el promedio de 7 días es ${fx.average7d} (${fx.diffPercent}% de diferencia). Tasas simuladas.`,
        movimientos_recientes: movements.length
            ? movements.slice(0, 4).map((m) => `${m.description} ${m.amount < 0 ? "salió" : "entró"} ${f(Math.abs(m.amount))}`).join("; ") + "."
            : "Todavía no hay movimientos.",
        progreso: `Racha de ${streak.current} quincenas (la mejor, ${streak.best}); ${streak.doneThisQuincena ? "esta quincena ya cuenta" : `vence ${days(streak.daysLeft)} si no separas impuestos o ahorras`}. ${missions.xp.total} XP, nivel ${missions.xp.level}. Reto de hoy: ${missions.daily.title}${missions.daily.done ? ", ya cumplido" : ""}. El XP es por hábitos, nunca por montos.`,
        animo_pets: moods.map((m) => `${PET_CATALOG[m.petType].name} está ${m.mood}: ${m.reason}`).join(" "),
        recomendaciones: recs.length ? recs.map((r) => `${r.title}. ${r.body}`).join(" ") : "No tengo recomendaciones nuevas.",
        lo_que_sabes: memory.length ? memory.map((m) => m.fact).join(" ") : "Todavía no sabes nada de la persona.",
    };
    return { facts, money };
}
