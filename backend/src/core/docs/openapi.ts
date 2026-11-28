/**
 * Especificación OpenAPI que se publica en `GET /api/docs`.
 *
 * Se mantiene a mano (SKILL.md §11): si agregas o cambias un endpoint,
 * actualízalo aquí. Todas las respuestas usan el sobre `ApiResponse`.
 */
const userHeader = {
    name: "x-user-id",
    in: "header",
    required: true,
    schema: { type: "string", example: "general" },
} as const;

const envelope = { description: "Sobre ApiResponse `{ code, data, msg, error? }`" } as const;

const withUser = (summary: string) => ({
    summary,
    parameters: [userHeader],
    responses: { "200": envelope },
});

export const OPENAPI_SPEC = {
    openapi: "3.1.0",
    info: {
        title: "Belopets API",
        version: "0.1.0",
        description: "Backend de Belopets (Express 5). Datos simulados.",
    },
    servers: [{ url: "/api" }],
    paths: {
        "/health": { get: { summary: "Estado del servidor y de MySQL", responses: { "200": envelope, "503": envelope } } },
        "/users": { get: withUser("Lista usuarios") },
        "/users/me": { get: withUser("Usuario actual") },
        "/accounts": { get: withUser("Cuentas (cajitas) del usuario") },
        "/accounts/{id}": { get: withUser("Una cuenta del usuario") },
        "/transactions": { get: withUser("Movimientos del usuario (?limit=1..50)") },
        "/agents/tools": { get: withUser("Catálogo de herramientas") },
        "/agents/subagents": { get: withUser("Subagentes del usuario"), post: withUser("Crea un subagente") },
        "/agents/subagents/{id}": { patch: withUser("Activa o desactiva un subagente") },
        "/agents/chat": { post: withUser("Chat con el orquestador (Belo Bot)") },
        "/agents/approvals": { get: withUser("Aprobaciones pendientes del chat") },
        "/agents/approvals/{id}": { post: withUser("Aprueba o rechaza una acción del chat") },
        // Contrato del frontend (frontend/core/types.ts). Montos por reglas fijas, nunca por el LLM.
        "/pets": { get: withUser("Pets (Piggie, Spike, Taxie, Auditor) con su configuración") },
        "/pets/{tipo}/toggle": { post: withUser("Enciende o apaga un pet (el Auditor no se apaga)") },
        "/proposals": { get: withUser("Propuestas del último pago, revisadas por el Auditor") },
        "/proposals/{id}/approve": { post: withUser("Aprueba y ejecuta (bloqueado en pausa o si el Auditor la detiene)") },
        "/proposals/{id}/reject": { post: withUser("Rechaza; no mueve dinero") },
        "/proposals/{id}/undo": { post: withUser("Deshace dentro de 30 s") },
        "/pause-all": { post: withUser("Body { paused: boolean }: pausa a todos los pets") },
        "/status": { get: withUser("Estado de pausa") },
        "/movements": { get: withUser("Historial explicado (últimos 50)") },
        "/boxes": { get: withUser("Cajitas: libre, impuestos, rendimiento") },
        "/simulate/income": { post: withUser("Simula un pago de $500 (dato simulado) y genera propuestas") },
    },
} as const;
