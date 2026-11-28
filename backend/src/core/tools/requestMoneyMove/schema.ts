import { z } from "zod";

/**
 * Argumentos de `request_money_move`.
 *
 * Esta herramienta NO se ejecuta sola: el orquestador la declara con
 * `interruptOn`, así que el grafo se pausa antes de correrla y el usuario
 * aprueba o rechaza desde la interfaz (human-in-the-loop).
 */
export const requestMoneyMoveSchema = z.object({
    amount: z
        .number()
        .positive()
        .max(100_000)
        .describe("Monto en MXN a mover"),
    from: z
        .enum(["disponible", "ahorro", "impuestos", "emergencias"])
        .describe("Cajita de origen del dinero"),
    to: z
        .enum(["tarjeta", "disponible", "ahorro"])
        .describe("Destino del dinero"),
    reason: z
        .string()
        .trim()
        .max(200)
        .optional()
        .describe("Motivo corto que verá el usuario en la solicitud"),
});

export type RequestMoneyMoveInput = z.infer<typeof requestMoneyMoveSchema>;
