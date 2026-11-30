import { DEMO_INCOME, PET_CATALOG } from "../../belopets/engine/catalog.js";
import { formatUSD as f } from "../../belopets/engine/money.js";
import { getStatusService } from "../../belopets/services/getStatus.service.js";
import { listProposalsService } from "../../belopets/services/listProposals.service.js";
import { listMemoryService } from "../../belopets/services/memory.service.js";
import { balancesOf, loadBoxAccounts } from "../../belopets/services/loadBoxAccounts.service.js";
import { simulateIncomeService } from "../../belopets/services/simulateIncome.service.js";
import type { Proposal } from "../../belopets/types/index.js";
import { conversationFor, remember, vary, type Exchange } from "../engine/conversation.js";
import { buildFinanceSnapshot, describeProposals, freeAfter, pendingOf } from "../engine/financeSnapshot.js";
import { APPROVE_RE, keywordIntent } from "../engine/intent.js";
import { askPupi } from "../engine/pupi.js";
import type { IntentSource, VoiceIntent } from "../types/index.js";

/** Lo que Pulpi dice cuando hay algo que aprobar. La voz nunca aprueba. */
export const LEFT_ON_SCREEN = "Te dejé la propuesta en pantalla. Revísala y toca Aprobar si estás de acuerdo.";

export interface VoiceTurnResult {
    readonly replyText: string;
    /** Propuestas pendientes que la pantalla de llamada debe mostrar. */
    readonly proposals: readonly Proposal[];
    readonly intent: VoiceIntent | "confirmacion" | "silencio";
    readonly intentSource: IntentSource | null;
    /** De dónde salió el texto: Pulpi (LLM validado) o su plantilla. */
    readonly replySource: "pupi" | "plantilla";
}

const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Respaldo sin LLM: la misma información en varias formas, para que Pulpi no
 * suene igual cada vez. La primera forma es la de siempre (los tests la usan).
 */
function templates(intent: VoiceIntent, snapshot: Awaited<ReturnType<typeof buildFinanceSnapshot>>): readonly string[] {
    const { facts: d, money } = snapshot;
    const { libre, impuestos, rindiendo, emergencias } = money;
    const name = d.nombre!;
    const reglas = `${d.regla_taxie} ${d.regla_piggie}`;
    switch (intent) {
        case "saludo":
            return [
                `¡Hola, ${name}! Soy Pulpi. Pregúntame por tu saldo, tus próximos cobros o cómo vas este mes.`,
                `¡Qué gusto oírte, ${name}! ¿Revisamos tu plata? Puedo contarte tu saldo, tus suscripciones o tus pesos.`,
                "Aquí estoy. ¿Quieres saber cuánto tienes libre o qué te toca pagar pronto?",
            ];
        case "saldo":
            return [
                `Tienes ${libre} libres. Además, ${impuestos} separados para impuestos y ${rindiendo} rindiendo.`,
                `Ahora mismo te quedan ${libre} libres para usar. Aparte tienes ${impuestos} para impuestos y ${rindiendo} poniéndose a rendir.`,
                `Va: libres tienes ${libre}. Reservados, ${impuestos} de impuestos y ${rindiendo} en rendimiento. ¿Quieres ver qué te toca pagar pronto?`,
            ];
        case "pendientes":
            return [d.propuestas_pendientes!, `Te cuento lo que está esperando tu sí: ${lowerFirst(d.propuestas_pendientes!)}`];
        case "impuestos":
            return [
                `${d.regla_taxie} Llevas ${impuestos} guardados para impuestos. Es una estimación, no asesoría fiscal.`,
                `Para impuestos llevas ${impuestos}. ${d.regla_taxie} Ojo, es una estimación.`,
            ];
        case "ahorro":
            return [
                `${d.regla_piggie} Hoy tienes ${rindiendo} rindiendo y ${libre} libres.`,
                `Piggie va bien: ${rindiendo} rindiendo y ${emergencias} en tu fondo de emergencias. Tú decides cada movimiento.`,
            ];
        case "suscripciones":
            return [`Spike vigila esto: ${d.suscripciones}`, `Tus suscripciones: ${lowerFirst(d.suscripciones!)} Si algo sobra, Spike te lo propone y tú decides.`];
        case "proximos_cobros":
            return [`Lo próximo que te toca: ${lowerFirst(d.proximos_cobros!)}`, `En tu calendario viene esto: ${lowerFirst(d.proximos_cobros!)} ¿Quieres que revise si te alcanza?`];
        case "pesos":
            return [d.pesos!, `En pesos: ${lowerFirst(d.pesos!)}`];
        case "gastos":
            return [`Tus últimos movimientos: ${lowerFirst(d.movimientos_recientes!)}`, `Esto es lo más reciente en tu cuenta: ${lowerFirst(d.movimientos_recientes!)}`];
        case "progreso":
            return [d.progreso!, `Vas así: ${lowerFirst(d.progreso!)}`];
        case "consejo":
            return [
                `Te diría esto: ${lowerFirst(d.recomendaciones!.split(". ").slice(0, 2).join(". "))}.`,
                `Una idea para ti: ${lowerFirst(d.recomendaciones!.split(". ").slice(0, 2).join(". "))}. No es asesoría, solo lo que veo en tus números.`,
            ];
        case "reglas":
            return [`${reglas} Puedes cambiarlas en Configuración.`, `Así trabajan tus pets: ${lowerFirst(reglas)} ${d.topes} Cámbialas cuando quieras en Configuración.`];
        case "memoria":
        case "aprobar":
        case "pago_recibido":
            return [""]; // se arman aparte: dependen de la memoria o de las propuestas
        case "otro":
            // Sin LLM y sin palabra clave: Pulpi siempre contesta con los
            // números reales, no con un saludo genérico. Las tres variantes
            // llevan cifras porque `vary` rota entre ellas.
            return [
                `Tienes ${libre} libres, ${impuestos} para impuestos y ${rindiendo} rindiendo. ${d.suscripciones} Puedo pasarte con Piggie, Taxie o Spike, o contarte tus próximos cobros.`,
                `Eso no lo tengo a mano, pero tus números sí: ${libre} libres, ${impuestos} para impuestos y ${rindiendo} rindiendo. Pregúntame por tu saldo, tus próximos cobros o tus suscripciones.`,
                `Mmm, de eso no sé. Lo que sí te digo: tienes ${libre} libres y ${rindiendo} rindiendo. Pregúntame por saldo, impuestos o suscripciones.`,
            ];
    }
}

