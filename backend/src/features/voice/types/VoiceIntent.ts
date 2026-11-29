/** Lo único que decide el LLM en una llamada: a qué tema va la frase. Nunca montos. */
export const VOICE_INTENTS = [
    "saldo",
    "pago_recibido",
    "ahorro",
    "impuestos",
    "suscripciones",
    "reglas",
    "memoria",
    "aprobar",
    "otro",
] as const;

export type VoiceIntent = (typeof VOICE_INTENTS)[number];

/** Quién decidió la intención: la regla fija de aprobación, Gemini o las palabras clave. */
export type IntentSource = "guard" | "gemini" | "keywords";
