import type { AccountKind } from "../schema/index.js";

/**
 * Datos demo para el jurado.
 *
 * Orden obligatorio por las llaves foráneas: usuarios → cuentas → subagentes.
 * Todo es idempotente (por id de usuario, por `(userId, kind)` y por slug).
 */

export const DEMO_USER_ID = "general";

/**
 * Usuaria del guion de Belopets (frontend: `NEXT_PUBLIC_USER_ID=valeria`).
 * Opera en dólares (USDC simulado). Todo es simulado.
 */
export const BELOPETS_DEMO_USER_ID = "valeria";

/* ------------------------------- usuarios ------------------------------- */

export interface DemoUser {
    readonly id: string;
    readonly email: string;
    readonly displayName: string;
}

export const DEMO_USERS: readonly DemoUser[] = [
    {
        id: DEMO_USER_ID,
        email: "general@belo.local",
        displayName: "Usuario general",
    },
    {
        id: "ana",
        email: "ana@belo.local",
        displayName: "Ana Ruiz",
    },
    {
        id: "beto",
        email: "beto@belo.local",
        displayName: "Beto Salas",
    },
    {
        id: BELOPETS_DEMO_USER_ID,
        email: "valeria@belo.local",
        displayName: "Valeria",
    },
];

/* -------------------------------- cuentas -------------------------------- */

export interface DemoAccount {
    readonly userId: string;
    readonly kind: AccountKind;
    readonly alias: string;
    readonly balance: number;
    /** `MXN` si se omite. */
    readonly currency?: string;
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
    { userId: DEMO_USER_ID, kind: "debito", alias: "Cuenta principal", balance: 7200 },
    { userId: DEMO_USER_ID, kind: "ahorro", alias: "Cajita Ahorro", balance: 3910 },
    { userId: DEMO_USER_ID, kind: "tarjeta", alias: "Tarjeta Belo", balance: 0 },
    { userId: "ana", kind: "debito", alias: "Cuenta principal", balance: 15400.5 },
    { userId: "ana", kind: "ahorro", alias: "Cajita Ahorro", balance: 8200 },
    { userId: "ana", kind: "tarjeta", alias: "Tarjeta Belo", balance: 0 },
    { userId: "beto", kind: "debito", alias: "Cuenta principal", balance: 2350.75 },
    // Saldos = resultado de los movimientos demo de valeria (ver abajo).
    { userId: BELOPETS_DEMO_USER_ID, kind: "debito", alias: "Libre", balance: 500, currency: "USD" },
    { userId: BELOPETS_DEMO_USER_ID, kind: "impuestos", alias: "Impuestos", balance: 108, currency: "USD" },
    { userId: BELOPETS_DEMO_USER_ID, kind: "ahorro", alias: "Rindiendo", balance: 150, currency: "USD" },
    { userId: BELOPETS_DEMO_USER_ID, kind: "emergencias", alias: "Emergencias", balance: 300, currency: "USD" },
];

/* ------------------------------ movimientos ------------------------------ */

export interface DemoTransaction {
    readonly id: string;
    readonly userId: string;
    readonly type: "income" | "expense" | "transfer" | "saving" | "tax" | "security";
    readonly description: string;
    readonly category: string | null;
    readonly amount: number;
    readonly occurredAt: string;
    readonly agent: string | null;
    /** `MXN` si se omite. */
    readonly currency?: string;
    readonly note?: string;
}

const usd = (
    id: string,
    type: DemoTransaction["type"],
    description: string,
    amount: number,
    occurredAt: string,
    agent: string | null,
    note: string,
): DemoTransaction => ({
    id,
    userId: BELOPETS_DEMO_USER_ID,
    type,
    description,
    category: null,
    amount,
    occurredAt,
    agent,
    currency: "USD",
    note,
});

