import type { RuleUpdateRequest } from "../dto/belopets.request.dto.js";
import { formatUSD as f } from "./money.js";

const PERCENTS = [10, 15, 20, 25] as const;

/** Lo que una frase pide, sin validar todavía (sale del LLM o del respaldo). */
export interface RuleDraft {
    readonly petType?: "taxie" | "piggie" | "spike" | undefined;
    readonly percent?: number | undefined;
    readonly maxPerMonth?: number | undefined;
    readonly minFree?: number | undefined;
    readonly maxToYield?: number | undefined;
    readonly mode?: "cauteloso" | "equilibrado" | "intenso" | undefined;
    readonly duplicates?: boolean | undefined;
    readonly unused?: boolean | undefined;
}

const num = (s: string | undefined): number | undefined => {
    if (!s) return undefined;
    const n = Number(s.replace(/[,$\s]/g, ""));
    return Number.isFinite(n) ? n : undefined;
};

/** Respaldo sin LLM: reconoce las frases típicas de la demo. */
export function keywordRule(text: string): RuleDraft | null {
    const t = text.toLowerCase();
    const percent = num(t.match(/(\d{1,2})\s*%/)?.[1]);
    const monthly = num(t.match(/(?:m[aá]s de|tope de|hasta)\s*\$?\s*([\d.,]+)\s*(?:usd|d[oó]lares)?\s*(?:al|por|cada)\s*mes/)?.[1]);
    if (percent !== undefined && /impuest|pago|guarda|separa|aparta/.test(t)) {
        return { petType: "taxie", percent, maxPerMonth: monthly };
    }
    const keep = num(t.match(/deja(?:r|me)?\s*(?:siempre\s*)?\$?\s*([\d.,]+)/)?.[1]);
    const yieldMax = num(t.match(/(?:mueve|mover|pon(?:er)?)\s*(?:hasta|m[aá]ximo)?\s*\$?\s*([\d.,]+)\s*a\s*rend/)?.[1]);
    if (keep !== undefined || yieldMax !== undefined || /rendimiento|rendir|ahorr/.test(t)) {
        const mode = /cautel/.test(t) ? "cauteloso" : /intens/.test(t) ? "intenso" : /equilibr/.test(t) ? "equilibrado" : undefined;
        if (keep === undefined && yieldMax === undefined && !mode) return null;
        return { petType: "piggie", minFree: keep, maxToYield: yieldMax, mode };
    }
    if (/duplicad|repetid/.test(t)) return { petType: "spike", duplicates: !/no\s+me\s+avis|ignora/.test(t) };
    if (/no\s+us|sin\s+uso/.test(t)) return { petType: "spike", unused: true };
    return null;
}

/** Convierte el borrador en una regla válida para `POST /rules`; anota lo que no se puede guardar. */
export function toRuleUpdate(draft: RuleDraft): { update: RuleUpdateRequest | null; notes: string[] } {
    const notes: string[] = [];
    switch (draft.petType) {
        case "taxie": {
            const percent = PERCENTS.find((p) => p === draft.percent);
            if (draft.percent !== undefined && percent === undefined) {
                notes.push(`Taxie separa 10, 15, 20 o 25%: ${draft.percent}% no está entre las opciones.`);
            }
            const maxPerMonth = draft.maxPerMonth !== undefined && draft.maxPerMonth > 0 ? Math.round(draft.maxPerMonth) : undefined;
            if (percent === undefined && maxPerMonth === undefined) return { update: null, notes };
            return {
                update: {
                    petType: "taxie",
                    rules: { ...(percent !== undefined ? { percent } : {}), ...(maxPerMonth !== undefined ? { maxPerMonth } : {}) },
                },
                notes,
            };
        }
        case "piggie": {
            const rules = {
                ...(draft.minFree !== undefined && draft.minFree >= 0 ? { minFree: Math.round(draft.minFree) } : {}),
                ...(draft.maxToYield !== undefined && draft.maxToYield > 0 ? { maxToYield: Math.round(draft.maxToYield) } : {}),
                ...(draft.mode ? { mode: draft.mode } : {}),
            };
            return { update: Object.keys(rules).length ? { petType: "piggie", rules } : null, notes };
        }
        case "spike": {
            const rules = {
                ...(draft.duplicates !== undefined ? { duplicates: draft.duplicates } : {}),
                ...(draft.unused !== undefined ? { unused: draft.unused } : {}),
            };
            return { update: Object.keys(rules).length ? { petType: "spike", rules } : null, notes };
        }
        default:
            return { update: null, notes };
    }
}

/** "Así entendí tu regla": lo escribe el código a partir de la regla, no el LLM. */
export function describeRule(update: RuleUpdateRequest): string {
    switch (update.petType) {
        case "taxie": {
            const { percent, maxPerMonth } = update.rules;
            const parts = [
                percent !== undefined ? `Taxie separa el ${percent}% de cada pago para impuestos` : "Taxie sigue con tu porcentaje actual",
                maxPerMonth !== undefined ? `nunca más de ${f(maxPerMonth)} al mes` : null,
            ];
            return `${parts.filter(Boolean).join(", pero ")}. Es una estimación, no asesoría fiscal.`;
        }
        case "piggie": {
            const { minFree, maxToYield, mode } = update.rules;
            const parts = [
                minFree !== undefined ? `deja siempre ${f(minFree)} libres` : null,
                maxToYield !== undefined ? `mueve hasta ${f(maxToYield)} a rendimiento por pago` : null,
                mode ? `en modo ${mode}` : null,
            ].filter(Boolean);
            return `Piggie ${parts.join(", ")}.`;
        }
        case "spike": {
            const { duplicates, unused } = update.rules;
            const parts = [
                duplicates !== undefined ? (duplicates ? "te avisa de cobros duplicados" : "deja de avisarte de cobros duplicados") : null,
                unused !== undefined ? (unused ? "te avisa de suscripciones que no usas" : "deja de avisarte de suscripciones sin uso") : null,
            ].filter(Boolean);
            return `Spike ${parts.join(" y ")}.`;
        }
    }
}
