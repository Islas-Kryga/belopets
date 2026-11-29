import type { RuleUpdateRequest } from "./belopets.request.dto.js";

/** Respuesta de `POST /rules/parse`: tarjeta "Así entendí tu regla". No guarda nada. */
export interface ParsedRuleResponseDTO {
    /** Texto para confirmar, escrito por el código; `null` si no se entendió. */
    readonly understood: string | null;
    /** Lo que se manda a `POST /rules` si la persona confirma. */
    readonly update: RuleUpdateRequest | null;
    /** Partes de la frase que no se pudieron guardar. */
    readonly notes: readonly string[];
    readonly source: "llm" | "palabras-clave";
}