export const DEMO_TRANSACTIONS: readonly DemoTransaction[] = [
    {
        id: "tx-demo-01",
        userId: DEMO_USER_ID,
        type: "income",
        description: "Depósito SPEI · Estudio Norte",
        category: "Ingreso",
        amount: 7200,
        occurredAt: "2026-11-27T15:10:00.000Z",
        agent: null,
    },
    {
        id: "tx-demo-02",
        userId: DEMO_USER_ID,
        type: "security",
        description: "Cargo verificado · Spotify Duo",
        category: "Suscripción",
        amount: -169,
        occurredAt: "2026-11-26T18:20:00.000Z",
        agent: "Spike",
    },
    {
        id: "tx-demo-03",
        userId: DEMO_USER_ID,
        type: "saving",
        description: "Apartado quincenal a Ahorro",
        category: "Ahorro y rendimiento",
        amount: -500,
        occurredAt: "2026-11-22T14:00:00.000Z",
        agent: "Piggie",
    },
    {
        id: "tx-demo-04",
        userId: DEMO_USER_ID,
        type: "expense",
        description: "Supermercado Central",
        category: "Consumo diario",
        amount: -840,
        occurredAt: "2026-11-20T20:35:00.000Z",
        agent: null,
    },
    {
        id: "tx-demo-05",
        userId: "ana",
        type: "income",
        description: "Pago freelance · Diseño UX",
        category: "Ingreso",
        amount: 9850,
        occurredAt: "2026-11-25T16:00:00.000Z",
        agent: null,
    },
    {
        id: "tx-demo-06",
        userId: "ana",
        type: "tax",
        description: "Reserva fiscal · 16%",
        category: "Impuestos",
        amount: -1576,
        occurredAt: "2026-11-25T16:05:00.000Z",
        agent: "Taxie",
    },
    usd("tx-val-01", "income", "Pago de Estudio Norte", 720, "2026-11-23T15:10:00.000Z", "Belo",
        "Depósito de tu cliente. Belo Bot les pasó la tarea a tus pets."),
    usd("tx-val-02", "tax", "Separó $108 para impuestos", -108, "2026-11-23T15:12:00.000Z", "Taxie",
        "15% del pago de Estudio Norte. Taxie lo propuso y tú lo aprobaste."),
    usd("tx-val-03", "saving", "Apartado a ahorro con rendimiento", -150, "2026-11-24T15:05:00.000Z", "Piggie",
        "Tu regla dice dejar $300 libres. Piggie lo propuso y tú lo aprobaste."),
    usd("tx-val-04", "transfer", "Envío a $mama", -120, "2026-11-19T19:30:00.000Z", null,
        "Lo enviaste tú. Los pets nunca envían dinero a otras cuentas."),
    usd("tx-val-05", "expense", "Cine en casa mensual", -7.5, "2026-11-20T14:00:00.000Z", null,
        "Spike notó que no la usas hace más de 2 meses."),
    usd("tx-val-06", "expense", "Supermercado Central", -64.52, "2026-11-26T01:40:00.000Z", null,
        "Consumo diario que pagaste tú."),
    usd("tx-val-07", "expense", "Música+ mensual", -9.99, "2026-11-27T16:12:00.000Z", null,
        "Cobro de tu suscripción del mes."),
    usd("tx-val-08", "expense", "Música+ mensual · 2º cobro", -9.99, "2026-11-27T16:14:00.000Z", null,
        "Mismo monto dos minutos después: posible cobro duplicado."),
    usd("tx-val-09", "expense", "Arriendo de noviembre", -250, "2026-11-21T13:00:00.000Z", null,
        "Pago fijo del mes que hiciste tú."),
    usd("tx-val-10", "income", "Pago de Estudio Nube", 500, "2026-11-28T14:00:00.000Z", "Belo",
        "Te acaba de llegar este pago. Belo Bot les pasó la tarea a tus pets."),
];

/* ------------------------------ subagentes ------------------------------ */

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
            "Portafolio, ahorro y movimientos: consulta saldos, posiciones y riesgo, y mueve dinero entre cajitas y la tarjeta. Toda transferencia requiere aprobación del usuario.",
        systemPrompt:
            "Eres Piggie, subagente de portafolio, ahorro y movimientos. Usa get_balance, list_positions y get_risk_metrics para explicar saldos y riesgo. Cuando el usuario pida mover o apartar dinero, llama a request_money_move con el monto, el origen y el destino; la operación queda pausada hasta que el usuario la apruebe, así que no la des por hecha.",
        tools: [
            "get_balance",
            "list_positions",
            "get_risk_metrics",
            "request_money_move",
        ],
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