/**
 * Un turno de la llamada con Pulpi. Las cifras salen de los servicios de
 * belopets (reglas fijas, Auditor, saldos); Gemini entiende la frase y la
 * cuenta con la voz de Pulpi, y su texto solo vale si cada número ya estaba en
 * los datos. Aprobar nunca pasa por la voz.
 *
 * `approvedProposalId`: la persona tocó Aprobar en pantalla durante la
 * llamada; Pulpi confirma por voz con el saldo después. No aprueba nada.
 */
export const voiceTurnService = async (
    userId: string,
    input: {
        readonly text: string;
        readonly approvedProposalId?: string | undefined;
        readonly sessionId?: string | undefined;
        /** El hilo que guarda el teléfono: sirve si esta instancia del servidor no lo tiene (Vercel). */
        readonly history?: readonly Exchange[] | undefined;
    },
    now = new Date(),
): Promise<VoiceTurnResult> => {
    const convo = conversationFor(userId, input.sessionId);
    if (convo.turns.length === 0 && input.history?.length) convo.turns = input.history.slice(-6);
    const free = async (): Promise<number> => balancesOf(await loadBoxAccounts(userId)).disponible;
    const done = (
        text: string,
        replyText: string,
        proposals: readonly Proposal[],
        intent: VoiceTurnResult["intent"],
        intentSource: IntentSource | null,
        replySource: VoiceTurnResult["replySource"] = "plantilla",
    ): VoiceTurnResult => {
        if (text || intent === "confirmacion") remember(convo, text || "(tocó Aprobar)", replyText);
        return { replyText, proposals, intent, intentSource, replySource };
    };

    if (input.approvedProposalId) {
        const proposal = (await listProposalsService(userId)).find((p) => p.id === input.approvedProposalId);
        const left = f(await free());
        const replyText =
            proposal?.status === "approved"
                ? vary(convo, "confirmacion", [
                      `Listo. ${PET_CATALOG[proposal.petType].name} ${lowerFirst(proposal.doneTitle)}. Te quedan ${left} libres.`,
                      `Hecho: ${PET_CATALOG[proposal.petType].name} ${lowerFirst(proposal.doneTitle)}. Ahora tienes ${left} libres.`,
                      `Perfecto. ${PET_CATALOG[proposal.petType].name} ${lowerFirst(proposal.doneTitle)}, y te quedan ${left} libres.`,
                  ])
                : `Tu saldo libre es ${left}.`;
        return done("", replyText, pendingOf(await listProposalsService(userId)), "confirmacion", null);
    }

    const text = input.text.trim();
    if (!text) {
        const replyText = vary(convo, "silencio", ["No te escuché bien. ¿Me lo repites?", "Se cortó un poquito. ¿Me lo dices otra vez?", "No alcancé a oírte. ¿Me repites?"]);
        return { replyText, proposals: [], intent: "silencio", intentSource: null, replySource: "plantilla" };
    }

    const paused = await getStatusService(userId);
    let pending = pendingOf(await listProposalsService(userId));

    // La regla fija va antes que cualquier LLM: pedir aprobar por voz nunca mueve plata.
    if (APPROVE_RE.test(text)) return done(text, approveReply(convo, paused, pending), pending, "aprobar", "guard");

    const snapshot = await buildFinanceSnapshot(userId, now);
    const pupi = await askPupi(text, snapshot.facts, convo.turns);
    const intent = pupi?.intent ?? keywordIntent(text);
    const source: IntentSource = pupi ? "gemini" : "keywords";

    if (intent === "aprobar") return done(text, approveReply(convo, paused, pending), pending, intent, source);

    if (intent === "pago_recibido") {
        if (paused) return done(text, "Tus pets están en pausa, así que no te propongo nada. Cuando los reactives, reviso tu pago.", pending, intent, source);
        const fresh = pending.length === 0;
        if (fresh) {
            // Demo: el pago entrante es simulado, igual que el botón "Simular pago entrante".
            await simulateIncomeService(userId);
            pending = pendingOf(await listProposalsService(userId));
        }
        const intro = fresh
            ? vary(convo, "pago-intro", [`Llegó tu pago de ${f(DEMO_INCOME.amount)}.`, `¡Buenas noticias! Entraron ${f(DEMO_INCOME.amount)}.`, `Ya veo tu pago de ${f(DEMO_INCOME.amount)}.`])
            : "Tienes propuestas de tu último pago.";
        if (pending.length === 0) return done(text, `${intro} Con tus reglas, tus pets no tienen nada que proponer. Tienes ${f(await free())} libres.`, pending, intent, source);
        return done(text, `${intro} ${describeProposals(pending)} Si apruebas todo, te quedan ${f(freeAfter(await free(), pending))} libres. ${LEFT_ON_SCREEN}`, pending, intent, source);
    }

    if (pupi?.reply) return done(text, pupi.reply, pending, intent, source, "pupi");

    if (intent === "memoria") {
        const known = (await listMemoryService(userId)).slice(0, 3).map((m) => lowerFirst(m.fact).replace(/\.$/, ""));
        const replyText = known.length
            ? `Esto sé de ti: ${known.join("; ")}. Puedes borrar cualquier dato en Lo que Pulpi sabe de ti.`
            : "Todavía no recuerdo nada de ti. Lo que aprenda lo vas a ver en Lo que Pulpi sabe de ti.";
        return done(text, replyText, pending, intent, source);
    }
    return done(text, vary(convo, intent, templates(intent, snapshot)), pending, intent, source);
};

function approveReply(convo: ReturnType<typeof conversationFor>, paused: boolean, pending: readonly Proposal[]): string {
    if (paused) return "Tus pets están en pausa: no se puede aprobar nada hasta que los reactives.";
    if (pending.length === 0) return "No hay nada por aprobar ahora. Cuando tus pets propongan algo, te lo dejo en pantalla.";
    return vary(convo, "aprobar", [
        `No puedo aprobar por voz. ${LEFT_ON_SCREEN}`,
        `Eso lo decides tú con un toque, no por voz. ${LEFT_ON_SCREEN}`,
        `Por seguridad, aprobar es solo en pantalla. ${LEFT_ON_SCREEN}`,
    ]);
}
