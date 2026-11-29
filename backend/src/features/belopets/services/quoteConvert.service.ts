import { beloMcp } from "../../beloMcp/index.js";
import { bestConvertRoute } from "../engine/convert.js";
import type { ConvertQuote } from "../engine/convert.js";

export const CONVERT_TO = "MXN";

/** Mejor ruta para convertir `amount` USDT con las tasas y comisiones del MCP (simuladas). */
export const quoteConvertService = async (amount: number, to = CONVERT_TO): Promise<ConvertQuote | null> => {
    const [{ rates }, { fees }] = await Promise.all([beloMcp.getRates(), beloMcp.getFees()]);
    return bestConvertRoute(amount, to, rates, fees);
};
