import { beloMcp } from "../../beloMcp/index.js";
import type { FxResponseDTO } from "../dto/index.js";
import { LOCAL_CURRENCY } from "../engine/catalog.js";
import { round2 } from "../engine/money.js";

/** Cuánto estuvo el dólar cada uno de los últimos 7 días frente a hoy (simulado). */
const HISTORY_FACTORS = [0.982, 0.985, 0.979, 0.988, 0.984, 0.99, 0.986] as const;
/** Mejor que el promedio por más de esto: vale la pena avisar. */
export const FX_ALERT_PERCENT = 1;

/** Tasa USD → moneda local de hoy (MCP simulado) contra su promedio de 7 días. Solo aritmética. */
export const getFxService = async (now = new Date()): Promise<FxResponseDTO> => {
    const { rates } = await beloMcp.getRates();
    const current = rates.find((r) => r.from === "USD" && r.to === LOCAL_CURRENCY)?.rate ?? 0;
    const history = HISTORY_FACTORS.map((k, i) => ({
        date: new Date(now.getTime() - (HISTORY_FACTORS.length - i) * 86_400_000).toISOString().slice(0, 10),
        rate: round2(current * k),
    }));
    const average7d = round2(history.reduce((s, h) => s + h.rate, 0) / history.length);
    const diffPercent = average7d > 0 ? round2(((current - average7d) / average7d) * 100) : 0;
    return {
        pair: `USD/${LOCAL_CURRENCY}`,
        current,
        average7d,
        diffPercent,
        better: diffPercent > FX_ALERT_PERCENT,
        history,
        source: "simulado",
    };
};
