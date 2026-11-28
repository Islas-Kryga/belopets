import { z } from "zod";

/**
 * Argumentos de `get_balance`.
 *
 * La herramienta no recibe parámetros, pero LangChain exige un schema: el LLM
 * necesita saber que puede invocarla sin argumentos.
 */
export const getBalanceSchema = z.object({});

export type GetBalanceInput = z.infer<typeof getBalanceSchema>;
