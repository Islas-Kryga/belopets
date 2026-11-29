import type { VoiceIntent } from "../types/index.js";

/**
 * "Apruébalo", "sí, dale", "hazlo" (pero no "¿qué tengo por aprobar?"): se detecta
 * con una regla fija ANTES del LLM. La seguridad no depende del modelo: esta
 * intención nunca mueve dinero.
 */
export const APPROVE_RE = /\b(apru[eé]b|(?<!por )aprob|autoriz|confirm[oa]|dale\b|h[aá]zlo|mu[eé]velo|ejec[uú]t)/i;

/** El orden importa: "me llegó un pago, ¿qué me recomiendas?" es pago, no consejo. */
const KEYWORDS: ReadonlyArray<readonly [VoiceIntent, RegExp]> = [
    ["memoria", /(qu[eé] sabes de m[ií]|me conoces|qu[eé] recuerdas)/i],
    ["pago_recibido", /\b(pago\b|me pagaron|me lleg[oó]|lleg[oó] (plata|dinero)|ingreso)/i],
    ["proximos_cobros", /(pr[oó]xim[oa]s? (cobro|pago)|vence|factura|qu[eé] (tengo|debo) que pagar|qu[eé] me van a cobrar)/i],
    ["pendientes", /(pendiente|por aprobar|propuesta|qu[eé] me propon)/i],
    ["pesos", /\b(peso|mxn|tasa|d[oó]lar|cambio|convert)/i],
    ["saldo", /\b(cu[aá]nto tengo|saldo|libre|disponible|cu[aá]nta plata|cu[aá]nto dinero)/i],
    ["impuestos", /\b(impuest|tax|fiscal|separ)/i],
    ["ahorro", /\b(ahorr|rend|piggie|guardar|invert|emergencia)/i],
    ["suscripciones", /\b(suscrip|cobro|spike|tarjeta|duplic|netflix|m[uú]sica)/i],
    ["gastos", /\b(gast|moviment|transacc|compr|en qu[eé] se me va)/i],
    ["progreso", /\b(racha|nivel|xp|misi[oó]n|reto|c[oó]mo voy)/i],
    ["reglas", /\b(regla|config)/i],
    ["consejo", /\b(consejo|recomi|qu[eé] (me sugieres|har[ií]as)|mejorar|tip)/i],
    ["saludo", /^\s*(hola|buen[oa]s|hey|qu[eé] tal|gracias|c[oó]mo est[aá]s)/i],
];

/** Respaldo sin LLM: mismas palabras clave que el Belo Bot del frontend. */
export function keywordIntent(text: string): VoiceIntent {
    if (APPROVE_RE.test(text)) return "aprobar";
    return KEYWORDS.find(([, re]) => re.test(text))?.[0] ?? "otro";
}
