import { DEMO_INCOME, PET_CATALOG } from "../../belopets/engine/catalog.js";
import { formatUSD as f, round2 } from "../../belopets/engine/money.js";
import { outOfFree } from "../../belopets/engine/rules.js";
import { getRulesService } from "../../belopets/services/getRules.service.js";
import { getStatusService } from "../../belopets/services/getStatus.service.js";
import { listProposalsService } from "../../belopets/services/listProposals.service.js";
import { listSubscriptionsService } from "../../belopets/services/listSubscriptions.service.js";
import { listMemoryService } from "../../belopets/services/memory.service.js";
import { balancesOf, loadBoxAccounts } from "../../belopets/services/loadBoxAccounts.service.js";
import { simulateIncomeService } from "../../belopets/services/simulateIncome.service.js";
import type { Proposal } from "../../belopets/types/index.js";
import { classifyIntent } from "../engine/intent.js";
import type { IntentSource, VoiceIntent } from "../types/index.js";

/** Lo que Belo Bot dice cuando hay algo que aprobar. La voz nunca aprueba. */
export const LEFT_ON_SCREEN = "Te dejé la propuesta en pantalla. Revísala y toca Aprobar si estás de acuerdo.";

export interface VoiceTurnResult {
    readonly replyText: string;
    /** Propuestas pendientes que la pantalla de llamada debe mostrar. */
    readonly proposals: readonly Proposal[];
    readonly intent: VoiceIntent | "confirmacion" | "silencio";
    readonly intentSource: IntentSource | null;
}

const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const pendingOf = (list: readonly Proposal[]): Proposal[] => list.filter((p) => p.status === "pending");

/** Lo que queda libre si se aprueba todo lo que sale de la cajita libre. */
const freeAfter = (free: number, pending: readonly Proposal[]): number =>
    round2(free - pending.reduce((sum, p) => sum + outOfFree(p.effect), 0));

/** "Taxie propone separar $75 para impuestos, Piggie mover $100 a rendimiento y Spike congelar…". Corto: cabe en ≈ 20 s. */
function describeProposals(pending: readonly Proposal[]): string {
    const ok = pending.filter((p) => !p.auditorBlocked).map((p) => `${PET_CATALOG[p.petType].name} ${lowerFirst(p.title)}`);
    const list = ok.length > 1 ? `${ok.slice(0, -1).join(", ")} y ${ok.at(-1)}` : (ok[0] ?? "");
    const blocked = pending
        .filter((p) => p.auditorBlocked)
        .map((p) => `El Auditor detuvo a ${PET_CATALOG[p.petType].name}: ${lowerFirst(p.auditorBlocked ?? "")}`);
    return [list && `${list.replace(/^(\S+) /, "$1 propone ")}.`, ...blocked].filter(Boolean).join(" ");
}

/**
 * Un turno de la llamada. El LLM solo elige la intención; las respuestas y los
 * montos salen de los servicios de belopets (reglas fijas, Auditor, saldos).
 * Respuestas cortas (≈ 20 s hablados como máximo) y con el saldo después
 * cuando hablan de plata.
 *
 * `approvedProposalId`: la persona tocó Aprobar en pantalla durante la
 * llamada; Belo Bot confirma por voz con el saldo después. No aprueba nada.
 */
