import "dotenv/config";
import { getEnvInt, getEnvList, getEnvNumber, getEnvOptional } from "./utils.js";

/** Proveedores de LLM con implementación en `core/llm/providers/`. */
export type AiProvider = "deepseek" | "gemini";

/** Implementación de persistencia activa. */
export type PersistenceDriver = "drizzle" | "memory";

/**
 * Proveedor de LLM. Se puede forzar con `AI_PROVIDER`; si no, se detecta por la
 * API key disponible. Los valores por defecto de cada proveedor (modelo y base
 * URL) viven en `core/llm/providers/`, no aquí.
 */
const detectedProvider: AiProvider = ((): AiProvider => {
    const explicit = getEnvOptional("AI_PROVIDER", "").trim().toLowerCase();

    if (explicit === "deepseek" || explicit === "gemini") {
        return explicit;
    }

    const hasDeepSeek = getEnvOptional("DEEPSEEK_API_KEY", "").trim() !== "";
    const hasGemini = getEnvOptional("GEMINI_API_KEY", "").trim() !== "";

    return hasGemini && !hasDeepSeek ? "gemini" : "deepseek";
})();

/**
 * Persistencia: `drizzle` (MySQL) o `memory` (para tests/demo sin base).
 *
 * Se puede forzar con `PERSISTENCE`. Si no está definida se usa MySQL, que es
 * el modo real; `memory` existe para correr el proyecto sin levantar la base.
 */
const detectedPersistence: PersistenceDriver =
    getEnvOptional("PERSISTENCE", "drizzle").trim().toLowerCase() === "memory"
        ? "memory"
        : "drizzle";


export const METACONFIG = {
    server: {
        port: getEnvInt("PORT", 5000),
    },
    ai: {
        provider: detectedProvider,
        /**
         * Modelo del orquestador principal. `""` = el default del proveedor
         * (definido en `core/llm/providers/`).
         */
        mainModel: getEnvOptional("AI_MAIN_MODEL", ""),
        /** Modelo por defecto de los subagentes (vacío => usa `mainModel`). */
        subagentModel: getEnvOptional("AI_SUBAGENT_MODEL", ""),
        /**
         * Base URL explícita. `""` = la que define el proveedor en
         * `core/llm/providers/`.
         */
        baseUrl: getEnvOptional("AI_BASE_URL", ""),
        temperature: getEnvNumber("AI_TEMPERATURE", 0.2),
        /** Timeout de cada llamada al modelo, en milisegundos. */
        timeoutMs: getEnvInt("AI_TIMEOUT_MS", 120_000),
        maxRetries: getEnvInt("AI_MAX_RETRIES", 2),
        /** Límites de negocio por usuario. */
        maxSubagentsPerUser: getEnvInt("AGENTS_MAX_SUBAGENTS_PER_USER", 20),
        maxToolsPerSubagent: getEnvInt("AGENTS_MAX_TOOLS_PER_SUBAGENT", 10),
    },
    http: {
        /**
         * Orígenes permitidos para CORS (lista separada por comas en
         * `CORS_ORIGINS`). `*` por defecto: el MVP no usa cookies.
         */
        corsOrigins: getEnvList("CORS_ORIGINS").length > 0
            ? getEnvList("CORS_ORIGINS")
            : ["*"],
    },
    voice: {
        /** Buildsol (voz). Solo en el servidor; nunca llega al navegador. */
        solApiKey: getEnvOptional("SOL_API_KEY", ""),
        solBaseUrl: getEnvOptional("SOL_BASE_URL", "https://api.buildsol.ai"),
        /** Vacío = la voz por defecto de Buildsol. La demo usa una de Colombia. */
        solVoiceId: getEnvOptional("SOL_VOICE_ID", ""),
        /** Gemini solo clasifica la intención de la frase; sin clave, palabras clave. */
        geminiApiKey: getEnvOptional("GEMINI_API_KEY", ""),
        intentModel: getEnvOptional("VOICE_INTENT_MODEL", "gemini-3.5-flash-lite"),
        /** Más que esto y la llamada se siente trabada: se usan palabras clave. */
        intentTimeoutMs: getEnvInt("VOICE_INTENT_TIMEOUT_MS", 3_000),
        /** Pulpi entiende y redacta en una sola llamada; más que esto y responde con su plantilla. */
        replyTimeoutMs: getEnvInt("VOICE_REPLY_TIMEOUT_MS", 5_000),
    },
    db: {
        persistence: detectedPersistence,
        host: getEnvOptional("DB_HOST", "localhost"),
        port: getEnvInt("DB_PORT", 3306),
        user: getEnvOptional("DB_USER", "root"),
        /**
         * Sin valor por defecto a propósito: una contraseña vacía en producción
         * es un accidente silencioso. En local, `mysql` sin contraseña funciona
         * igual porque MySQL no la pide.
         */
        password: getEnvOptional("DB_PASSWORD", ""),
        name: getEnvOptional("DB_NAME", "hackaton"),
        connectionLimit: getEnvInt("DB_POOL_MAX", 10),
        /** `DB_LOG=true` imprime cada query (útil para depurar). */
        logQueries: getEnvOptional("DB_LOG", "false").trim().toLowerCase() === "true",
    },
} as const;
