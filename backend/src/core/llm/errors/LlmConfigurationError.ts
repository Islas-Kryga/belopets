import { ServiceUnavailableError } from "../../http/errors/index.js";

/**
 * El proveedor de LLM no está configurado.
 *
 * Es un `503` (no un `500`) porque es infraestructura, no un bug: el servidor
 * arranca igual y `GET /api/agents/tools` sigue funcionando sin API key.
 */
export class LlmConfigurationError extends ServiceUnavailableError {
    constructor(provider: string, apiKeyEnv: string) {
        super(
            `Falta la API key del proveedor "${provider}": define ${apiKeyEnv} en el archivo .env`,
            {
                code: "LLM_NOT_CONFIGURED",
                details: { provider, apiKeyEnv },
            },
        );
    }
}
