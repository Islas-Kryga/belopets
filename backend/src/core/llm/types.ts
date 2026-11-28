import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import type { AiProvider } from "../metaconfig/index.js";

/** Proveedores de LLM soportados. Se aliasa el tipo de configuración. */
export type LlmProvider = AiProvider;

/** Datos ya resueltos que recibe la factory de cada proveedor. */
export interface CreateModelContext {
    readonly provider: LlmProvider;
    /** Nombre concreto del modelo (nunca vacío). */
    readonly model: string;
    readonly apiKey: string;
    readonly temperature: number;
    /** Timeout por llamada en ms (los proveedores que lo soportan). */
    readonly timeoutMs: number;
    readonly maxRetries: number;
    /** Base URL explícita; `""` significa "usa la del proveedor". */
    readonly baseUrl: string;
}

/** Construye el cliente de chat del proveedor a partir del contexto. */
export type ModelFactory = (context: CreateModelContext) => BaseChatModel;

/**
 * Definición de un proveedor.
 *
 * Cada proveedor declara aquí sus valores por defecto, de modo que
 * `metaconfig` solo guarda la preferencia del usuario (env) y no duplica
 * catálogos de modelos.
 */
export interface ProviderDefinition {
    readonly id: LlmProvider;
    readonly displayName: string;
    /** Variable de entorno donde vive la API key. */
    readonly apiKeyEnv: string;
    readonly defaultModel: string;
    /** `""` si el SDK ya tiene su endpoint. */
    readonly defaultBaseUrl: string;
    readonly create: ModelFactory;
}
