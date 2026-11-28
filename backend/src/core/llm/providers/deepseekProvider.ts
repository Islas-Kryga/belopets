import { ChatOpenAI } from "@langchain/openai";
import type { ProviderDefinition } from "../types.js";

/**
 * DeepSeek.
 *
 * Su API es compatible con la de OpenAI, así que se usa el mismo cliente
 * (`ChatOpenAI`) apuntando a su `baseURL`. Sin ese `baseURL` el SDK llamaría a
 * `api.openai.com` con una key de DeepSeek: por eso aquí es obligatorio y tiene
 * default propio.
 */
const BASE_URL = "https://api.deepseek.com/v1";

export const deepseekProvider: ProviderDefinition = {
    id: "deepseek",
    displayName: "DeepSeek",
    apiKeyEnv: "DEEPSEEK_API_KEY",
    defaultModel: "deepseek-chat",
    defaultBaseUrl: BASE_URL,
    create: ({ model, apiKey, temperature, timeoutMs, maxRetries, baseUrl }) =>
        new ChatOpenAI({
            model,
            apiKey,
            temperature,
            timeout: timeoutMs,
            maxRetries,
            configuration: { baseURL: baseUrl === "" ? BASE_URL : baseUrl },
        }),
};
