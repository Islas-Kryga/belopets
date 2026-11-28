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
        "/pets/{tipo}": { patch: withUser("Body { maxPerMove?, mode? }: tope y modo (el Auditor no se toca)") },
        "/tools": { get: withUser("Catálogo de herramientas para Belopets propios") },
        "/custom-pets": { get: withUser("Belopets propios"), post: withUser("Crea un Belopet propio con herramientas del catálogo") },
        "/custom-pets/{id}": { patch: withUser("Edita un Belopet propio"), delete: withUser("Borra un Belopet propio") },
        "/custom-pets/{id}/toggle": { post: withUser("Enciende o apaga un Belopet propio") },
        "/rules": { get: withUser("Reglas fijas de cada pet"), post: withUser("Body { petType, rules }: cambia una regla (aplica desde el próximo pago)") },
        "/subscriptions": { get: withUser("Suscripciones que vigila Spike (simuladas)") },
        "/settings": { get: withUser("Nombre y $belotag"), patch: withUser("Body { name }: cambia el nombre visible") },
        "/wallet/deposit": { post: withUser("Body { amount }: ingreso simulado al saldo libre") },
        "/wallet/send": { post: withUser("Body { to, amount }: envío simulado desde el saldo libre") },
        "/voice/session": { post: withUser("Token de un solo uso (60 s) para transcripción en vivo con Buildsol") },
        "/voice/transcribe": { post: withUser("Body: audio WebM crudo. Plan B: transcribe un turno grabado") },
        "/voice/turn": { post: withUser("Body { text, sessionId?, approvedProposalId? }: Belo Bot responde { replyText, proposals }. La voz nunca aprueba") },
        "/voice/speak": { post: withUser("Body { text }: voz generada por IA en streaming (audio/mpeg, no usa el sobre)") },
        "/wallet/convert": { post: withUser("Body { amount }: conversión simulada a MXN (tasa fija 18.2)") },
    },
} as const;
