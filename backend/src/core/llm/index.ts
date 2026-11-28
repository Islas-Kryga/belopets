import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { METACONFIG } from "../metaconfig/index.js";
import { LlmConfigurationError } from "./errors/index.js";
import { getProvider } from "./registry.js";
import type { LlmProvider, ProviderDefinition } from "./types.js";

/**
 * Fábrica de modelos de chat.
 *
 * Es la única puerta para obtener un LLM en la app: el resto del código no sabe
 * si detrás está DeepSeek, Gemini o cualquier proveedor futuro.
 *
 * Se cachea una instancia por `proveedor:modelo`: crear un cliente por cada
 * subagente en cada request desperdicia conexiones HTTP (keep-alive) y memoria.
 */
const modelCache = new Map<string, BaseChatModel>();

/** Nombre efectivo: `""` o `undefined` caen al default del proveedor. */
function resolveModelName(
    requested: string | undefined,
    provider: ProviderDefinition,
): string {
    const trimmed = requested?.trim() ?? "";

    return trimmed === "" ? provider.defaultModel : trimmed;
}

/** Lee la API key del proveedor activo. */
function resolveApiKey(provider: ProviderDefinition): string {
    const value = process.env[provider.apiKeyEnv]?.trim() ?? "";

    if (value === "") {
        throw new LlmConfigurationError(provider.id, provider.apiKeyEnv);
    }

    return value;
}

/**
 * Devuelve el modelo de chat (cacheado).
 *
 * @param modelName Modelo concreto; vacío usa el default del proveedor.
 * @param providerId Proveedor; por defecto el de `METACONFIG.ai.provider`.
 * @throws {LlmConfigurationError} si falta la API key.
 * @throws {UnsupportedProviderError} si el proveedor no existe.
 */
export function getChatModel(
    modelName?: string,
    providerId: LlmProvider = METACONFIG.ai.provider,
): BaseChatModel {
    const provider = getProvider(providerId);
    const model = resolveModelName(modelName, provider);
    const cacheKey = `${provider.id}:${model}`;
    const cached = modelCache.get(cacheKey);

    if (cached) {
        return cached;
    }

    const instance = provider.create({
        provider: provider.id,
        model,
        apiKey: resolveApiKey(provider),
        temperature: METACONFIG.ai.temperature,
        timeoutMs: METACONFIG.ai.timeoutMs,
        maxRetries: METACONFIG.ai.maxRetries,
        baseUrl: METACONFIG.ai.baseUrl,
    });

    modelCache.set(cacheKey, instance);

    return instance;
}

/** Modelo del orquestador principal, ya resuelto con el default del proveedor. */
export function getDefaultModelName(
    providerId: LlmProvider = METACONFIG.ai.provider,
): string {
    return resolveModelName(METACONFIG.ai.mainModel, getProvider(providerId));
}

/** Modelo por defecto para un subagente (respeta `AI_SUBAGENT_MODEL`). */
export function getDefaultSubagentModelName(
    providerId: LlmProvider = METACONFIG.ai.provider,
): string {
    const requested =
        METACONFIG.ai.subagentModel === ""
            ? METACONFIG.ai.mainModel
            : METACONFIG.ai.subagentModel;

    return resolveModelName(requested, getProvider(providerId));
}

/** Caché de modelos instanciados (para health/debug). */
export function countCachedModels(): number {
    return modelCache.size;
}
