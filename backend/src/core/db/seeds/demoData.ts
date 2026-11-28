/**
 * Datos demo para el jurado.
 *
 * Coinciden con el equipo que muestra `agent-console.html` (Piggie, Taxie y
 * Spike). La consola crea los que falten al cargar, así que este seed es
 * opcional pero deja la base lista sin abrir el navegador.
 *
 * Solo se insertan si no existen (idempotente por slug).
 */

export const DEMO_USER_ID = "general";

export interface DemoSubagent {
    readonly slug: string;
    readonly displayName: string;
    readonly description: string;
    readonly systemPrompt: string;
    readonly tools: readonly string[];
    readonly img: string | null;
}

export const DEMO_SUBAGENTS: readonly DemoSubagent[] = [
    {
        slug: "piggie",
        displayName: "Piggie",
        description:
            "Portafolio y ahorro: saldo disponible, posiciones, valor total de la cartera, riesgo y propuestas de apartado.",
        systemPrompt:
            "Eres Piggie, subagente de portafolio y ahorro. Usa get_balance, list_positions y get_risk_metrics para explicar el saldo, las posiciones, el valor total y el riesgo de la cartera. Nunca muevas dinero: solo propone y espera autorización explícita.",
        tools: ["get_balance", "list_positions", "get_risk_metrics"],
        img: null,
    },
    {
        slug: "taxie",
        displayName: "Taxie",
        description:
            "Fiscal y movimientos: historial de transacciones, depósitos e ingresos, y reserva de impuestos.",
        systemPrompt:
            "Eres Taxie, subagente fiscal. Usa list_transactions y get_balance para identificar depósitos e ingresos freelance y estimar la reserva fiscal. No emitas declaraciones ni prometas resultados.",
        tools: ["list_transactions", "get_balance"],
        img: null,
    },
    {
        slug: "spike",
        displayName: "Spike",
        description:
            "Seguridad y mercado: cargos recurrentes, suscripciones, cotizaciones de instrumentos y noticias.",
        systemPrompt:
            "Eres Spike, subagente de seguridad y mercado. Usa list_transactions para detectar suscripciones y cargos atípicos, get_quote para precios y get_market_news para noticias. Reporta los hallazgos sin bloquear nada por tu cuenta.",
        tools: ["list_transactions", "get_market_news", "get_quote"],
        img: null,
    },
];