export const voiceTurnService = async (
    userId: string,
    input: { readonly text: string; readonly approvedProposalId?: string | undefined },
): Promise<VoiceTurnResult> => {
    const free = async (): Promise<number> => balancesOf(await loadBoxAccounts(userId)).disponible;

    if (input.approvedProposalId) {
        const proposal = (await listProposalsService(userId)).find((p) => p.id === input.approvedProposalId);
        const left = await free();
        const replyText =
            proposal?.status === "approved"
                ? `Listo. ${PET_CATALOG[proposal.petType].name} ${lowerFirst(proposal.doneTitle)}. Te quedan ${f(left)} libres.`
                : `Tu saldo libre es ${f(left)}.`;
        return { replyText, proposals: pendingOf(await listProposalsService(userId)), intent: "confirmacion", intentSource: null };
    }

    const text = input.text.trim();
    if (!text) {
        return { replyText: "No te escuché bien. ¿Me lo repites?", proposals: [], intent: "silencio", intentSource: null };
    }

    const { intent, source } = await classifyIntent(text);
    const paused = await getStatusService(userId);
    let pending = pendingOf(await listProposalsService(userId));
    const reply = (replyText: string): VoiceTurnResult => ({ replyText, proposals: pending, intent, intentSource: source });

    switch (intent) {
        case "saldo": {
            const b = balancesOf(await loadBoxAccounts(userId));
            return reply(`Tienes ${f(b.disponible)} libres. Además, ${f(b.impuestos)} separados para impuestos y ${f(b.rendimiento)} rindiendo.`);
        }

        case "pago_recibido": {
            if (paused) return reply("Tus pets están en pausa, así que no te propongo nada. Cuando los reactives, reviso tu pago.");
            const fresh = pending.length === 0;
            if (fresh) {
                // Demo: el pago entrante es simulado, igual que el botón "Simular pago entrante".
                await simulateIncomeService(userId);
                pending = pendingOf(await listProposalsService(userId));
            }
            const intro = fresh ? `Llegó tu pago de ${f(DEMO_INCOME.amount)}.` : "Tienes propuestas de tu último pago.";
            if (pending.length === 0) return reply(`${intro} Con tus reglas, tus pets no tienen nada que proponer. Tienes ${f(await free())} libres.`);
            return reply(`${intro} ${describeProposals(pending)} Si apruebas todo, te quedan ${f(freeAfter(await free(), pending))} libres. ${LEFT_ON_SCREEN}`);
        }

        case "aprobar":
            if (paused) return reply("Tus pets están en pausa: no se puede aprobar nada hasta que los reactives.");
            if (pending.length === 0) return reply("No hay nada por aprobar ahora. Cuando tus pets propongan algo, te lo dejo en pantalla.");
            return reply(`No puedo aprobar por voz. ${LEFT_ON_SCREEN}`);

        case "impuestos": {
            const rules = await getRulesService(userId);
            const b = balancesOf(await loadBoxAccounts(userId));
            return reply(`Taxie separa ${rules.taxie.percent}% de cada pago. Llevas ${f(b.impuestos)} guardados para impuestos. Es una estimación, no asesoría fiscal.`);
        }

        case "ahorro": {
            const { piggie } = await getRulesService(userId);
            const b = balancesOf(await loadBoxAccounts(userId));
            return reply(
                `Piggie deja al menos ${f(piggie.minFree)} libres y mueve hasta ${f(piggie.maxToYield)} por pago a rendimiento. Hoy tienes ${f(b.rendimiento)} rindiendo y ${f(b.disponible)} libres.`,
            );
        }

        case "suscripciones": {
            const subs = await listSubscriptionsService(userId);
            const dup = subs.filter((s) => s.chargesThisMonth > 1 && !s.duplicateFrozen && !s.cancelled).length;
            const unused = subs.filter((s) => s.daysSinceLastUse >= 60 && !s.cancelled).length;
            return reply(`Spike vigila ${subs.length} suscripciones: ${dup} con cobro duplicado y ${unused} sin uso en 60 días. Si quieres congelar algo, te lo propone para que lo apruebes.`);
        }

        case "reglas": {
            const r = await getRulesService(userId);
            return reply(
                `Taxie separa ${r.taxie.percent}% de cada pago. Piggie deja ${f(r.piggie.minFree)} libres y mueve hasta ${f(r.piggie.maxToYield)}. Spike ${r.spike.duplicates ? "avisa de cobros duplicados" : "está sin reglas activas"}. Puedes cambiarlas en Configuración.`,
            );
        }

        case "memoria": {
            const facts = (await listMemoryService(userId)).slice(0, 3).map((m) => lowerFirst(m.fact).replace(/\.$/, ""));
            if (facts.length === 0) return reply("Todavía no recuerdo nada de ti. Lo que aprenda lo vas a ver en Lo que Pupi sabe de ti.");
            return reply(`Esto sé de ti: ${facts.join("; ")}. Puedes borrar cualquier dato en Lo que Pupi sabe de ti.`);
        }

        case "otro": {
            // Memoria solo para personalizar el tono; nunca decide montos ni mueve dinero.
            const known = (await listMemoryService(userId)).find((m) => m.id === "mem-modo" || m.id === "mem-clientes");
            const personal = known ? ` Por lo que sé de ti, ${lowerFirst(known.fact)}` : "";
            return reply(`Puedo decirte tu saldo, revisar un pago que te llegó o contarte qué hacen Piggie, Taxie y Spike.${personal} ¿Qué necesitas?`);
        }
    }
};
