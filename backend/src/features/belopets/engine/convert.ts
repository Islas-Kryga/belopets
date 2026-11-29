import type { McpFee, McpRate } from "../../beloMcp/types/index.js";
import { round2 } from "./money.js";

/** Una forma de llegar de USDC a la moneda local, con lo que se recibe y lo que cuesta. */
export interface ConvertRoute {
    readonly label: string;
    readonly steps: readonly string[];
    /** Moneda local que recibes. */
    readonly received: number;
    /** Comisiones totales, en USD. */
    readonly feeUsd: number;
}

export interface ConvertQuote {
    readonly amount: number;
    readonly to: string;
    readonly chosen: ConvertRoute;
    readonly other: ConvertRoute;
    /** Moneda local de más frente a la otra ruta. */
    readonly saved: number;
}

const hop = (rates: readonly McpRate[], fees: readonly McpFee[], from: string, to: string) => ({
    rate: rates.find((r) => r.from === from && r.to === to)?.rate ?? null,
    fee: fees.find((f) => f.from === from && f.to === to)?.fee ?? 0,
});

/**
 * Compara USDC → local directo contra USDC → USD → local con las tasas y
 * comisiones del MCP y elige la que entrega más. Solo aritmética: sin LLM.
 */
export function bestConvertRoute(
    amount: number,
    to: string,
    rates: readonly McpRate[],
    fees: readonly McpFee[],
): ConvertQuote | null {
    const direct = hop(rates, fees, "USDC", to);
    const toUsd = hop(rates, fees, "USDC", "USD");
    const usdTo = hop(rates, fees, "USD", to);
    if (direct.rate === null || toUsd.rate === null || usdTo.rate === null) return null;

    const directRoute: ConvertRoute = {
        label: `USDC → ${to} directo`,
        steps: [`USDC → ${to} (tasa ${direct.rate}, comisión ${round2(direct.fee * 100)}%)`],
        received: round2(amount * (1 - direct.fee) * direct.rate),
        feeUsd: round2(amount * direct.fee),
    };
    const usd = amount * (1 - toUsd.fee) * toUsd.rate;
    const viaUsd: ConvertRoute = {
        label: `USDC → USD → ${to}`,
        steps: [
            `USDC → USD (comisión ${round2(toUsd.fee * 100)}%)`,
            `USD → ${to} (tasa ${usdTo.rate}, comisión ${round2(usdTo.fee * 100)}%)`,
        ],
        received: round2(usd * (1 - usdTo.fee) * usdTo.rate),
        feeUsd: round2(amount * toUsd.fee + usd * usdTo.fee),
    };
    const [chosen, other] = viaUsd.received > directRoute.received ? [viaUsd, directRoute] : [directRoute, viaUsd];
    return { amount: round2(amount), to, chosen, other, saved: round2(chosen.received - other.received) };
}
