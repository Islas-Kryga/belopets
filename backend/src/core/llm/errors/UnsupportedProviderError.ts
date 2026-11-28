import { ServiceUnavailableError } from "../../http/errors/index.js";

/** Se pidió un proveedor que no está registrado. */
export class UnsupportedProviderError extends ServiceUnavailableError {
    constructor(provider: string, supported: readonly string[]) {
        super(
            `Proveedor de LLM no soportado: "${provider}". Usa: ${supported.join(", ")}`,
            {
                code: "LLM_UNSUPPORTED_PROVIDER",
                details: { provider, supported },
            },
        );
    }
}
