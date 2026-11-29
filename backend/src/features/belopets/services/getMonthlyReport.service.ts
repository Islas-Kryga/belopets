import { geminiJson } from "../../../core/llm/geminiJson.js";
import type { MonthlyReportResponseDTO, WeeklyReportResponseDTO } from "../dto/index.js";
import { YIELD_RATE } from "../engine/catalog.js";
import { formatUSD as f, round2 } from "../engine/money.js";
import { BelopetsMapper } from "../mappers/belopets.mapper.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import type { RuleId } from "../types/index.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";
import { listMovementsService } from "./listMovements.service.js";
import { listRecommendationsService } from "./listRecommendations.service.js";

type Line = MonthlyReportResponseDTO["debate"][number];
type Totals = MonthlyReportResponseDTO["totals"];

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const PETS = new Set(["taxie", "piggie", "spike"]);
const monthOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Bogota" }).slice(0, 7);

type Unit = "mes" | "semana";
const system = (unit: Unit) =>
    `Escribes el debate ${unit === "mes" ? "mensual" : "semanal"} de una app de finanzas. Taxie (impuestos), Piggie (ahorro) y Spike (suscripciones) ` +
    `conversan sobre ${unit === "mes" ? "el mes" : "la semana"} de la persona,` + " en español neutro, cálido y breve. Máximo 6 líneas de menos de 160 caracteres. " +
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
const THIS: Record<Unit, string> = { mes: "este mes", semana: "esta semana" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function templateDebate(t: Totals, percent: number, unit: Unit = "mes"): Line[] {
    const here = THIS[unit];
    return [
        {
            petType: "taxie",
            line: t.taxesSaved > 0
                ? `${cap(here)} separé ${f(t.taxesSaved)} para impuestos. Es una estimación, pero ya no te agarran desprevenida.`
                : `${cap(here)} no separé nada para impuestos. En tu próximo pago te propongo el ${percent}%.`,
        },
        {
            petType: "piggie",
            line: t.yieldMoved > 0
                ? `Yo puse ${f(t.yieldMoved)} a rendir. Con lo que ya rinde son ≈ ${f(t.yieldEarnedEstimate)} ${here}, estimado.`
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
const LEAKED_KEYS = /\b(tasaAnual|taxiePercent|taxesSaved|yieldMoved|yieldEarnedEstimate|subscriptionsSaved)\b/;
const CAMEL_CASE = /\b(?!MEXt\b)[a-z]+[A-Z][a-zA-Z]*\b/;
export function validDebate(raw: unknown, allowed: ReadonlySet<string>): Line[] | null {
    const lines = (raw as { lines?: unknown } | null)?.lines;
    if (!Array.isArray(lines) || lines.length < 2 || lines.length > 6) return null;
    const out: Line[] = [];
    for (const l of lines as { petType?: unknown; line?: unknown }[]) {
        if (typeof l.petType !== "string" || !PETS.has(l.petType) || typeof l.line !== "string") return null;
        const line = l.line.trim();
        if (!line || line.length > 200) return null;
        // El modelo a veces repite los nombres internos de los campos ("tasaAnual",
        // "taxesSaved"...): eso nunca se muestra al usuario, se cae a las plantillas.
        if (LEAKED_KEYS.test(line) || CAMEL_CASE.test(line)) return null;
        const figures = line.match(/\$\s?\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:[.,]\d+)?\s?%/g) ?? [];
        if (figures.some((x) => !allowed.has(x.replace(/\s/g, "")))) return null;
        out.push({ petType: l.petType as Line["petType"], line });
    }
    return out;
}

/** Reporte de un periodo: totales por código, debate por LLM con respaldo en plantillas. */
async function buildReport(
    userId: string,
    unit: Unit,
    period: string,
    inMonth: (iso: string) => boolean,
): Promise<MonthlyReportResponseDTO> {
    const state = getBelopetsState(userId);
    const sum = (xs: number[]) => round2(xs.reduce((a, b) => a + b, 0));

    const movements = (await listMovementsService(userId))
        .map(BelopetsMapper.toMovementDTO)
        .filter((m) => m.status === "done" && inMonth(m.createdAt));
    const approved = state.proposals.filter((p) => p.status === "approved" && p.approvedAt && inMonth(p.approvedAt));
    const byRule = (...rules: RuleId[]) => sum(approved.filter((p) => rules.includes(p.rule)).map((p) => p.amount));
    const boxes = balancesOf(await loadBoxAccounts(userId));

    // Cuenta nueva (demo): sin movimientos ni propuestas el reporte salía todo en $0
    // aunque las cajitas ya muestran el mes sembrado. En ese caso el mes ES la siembra:
    // entró el pago, Taxie separó lo de impuestos y Piggie puso a rendir.
    const seeded =
        movements.length === 0 &&
        approved.length === 0 &&
        (boxes.disponible > 0 || boxes.impuestos > 0 || boxes.rendimiento > 0);
    const totals: Totals = {
        in: seeded ? boxes.disponible : sum(movements.filter((m) => m.direction === "in").map((m) => m.amount)),
        out: sum(movements.filter((m) => m.direction === "out").map((m) => m.amount)),
        taxesSaved: seeded ? boxes.impuestos : byRule("TAX_SPLIT"),
        yieldMoved: seeded ? boxes.rendimiento : byRule("IDLE_SWEEP"),
        yieldEarnedEstimate: round2(unit === "mes" ? (boxes.rendimiento * YIELD_RATE) / 12 : (boxes.rendimiento * YIELD_RATE * 7) / 365),
        subscriptionsSaved: byRule("DUPLICATE_SUB", "UNUSED_SUB"),
    };

    const highlights = [
        ...(totals.taxesSaved > 0 ? [`Taxie separó ${f(totals.taxesSaved)} para impuestos (estimación, no asesoría fiscal).`] : []),
        ...(totals.yieldMoved > 0 ? [`Piggie puso ${f(totals.yieldMoved)} a rendir en MEXt 4.50% anual.`] : []),
        ...(totals.subscriptionsSaved > 0 ? [`Spike frenó ${f(totals.subscriptionsSaved)} en cobros de suscripciones.`] : []),
        `Entraron ${f(totals.in)} y salieron ${f(totals.out)}.`,
    ];

    const percent = state.rules.taxie.percent;
    const allowed = new Set([
        ...[totals.in, totals.out, totals.taxesSaved, totals.yieldMoved, totals.yieldEarnedEstimate, totals.subscriptionsSaved].map(f),
        `${percent}%`,
        "4.50%",
        "4.5%",
    ]);
    // Al LLM se le mandan etiquetas en español, nunca los nombres internos de los
    // campos: antes el modelo repetía "tasaAnual" o "taxesSaved" tal cual en el debate.
    const facts = {
        Entraron: f(totals.in),
        Salieron: f(totals.out),
        "Separado para impuestos": f(totals.taxesSaved),
        "Puesto a rendir": f(totals.yieldMoved),
        "Rendimiento estimado": f(totals.yieldEarnedEstimate),
        "Frenado en suscripciones": f(totals.subscriptionsSaved),
        "Porcentaje que Taxie aparta": `${percent}%`,
        "Tasa anual de rendimiento": "4.50%",
    };
    const llm = await geminiJson<{ lines: unknown }>({ system: system(unit), user: JSON.stringify(facts), schema: SCHEMA, timeoutMs: 6_000 });
    const fromLlm = validDebate(llm, allowed);

    return {
        period,
        totals,
        debate: fromLlm ?? templateDebate(totals, percent, unit),
        highlights,
        source: fromLlm ? "llm" : "plantilla",
    };
}

/** Reporte del mes en hora de Bogotá. */
export const getMonthlyReportService = async (userId: string, now = new Date()): Promise<MonthlyReportResponseDTO> => {
    const month = monthOf(now);
    const [y, m] = month.split("-").map(Number) as [number, number];
    return buildReport(userId, "mes", `${MONTHS[m - 1]} ${y}`, (iso) => monthOf(new Date(iso)) === month);
};

const dayMonth = (d: Date) => {
    const [, m, day] = d.toLocaleDateString("en-CA", { timeZone: "America/Bogota" }).split("-").map(Number) as [number, number, number];
    return { day, month: MONTHS[m - 1] ?? "" };
};

/** Coach semanal: el mismo reporte sobre los últimos 7 días, con 3 recomendaciones. */
export const getWeeklyReportService = async (userId: string, now = new Date()): Promise<WeeklyReportResponseDTO> => {
    const from = now.getTime() - 7 * 86_400_000;
    const a = dayMonth(new Date(from + 86_400_000));
    const b = dayMonth(now);
    const period = a.month === b.month ? `semana del ${a.day} al ${b.day} de ${b.month}` : `semana del ${a.day} de ${a.month} al ${b.day} de ${b.month}`;
    const report = await buildReport(userId, "semana", period, (iso) => {
        const t = Date.parse(iso);
        return t > from && t <= now.getTime();
    });
    return { ...report, recommendations: await listRecommendationsService(userId) };
};
