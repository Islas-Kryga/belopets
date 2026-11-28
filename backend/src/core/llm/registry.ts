import { UnsupportedProviderError } from "./errors/index.js";
import { deepseekProvider } from "./providers/deepseekProvider.js";
import { geminiProvider } from "./providers/geminiProvider.js";
import type { LlmProvider, ProviderDefinition } from "./types.js";

/**
 * Registro de proveedores.
 *
 * Para agregar uno: crea `providers/<nombre>Provider.ts` con su
 * `ProviderDefinition`, agrégalo aquí y suma su id al tipo `AiProvider` de
 * `metaconfig`.
 */
const PROVIDERS: Readonly<Record<LlmProvider, ProviderDefinition>> = {
    deepseek: deepseekProvider,
    gemini: geminiProvider,
};

const SUPPORTED: readonly string[] = Object.keys(PROVIDERS);

/** Todos los proveedores registrados (para introspección/health). */
export function listProviders(): ProviderDefinition[] {
    return Object.values(PROVIDERS);
}

/**
 * Resuelve un proveedor por id.
 *
 * @throws {UnsupportedProviderError} si el id no existe.
 */
export function getProvider(id: string): ProviderDefinition {
    const provider = PROVIDERS[id as LlmProvider];

    if (!provider) {
        throw new UnsupportedProviderError(id, SUPPORTED);
    }

    return provider;
}
