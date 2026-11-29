import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import type { StructuredTool } from "@langchain/core/tools";
import { registerTool } from "../tools/index.js";
import type { ToolCategory } from "../tools/index.js";

/**
 * Adaptador del MCP real de Belo.
 *
 * El MCP vive en https://b2b.belo.app/mcp (transporte HTTP, OAuth, sin client
 * ID ni secret). Este módulo lista sus herramientas y las registra en el
 * catálogo central con el prefijo `belo_`, para que el orquestador las use
 * igual que las 7 herramientas locales.
 *
 * SIN token el backend arranca en modo simulado y no pasa nada: las tools
 * locales siguen funcionando y el demo no se rompe. Para ir en vivo hay que
 * completar el login OAuth y pegar el token en BELO_MCP_TOKEN (pasos exactos
 * en `backend/MCP-BELO.md`). El token es de la cuenta Belo de Julio: en el
 * demo hay un solo usuario, así que las tools del MCP no se amarran por
 * usuario como las locales.
 */

const BELO_MCP_URL = process.env.BELO_MCP_URL ?? "https://b2b.belo.app/mcp";
const BELO_MCP_MODE = process.env.BELO_MCP_MODE ?? "simulado";
const BELO_MCP_TOKEN = process.env.BELO_MCP_TOKEN ?? "";

/**
 * Solo se registran herramientas de LECTURA, por lista de permitidos: el LLM
 * nunca decide mover dinero, así que una herramienta del MCP que escribe
 * (transferir, convertir, swap, orden...) no entra al catálogo del agente.
 * Mover dinero pasa solo por el motor de Belopets: propuesta -> Aprobar ->
 * BeloMcpClient. Un nombre nuevo o ambiguo queda fuera (deny by default).
 */
const READ_ONLY = /^(get|list|search|fetch|read|query|describe|check|show)(_|-|[A-Z]|$)|(^|_)(balances?|quotes?|rates?|prices?|history)$/;

/** true si el nombre de la herramienta es de solo lectura. */
export function isReadOnlyTool(name: string): boolean {
    return READ_ONLY.test(name);
}

function toToolId(name: string): string {
    const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
    return `belo_${slug || "tool"}`;
}

function toCategory(name: string): ToolCategory {
    if (/balance|saldo|account|alcanc|piggy|box/i.test(name)) return "portafolio";
    if (/quote|price|rate|market|news/i.test(name)) return "mercado";
    return "movimientos";
}

export interface BeloMcpStatus {
    readonly mode: "simulado" | "conectado";
    /** Ids registrados en el catálogo (con prefijo `belo_`). */
    readonly tools: readonly string[];
}

/**
 * Conecta el MCP de Belo y registra sus herramientas.
 *
 * No lanza si el MCP no está configurado o no responde: en ese caso avisa y
 * devuelve modo simulado, para que el servidor arranque igual. Solo lanza si
 * el MCP responde pero sus herramientas chocan con el catálogo de forma
 * inesperada (entonces se registra lo que se pudo y se avisa).
 */
export async function loadBeloMcpTools(): Promise<BeloMcpStatus> {
    if (BELO_MCP_MODE !== "conectado" || !BELO_MCP_TOKEN) {
        console.warn(
            "[belo-mcp] Modo simulado: para el MCP real pon BELO_MCP_MODE=conectado + BELO_MCP_TOKEN. Ver backend/MCP-BELO.md.",
        );
        return { mode: "simulado", tools: [] };
    }

    const client = new MultiServerMCPClient({
        mcpServers: {
            belo: {
                url: BELO_MCP_URL,
                transport: "http",
                headers: { Authorization: `Bearer ${BELO_MCP_TOKEN}` },
            },
        },
    });

    let tools: StructuredTool[];
    try {
        tools = await client.getTools();
    } catch (error) {
        console.warn(
            `[belo-mcp] No se pudo listar herramientas de ${BELO_MCP_URL}: ${error instanceof Error ? error.message : String(error)}. Sigo en simulado.`,
        );
        return { mode: "simulado", tools: [] };
    }

    const ids: string[] = [];
    for (const tool of tools) {
        if (!isReadOnlyTool(tool.name)) {
            console.warn(`[belo-mcp] "${tool.name}" puede mover dinero: no se registra en el agente.`);
            continue;
        }
        const id = toToolId(tool.name);
        if (ids.includes(id)) {
            console.warn(`[belo-mcp] Herramienta duplicada tras normalizar el nombre: "${tool.name}" (${id}). La salto.`);
            continue;
        }
        registerTool({
            id,
            displayName: tool.name,
            description: tool.description ?? `Herramienta del MCP de Belo: ${tool.name}.`,
            category: toCategory(tool.name),
            requiresApproval: false,
            build: () => tool,
        });
        ids.push(id);
    }

    console.log(`[belo-mcp] Conectado: ${ids.length} herramientas del MCP de Belo (${ids.join(", ")}).`);
    return { mode: "conectado", tools: ids };
}
