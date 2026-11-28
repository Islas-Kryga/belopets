import type { StructuredTool } from "@langchain/core/tools";
import { UnknownToolError } from "./errors/index.js";
import type {
    AgentToolDefinition,
    AvailableToolDTO,
    ToolContext,
} from "./types.js";

/**
 * Registro central de herramientas.
 *
 * Cada carpeta de `core/tools/<nombre>/index.ts` llama a `registerTool()` al
 * importarse, así que agregar una herramienta = crear la carpeta con
 * `npm run create:tool <nombre>` (que además la agrega al barril).
 */
const registry = new Map<string, AgentToolDefinition>();

/**
 * Nombres reservados por `deepagents` (herramientas internas del filesystem,
 * tareas asíncronas y `task`). Si una herramienta usara uno de estos nombres,
 * `createDeepAgent` lanzaría en tiempo de construcción.
 *
 * Fuente: `BUILTIN_TOOL_NAMES` de deepagents.
 */
export const RESERVED_TOOL_NAMES: ReadonlySet<string> = new Set([
    "task",
    "general-purpose",
    "ls",
    "read_file",
    "write_file",
    "edit_file",
    "delete",
    "glob",
    "grep",
    "execute",
    "start_async_task",
    "check_async_task",
    "update_async_task",
    "cancel_async_task",
]);

/**
 * Registra una herramienta en el catálogo.
 *
 * @throws {Error} si el id está duplicado o si choca con un nombre reservado.
 */
export function registerTool(definition: AgentToolDefinition): void {
    if (registry.has(definition.id)) {
        throw new Error(
            `Herramienta duplicada en el registro central: "${definition.id}"`,
        );
    }

    if (RESERVED_TOOL_NAMES.has(definition.id)) {
        throw new Error(
            `"${definition.id}" es un nombre reservado por deepagents; usa otro id`,
        );
    }

    registry.set(definition.id, definition);
}

/** Catálogo público para el frontend. */
export function getAvailableTools(): AvailableToolDTO[] {
    return [...registry.values()]
        .map((definition) => ({
            id: definition.id,
            displayName: definition.displayName,
            description: definition.description,
            category: definition.category,
            requiresApproval: definition.requiresApproval === true,
        }))
        .sort(
            (a, b) =>
                a.category.localeCompare(b.category) ||
                a.displayName.localeCompare(b.displayName),
        );
}

/** Ids enviados por el cliente que no existen en el registro. */
export function findUnknownToolIds(ids: readonly string[]): string[] {
    return [...new Set(ids)].filter((id) => !registry.has(id));
}

/** `true` si la herramienta exige aprobación humana antes de ejecutarse. */
export function requiresApproval(id: string): boolean {
    return registry.get(id)?.requiresApproval === true;
}

/**
 * Hidrata las herramientas reales a partir de sus ids, amarradas al usuario.
 *
 * @throws {UnknownToolError} si algún id no está registrado.
 */
export function resolveToolsByIds(
    ids: readonly string[],
    context: ToolContext,
): StructuredTool[] {
    const uniqueIds = [...new Set(ids)];
    const unknown = uniqueIds.filter((id) => !registry.has(id));

    if (unknown.length > 0) {
        throw new UnknownToolError(unknown);
    }

    const tools: StructuredTool[] = [];

    for (const id of uniqueIds) {
        const definition = registry.get(id);

        if (!definition) {
            throw new UnknownToolError([id]);
        }

        tools.push(definition.build(context));
    }

    return tools;
}

/** Cantidad de herramientas registradas. */
export function countRegisteredTools(): number {
    return registry.size;
}
