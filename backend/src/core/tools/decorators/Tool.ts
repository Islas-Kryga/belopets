import { tool } from "@langchain/core/tools";
import type { z } from "zod";
import { registerTool } from "../registry.js";
import type { ToolCategory, ToolContext } from "../types.js";

/**
 * Decorador que convierte una clase en una herramienta del catálogo.
 *
 * Evita repetir el bloque `registerTool({...})` en cada herramienta: el
 * registro ocurre cuando se evalúa la clase (al importar el módulo), así que el
 * barril `core/tools/index.ts` sigue haciendo todo el trabajo.
 *
 * La clase debe:
 *   - tener un método `execute(input, context)` que devuelva `string`
 *     (`context.userId` es el usuario de la sesión; puede omitirse si la tool
 *     no lo necesita);
 *   - poder construirse sin argumentos (`new ()`), porque el decorador crea la
 *     instancia una sola vez, al registrar.
 *
 * @example
 * ```ts
 * @Tool({
 *   id: "get_balance",
 *   displayName: "Saldo del portafolio",
 *   description: "Devuelve el saldo del usuario.",
 *   category: "portafolio",
 *   schema: getBalanceSchema,
 * })
 * export class GetBalanceTool {
 *   public async execute(_input: GetBalanceInput, context: ToolContext) {
 *     return JSON.stringify(await loadBalances(context.userId));
 *   }
 * }
 * ```
 */
export function Tool<TSchema extends z.ZodObject>(
    options: ToolOptions<TSchema>,
) {
    return function <T extends new () => ToolHandler<TSchema>>(
        target: T,
        _context: ClassDecoratorContext<T>,
    ): void {
        const instance = new target();

        registerTool({
            id: options.id,
            displayName: options.displayName,
            description: options.description,
            category: options.category,
            ...(options.requiresApproval === true
                ? { requiresApproval: true }
                : {}),
            // La tool se construye por contexto: el `userId` queda capturado en
            // el closure y el modelo nunca lo ve como argumento.
            build: (context: ToolContext) =>
                tool(
                    async (input: z.infer<TSchema>) =>
                        instance.execute(input, context),
                    {
                        name: options.id,
                        description: options.description,
                        schema: options.schema,
                    },
                ),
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
    /** Si es `true`, exige aprobación humana antes de ejecutarse. */
    readonly requiresApproval?: boolean;
}

export type ToolInput<TSchema extends z.ZodObject> = z.infer<TSchema>;

/** Contrato que debe cumplir la clase decorada. */
export interface ToolHandler<TSchema extends z.ZodObject> {
    execute(
        input: ToolInput<TSchema>,
        context: ToolContext,
    ): Promise<string> | string;
}
