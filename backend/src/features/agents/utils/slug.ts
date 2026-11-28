import { InvalidSubagentNameError } from "../errors/index.js";
import { RESERVED_TOOL_NAMES } from "../../../core/tools/index.js";

/** Longitud máxima: mantiene el slug legible dentro del prompt del LLM. */
const MAX_SLUG_LENGTH = 40;

/**
 * Convierte el nombre que escribe el usuario en un identificador seguro para el
 * LLM.
 *
 * `"Analista de Riesgo"` → `"analista-de-riesgo"`
 *
 * Reglas: sin acentos, minúsculas, solo `[a-z0-9-]`, sin guiones repetidos ni en
 * los extremos. Se evita que el slug choque con herramientas internas de
 * `deepagents` (`task`, `general-purpose`, ...), porque el nombre del subagente
 * es el valor que el modelo envía en `task.subagent_type`.
 *
 * @throws {InvalidSubagentNameError} si el nombre no produce un slug válido.
 */
export function toSubagentSlug(name: string): string {
    const slug = name
        .normalize("NFD")
        // Quita diacríticos: "Riesgo ágil" -> "Riesgo agil"
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, MAX_SLUG_LENGTH)
        .replace(/-+$/g, "");

    if (slug === "") {
        throw new InvalidSubagentNameError(name);
    }

    if (RESERVED_TOOL_NAMES.has(slug)) {
        throw new InvalidSubagentNameError(
            name,
            `se traduce a "${slug}", un identificador reservado por el sistema`,
        );
    }

    return slug;
}
