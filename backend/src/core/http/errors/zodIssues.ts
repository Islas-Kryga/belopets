import type { ZodError } from "zod";

/** Un problema concreto de validación, listo para el frontend. */
export interface FieldIssue {
    readonly field: string;
    readonly message: string;
}

/**
 * Formatea los issues de Zod para el payload de error.
 *
 * Vive en core (y no en cada feature) porque TODAS las validaciones usan Zod:
 * el formato de `details` debe ser idéntico en toda la API.
 */
export function formatZodIssues(error: ZodError): FieldIssue[] {
    return error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
    }));
}
