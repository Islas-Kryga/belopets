import { tool } from "@langchain/core/tools";
import type { z } from "zod";
import { registerTool } from "../registry.js";
import type { ToolCategory } from "../types.js";

/**
 * Decorador que convierte una clase en una herramienta del catálogo.
 *
 * Evita repetir el bloque `registerTool({...})` en cada herramienta: el
 * registro ocurre cuando se evalúa la clase (al importar el módulo), así que el
 * barril `core/tools/index.ts` sigue haciendo todo el trabajo.
 *
 * La clase debe:
 *   - tener un método `execute(input)` que devuelva `string`
 *     (normalmente `JSON.stringify(...)` de un objeto);
 *   - poder construirse sin argumentos (`new ()`), porque el decorador crea la
 *     instancia una sola vez, al registrar.
 *
 * @example
 * ```ts
 * @Tool({
 *   id: "list_positions",
 *   displayName: "Posiciones abiertas",
 *   description: "Lista las posiciones del usuario, con P&L por posición.",
 *   category: "portafolio",
 *   schema: listPositionsSchema,
 * })
 * export class ListPositionsTool {
 *   public async execute(input: ListPositionsInput): Promise<string> {
 *     return JSON.stringify({ ok: true, input });
 *   }
 * }
 * ```
 */
export function Tool<TSchema extends z.ZodObject>(options: ToolOptions<TSchema>) {
    return function <T extends new () => ToolHandler<TSchema>>(
        target: T,
        _context: ClassDecoratorContext<T>,
    ): void {
        const instance = new target();

        const langchainTool = tool(
            async (input: z.infer<TSchema>) => instance.execute(input),
            {
                name: options.id,
                description: options.description,
                schema: options.schema,
            },
        );

        registerTool({
            id: options.id,
            displayName: options.displayName,
            description: options.description,
            category: options.category,
            tool: langchainTool,
        });
    };
}

export interface ToolOptions<TSchema extends z.ZodObject> {
    /** Identificador único: id del catálogo y nombre que ve el LLM. */
    readonly id: string;
    readonly displayName: string;
    /** Descripción para el LLM y el frontend (fuente única de verdad). */
    readonly description: string;
    readonly category: ToolCategory;
    readonly schema: TSchema;
}

export type ToolInput<TSchema extends z.ZodObject> = z.infer<TSchema>;

/** Contrato que debe cumplir la clase decorada. */
export interface ToolHandler<TSchema extends z.ZodObject> {
    execute(input: ToolInput<TSchema>): Promise<string> | string;
}
