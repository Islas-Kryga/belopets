/**
 * Quién autorizó la operación. `user`: la persona la ordenó ella misma
 * (ingresar, enviar, convertir). `proposal`: tocó Aprobar en la propuesta de un
 * pet. `undo`: tocó Deshacer dentro de la ventana.
 */
export type McpApproval =
    | { readonly by: "user" }
    | { readonly by: "proposal"; readonly proposalId: string }
    | { readonly by: "undo"; readonly proposalId: string };
