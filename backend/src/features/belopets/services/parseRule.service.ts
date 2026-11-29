import { geminiJson } from "../../../core/llm/geminiJson.js";
import type { ParsedRuleResponseDTO } from "../dto/index.js";
import { ruleUpdateSchema } from "../dto/belopets.request.dto.js";
import { describeRule, keywordRule, toRuleUpdate } from "../engine/ruleText.js";
import type { RuleDraft } from "../engine/ruleText.js";

const SYSTEM =
    "Traduces una frase de una persona a la regla de uno de sus pets financieros. " +
    "taxie: porcentaje de cada pago para impuestos (percent) y tope mensual en USD (maxPerMonth). " +
    "piggie: saldo libre que nunca se toca (minFree), máximo a rendimiento por pago (maxToYield) y modo. " +
    "spike: avisar de cobros duplicados (duplicates) o de suscripciones sin uso (unused). " +
    "Copia los números tal como los dijo la persona. No inventes campos que no dijo. Si no es una regla, petType = ninguno.";

const SCHEMA = {
    type: "OBJECT",
    properties: {
        petType: { type: "STRING", enum: ["taxie", "piggie", "spike", "ninguno"] },
        percent: { type: "NUMBER" },
        maxPerMonth: { type: "NUMBER" },
        minFree: { type: "NUMBER" },
        maxToYield: { type: "NUMBER" },
        mode: { type: "STRING", enum: ["cauteloso", "equilibrado", "intenso"] },
        duplicates: { type: "BOOLEAN" },
        unused: { type: "BOOLEAN" },
    },
    required: ["petType"],
};

/**
 * "Así entendí tu regla": el LLM solo entiende la frase; Zod valida la regla y
 * el texto lo escribe el código. No guarda nada: la persona confirma con `POST /rules`.
 */
export const parseRuleService = async (text: string): Promise<ParsedRuleResponseDTO> => {
    const llm = await geminiJson<Omit<RuleDraft, "petType"> & { petType?: string }>({ system: SYSTEM, user: text, schema: SCHEMA });
    const fromLlm = llm && llm.petType !== "ninguno" ? (llm as RuleDraft) : null;
    const byKeywords = keywordRule(text);
    // Si el LLM omite un número que sí está en la frase (p. ej. el tope mensual), lo completan las palabras clave.
    const draft =
        fromLlm && byKeywords?.petType === fromLlm.petType
            ? { ...byKeywords, ...Object.fromEntries(Object.entries(fromLlm).filter(([, v]) => v !== undefined && v !== null && v !== 0)) }
            : (fromLlm ?? byKeywords);
    const source = fromLlm ? "llm" : "palabras-clave";
    const { update, notes } = draft ? toRuleUpdate(draft) : { update: null, notes: [] };
    const valid = update ? ruleUpdateSchema.safeParse(update) : null;

    if (!valid?.success) {
        return {
            understood: null,
            update: null,
            notes: [...notes, "No entendí una regla en esa frase. Prueba: «guarda el 15% de cada pago, pero nunca más de $200 al mes»."],
            source,
        };
    }
    return { understood: describeRule(valid.data), update: valid.data, notes, source };
};
