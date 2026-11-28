import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import type { ProviderDefinition } from "../types.js";

/**
 * Google Gemini.
 *
 * Usa su propio SDK (`@langchain/google-genai`), no la API de OpenAI: no
 * comparte cliente con DeepSeek. No acepta `timeout` por constructor, así que
 * ese parámetro se ignora aquí.
 */
export const geminiProvider: ProviderDefinition = {
    id: "gemini",
    displayName: "Google Gemini",
    apiKeyEnv: "GEMINI_API_KEY",
    defaultModel: "gemini-2.0-flash",
    defaultBaseUrl: "",
    create: ({ model, apiKey, temperature, maxRetries }) =>
        new ChatGoogleGenerativeAI({
            model,
            apiKey,
            temperature,
            maxRetries,
        }),
};
