import { z } from "zod";

/** Params de `POST /pets/:tipo/toggle`. */
export const petTypeParamsSchema = z.object({
    tipo: z.enum(["piggie", "spike", "taxie", "auditor"]),
});

/** Params de `POST /proposals/:id/(approve|reject|undo)`. */
export const proposalIdParamsSchema = z.object({
    id: z.string().trim().min(1).max(64),
});

/** Body de `POST /pause-all`. */
export const pauseAllSchema = z.object({
    paused: z.boolean(),
});

export type PauseAllRequest = z.infer<typeof pauseAllSchema>;
