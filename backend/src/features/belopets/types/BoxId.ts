/** Cajitas que ve el frontend. Se proyectan desde `accounts` (ver `KIND_BY_BOX`). */
export type BoxId = "disponible" | "impuestos" | "rendimiento" | "emergencias";

/** Cajitas con meta (todas menos el saldo libre). */
export type GoalBoxId = Exclude<BoxId, "disponible">;
