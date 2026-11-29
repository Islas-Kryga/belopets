import { geminiJson } from "../../../core/llm/geminiJson.js";
import type { MonthlyReportResponseDTO } from "../dto/index.js";
import { YIELD_RATE } from "../engine/catalog.js";
import { formatUSD as f, round2 } from "../engine/money.js";
import { BelopetsMapper } from "../mappers/belopets.mapper.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { RuleId } from "../types/index.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";
import { listMovementsService } from "./listMovements.service.js";

type Line = MonthlyReportResponseDTO["debate"][number];
type Totals = MonthlyReportResponseDTO["totals"];

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const PETS = new Set(["taxie", "piggie", "spike"]);
const monthOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Bogota" }).slice(0, 7);

const SYSTEM =
    "Escribes el debate mensual de una app de finanzas. Taxie (impuestos), Piggie (ahorro) y Spike (suscripciones) " +
    "conversan sobre el mes de la persona, en español neutro, cálido y breve. Máximo 6 líneas de menos de 160 caracteres. " +
    "Usa SOLO las cifras dadas, escritas exactamente igual. No inventes cifras, no prometas ganancias ni des asesoría. " +
    "Impuestos y rendimiento son estimaciones. Nadie mueve dinero sin la aprobación de la persona.";

const SCHEMA = {
    type: "OBJECT",
    properties: {
        lines: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: { petType: { type: "STRING", enum: ["taxie", "piggie", "spike"] }, line: { type: "STRING" } },
                required: ["petType", "line"],
            },
        },
    },
    required: ["lines"],
};

/** Plantillas: el debate cuando no hay LLM o lo que respondió no pasa la validación. */
function templateDebate(t: Totals, percent: number): Line[] {
    return [
        {
            petType: "taxie",
            line: t.taxesSaved > 0
                ? `Este mes separé ${f(t.taxesSaved)} para impuestos. Es una estimación, pero ya no te agarran desprevenida.`
                : `Este mes no separé nada para impuestos. En tu próximo pago te propongo el ${percent}%.`,
        },
        {
            petType: "piggie",
            line: t.yieldMoved > 0
                ? `Yo puse ${f(t.yieldMoved)} a rendir. Con lo que ya rinde son ≈ ${f(t.yieldEarnedEstimate)} este mes, estimado.`
                : "Tu plata quieta todavía no rinde. Cuando llegue tu pago te propongo moverla.",
        },
        {
            petType: "spike",
            line: t.subscriptionsSaved > 0
                ? `Y yo frené ${f(t.subscriptionsSaved)} en cobros de suscripciones que no tocaba pagar.`
                : "Tus suscripciones estuvieron en orden. Sigo vigilando.",
        },
        { petType: "piggie", line: `Entraron ${f(t.in)} y salieron ${f(t.out)}. Nada se movió sin tu sí.` },
    ];
}

/** Acepta lo del LLM solo si cada cifra que escribe es una de las calculadas. */
export function validDebate(raw: unknown, allowed: ReadonlySet<string>): Line[] | null {
    const lines = (raw as { lines?: unknown } | null)?.lines;
    if (!Array.isArray(lines) || lines.length < 2 || lines.length > 6) return null;
    const out: Line[] = [];
    for (const l of lines as { petType?: unknown; line?: unknown }[]) {
        if (typeof l.petType !== "string" || !PETS.has(l.petType) || typeof l.line !== "string") return null;
        const line = l.line.trim();
        if (!line || line.length > 200) return null;
        const figures = line.match(/\$\s?\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:[.,]\d+)?\s?%/g) ?? [];
        if (figures.some((x) => !allowed.has(x.replace(/\s/g, "")))) return null;
        out.push({ petType: l.petType as Line["petType"], line });
    }
    return out;
}

/** Reporte del mes (hora de Bogotá): totales por código, debate por LLM con respaldo en plantillas. */
export const getMonthlyReportService = async (userId: string, now = new Date()): Promise<MonthlyReportResponseDTO> => {
    const state = getBelopetsState(userId);
    const month = monthOf(now);
    const inMonth = (iso: string) => monthOf(new Date(iso)) === month;
    const sum = (xs: number[]) => round2(xs.reduce((a, b) => a + b, 0));

    const movements = (await listMovementsService(userId))
        .map(BelopetsMapper.toMovementDTO)
        .filter((m) => m.status === "done" && inMonth(m.createdAt));
    const approved = state.proposals.filter((p) => p.status === "approved" && p.approvedAt && inMonth(p.approvedAt));
    const byRule = (...rules: RuleId[]) => sum(approved.filter((p) => rules.includes(p.rule)).map((p) => p.amount));
    const { rendimiento } = balancesOf(await loadBoxAccounts(userId));

    const totals: Totals = {
        in: sum(movements.filter((m) => m.direction === "in").map((m) => m.amount)),
        out: sum(movements.filter((m) => m.direction === "out").map((m) => m.amount)),
        taxesSaved: byRule("TAX_SPLIT"),
        yieldMoved: byRule("IDLE_SWEEP"),
        yieldEarnedEstimate: round2((rendimiento * YIELD_RATE) / 12),
        subscriptionsSaved: byRule("DUPLICATE_SUB", "UNUSED_SUB"),
    };

    const highlights = [
        ...(totals.taxesSaved > 0 ? [`Taxie separó ${f(totals.taxesSaved)} para impuestos (estimación, no asesoría fiscal).`] : []),
        ...(totals.yieldMoved > 0 ? [`Piggie puso ${f(totals.yieldMoved)} a rendir en MEXt 4.50% anual.`] : []),
        ...(totals.subscriptionsSaved > 0 ? [`Spike frenó ${f(totals.subscriptionsSaved)} en cobros de suscripciones.`] : []),
        `Entraron ${f(totals.in)} y salieron ${f(totals.out)}.`,
    ];

    const percent = state.rules.taxie.percent;
    const figures = { ...totals, taxiePercent: `${percent}%`, tasaAnual: "4.50%" };
    const allowed = new Set([
        ...[totals.in, totals.out, totals.taxesSaved, totals.yieldMoved, totals.yieldEarnedEstimate, totals.subscriptionsSaved].map(f),
        `${percent}%`,
        "4.50%",
        "4.5%",
    ]);
    const facts = Object.fromEntries(Object.entries(figures).map(([k, v]) => [k, typeof v === "number" ? f(v) : v]));
    const llm = await geminiJson<{ lines: unknown }>({ system: SYSTEM, user: JSON.stringify(facts), schema: SCHEMA, timeoutMs: 6_000 });
    const fromLlm = validDebate(llm, allowed);

    const [y, m] = month.split("-").map(Number) as [number, number];
    return {
        period: `${MONTHS[m - 1]} ${y}`,
        totals,
        debate: fromLlm ?? templateDebate(totals, percent),
        highlights,
        source: fromLlm ? "llm" : "plantilla",
    };
};
