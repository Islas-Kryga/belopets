/**
 * Datos de demostración compartidos por las herramientas de `core/tools/`.
 *
 * ⚠️ PUNTO DE CONEXIÓN A DATOS REALES
 * Todo esto es un mock determinista (misma salida en cada request) para poder
 * probar el orquestador sin base de datos. Para conectar la fuente real,
 * reemplaza el cuerpo de estas funciones por la llamada al cliente
 * correspondiente (API del broker, repositorio de DB, etc.). Las herramientas
 * que las consumen no cambian.
 *
 * Cuando exista autenticación, estas funciones recibirán el `userId` y filtrarán
 * por cuenta; hoy el MVP es general y usa una sola cuenta demo.
 */

export const DEMO_ACCOUNT_ID = "demo-account";

const BASE_PRICES: Readonly<Record<string, number>> = {
    AAPL: 228.14,
    MSFT: 431.9,
    NVDA: 141.72,
    AMZN: 205.6,
    GOOGL: 178.33,
    TSLA: 342.15,
    SPY: 604.28,
    QQQ: 512.7,
    "BTC-USD": 96450.0,
    "ETH-USD": 3320.45,
};

export const SUPPORTED_TICKERS: readonly string[] = Object.keys(BASE_PRICES);

/** PRNG determinista (LCG): el mock no cambia entre requests. */
function makeRandom(seed: number): () => number {
    let state = seed || 1;

    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

function pick<T>(items: readonly T[], random: () => number): T {
    const index = Math.floor(random() * items.length);
    const item = items[index] ?? items[0];

    if (item === undefined) {
        throw new Error("No se puede elegir de una lista vacía");
    }

    return item;
}

export function round2(value: number): number {
    return Math.round(value * 100) / 100;
}

export interface Position {
    ticker: string;
    quantity: number;
    avgPrice: number;
    lastPrice: number;
    marketValue: number;
    unrealizedPnl: number;
    unrealizedPnlPct: number;
    change24hPct: number;
}

export interface Portfolio {
    currency: string;
    asOf: string;
    cash: number;
    invested: number;
    totalValue: number;
    unrealizedPnl: number;
    unrealizedPnlPct: number;
    positions: Position[];
}

let cachedPortfolio: Portfolio | null = null;

/** Portafolio de la cuenta demo (determinista). */
export function getDemoPortfolio(): Portfolio {
    if (cachedPortfolio) {
        return cachedPortfolio;
    }

    const random = makeRandom(20260127);
    const chosen = new Set<string>();

    while (chosen.size < 4) {
        chosen.add(pick(SUPPORTED_TICKERS, random));
    }

    const positions: Position[] = [...chosen].map((ticker) => {
        const basePrice = BASE_PRICES[ticker] ?? 100;
        const lastPrice = round2(basePrice * (0.9 + random() * 0.25));
        const avgPrice = round2(lastPrice * (0.82 + random() * 0.3));
        const quantity = round2(2 + random() * 40);
        const marketValue = round2(quantity * lastPrice);
        const cost = quantity * avgPrice;

        return {
            ticker,
            quantity,
            avgPrice,
            lastPrice,
            marketValue,
            unrealizedPnl: round2(marketValue - cost),
            unrealizedPnlPct: round2(((marketValue - cost) / cost) * 100),
            change24hPct: round2(-3 + random() * 6),
        };
    });

    const invested = round2(
        positions.reduce((sum, position) => sum + position.marketValue, 0),
    );
    const cash = 4962;
    const pnl = round2(
        positions.reduce((sum, position) => sum + position.unrealizedPnl, 0),
    );
    const cost = invested - pnl;

    cachedPortfolio = {
        currency: "USD",
        asOf: new Date().toISOString(),
        cash,
        invested,
        totalValue: round2(invested + cash),
        unrealizedPnl: pnl,
        unrealizedPnlPct: cost > 0 ? round2((pnl / cost) * 100) : 0,
        positions,
    };

    return cachedPortfolio;
}

/** Cotización simulada de un ticker; `null` si no está soportado. */
export function getDemoQuote(ticker: string): {
    ticker: string;
    price: number;
    change24hPct: number;
    currency: string;
    asOf: string;
} | null {
    const basePrice = BASE_PRICES[ticker];

    if (basePrice === undefined) {
        return null;
    }

    const random = makeRandom(basePrice * 1000);

    return {
        ticker,
        price: round2(basePrice * (0.97 + random() * 0.06)),
        change24hPct: round2(-4 + random() * 8),
        currency: "USD",
        asOf: new Date().toISOString(),
    };
}

export interface Transaction {
    id: string;
    date: string;
    type: "compra" | "venta" | "deposito" | "retiro";
    ticker: string | null;
    quantity: number | null;
    amount: number;
    currency: string;
}

const TRANSACTION_TYPES = ["compra", "venta", "deposito", "retiro"] as const;

/** Movimientos simulados, del más reciente al más antiguo. */
export function getDemoTransactions(limit: number): Transaction[] {
    const portfolio = getDemoPortfolio();
    const random = makeRandom(77213);

    return Array.from({ length: Math.max(1, Math.min(limit, 50)) }, (_, index) => {
        const position = pick(portfolio.positions, random);
        const type = pick(TRANSACTION_TYPES, random);
        const isTrade = type === "compra" || type === "venta";
        const quantity = round2(0.5 + random() * 12);

        return {
            id: `tx_${(1000 + index).toString(16)}`,
            date: new Date(Date.now() - (index + 1) * 86_400_000).toISOString(),
            type,
            ticker: isTrade ? position.ticker : null,
            quantity: isTrade ? quantity : null,
            amount: round2(isTrade ? quantity * position.lastPrice : 200 + random() * 2000),
            currency: "USD",
        };
    });
}

const NEWS_BY_TICKER: Readonly<Record<string, readonly string[]>> = {
    AAPL: [
        "Apple supera expectativas de servicios y eleva su guía anual.",
        "Analistas recortan precio objetivo por presión en márgenes de hardware.",
    ],
    MSFT: [
        "Azure acelera su crecimiento impulsado por demanda de cargas de IA.",
        "Microsoft anuncia alza de dividendos y nuevo programa de recompras.",
    ],
    NVDA: [
        "La demanda de aceleradores sigue por encima de la oferta disponible.",
        "Reportes de nuevas restricciones de exportación presionan al sector.",
    ],
    TSLA: [
        "Entregas trimestrales por debajo de lo esperado en Europa.",
        "Anuncio de nueva planta de baterías mejora el sentimiento del mercado.",
    ],
    SPY: [
        "El S&P 500 cierra en máximo histórico tras datos de inflación moderados.",
        "La Fed mantiene tasas y anticipa un recorte para el siguiente trimestre.",
    ],
    "BTC-USD": [
        "Flujos hacia ETF de bitcoin alcanzan su mayor nivel en seis semanas.",
        "Volatilidad implícita sube ante la próxima decisión de tasas.",
    ],
};

export interface NewsItem {
    title: string;
    sentiment: "positivo" | "neutral" | "negativo";
    publishedAt: string;
}

/** Titulares simulados para un ticker. */
export function getDemoNews(ticker: string, limit: number): NewsItem[] {
    const pool = NEWS_BY_TICKER[ticker] ?? [
        `Sin cobertura relevante para ${ticker} en las últimas horas.`,
    ];

    return pool.slice(0, Math.max(1, Math.min(limit, 5))).map((title, index) => ({
        title,
        sentiment: title.includes("supera") || title.includes("máximo")
            ? "positivo"
            : title.includes("restricci") || title.includes("debajo")
                ? "negativo"
                : "neutral",
        publishedAt: new Date(Date.now() - (index + 1) * 3_600_000).toISOString(),
    }));
}
