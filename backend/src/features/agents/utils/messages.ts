import type { BaseMessage } from "@langchain/core/messages";

/** Aplana el contenido de un mensaje (string o bloques multimodales). */
export function contentToText(content: BaseMessage["content"]): string {
    if (typeof content === "string") {
        return content.trim();
    }

    if (!Array.isArray(content)) {
        return "";
    }

    const parts: string[] = [];

    for (const block of content) {
        if (typeof block === "string") {
            parts.push(block);
            continue;
        }

        const text = (block as { text?: unknown }).text;

        if (typeof text === "string") {
            parts.push(text);
        }
    }

    return parts.join("\n").trim();
}

/**
 * Último mensaje del asistente que tenga texto.
 *
 * Se ignora un `AIMessage` vacío con `tool_calls`: eso no es una respuesta para
 * el usuario.
 */
export function extractFinalReply(messages: readonly BaseMessage[]): string {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
        const message = messages[index];

        if (!message || message.getType() !== "ai") {
            continue;
        }

        const text = contentToText(message.content);

        if (text !== "") {
            return text;
        }
    }

    return "";
}

/**
 * Resultado JSON que devolvió una tool concreta.
 *
 * Sirve para armar el recibo de una acción aprobada sin volver a consultar la
 * base.
 */
export function findToolResult(
    messages: readonly BaseMessage[],
    toolName: string,
): unknown {
    let byName: unknown = null;
    let receipt: unknown = null;

    const looksLikeResult = (value: unknown): boolean =>
        typeof value === "object" &&
        value !== null &&
        ("transferId" in value || "executed" in value || "error" in value);

    for (let index = messages.length - 1; index >= 0; index -= 1) {
        const message = messages[index];

        if (!message || message.getType() !== "tool") {
            continue;
        }

        let parsed: unknown;

        try {
            parsed = JSON.parse(contentToText(message.content)) as unknown;
        } catch {
            // El mensaje del `task` trae texto, no JSON: se ignora.
            continue;
        }

        if (byName === null && (message as { name?: unknown }).name === toolName) {
            byName = parsed;
        }

        if (receipt === null && looksLikeResult(parsed)) {
            receipt = parsed;
        }
    }

    return byName ?? receipt;
}
