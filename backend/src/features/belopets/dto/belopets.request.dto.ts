import { z } from "zod";
import { WHATSAPP_PHONE } from "../../whatsapp/whatsapp.js";
import { TOOL_IDS } from "../engine/catalog.js";

/** Params de `POST /pets/:tipo/toggle`. */
export const petTypeParamsSchema = z.object({
    tipo: z.enum(["piggie", "spike", "taxie", "auditor", "pulpi"]),
});

/** Params de `POST /proposals/:id/(approve|reject|undo)`. */
export const proposalIdParamsSchema = z.object({
    id: z.string().trim().min(1).max(64),
});

/** Params de `DELETE /memory/:id` y `POST /notifications/:id/read`. */
export const itemIdParamsSchema = z.object({
    id: z.string().trim().min(1).max(120),
});

/** Query de `GET /proposals`: `since` (ISO) trae solo lo que cambió después. */
export const listProposalsQuerySchema = z.object({
    since: z.iso.datetime({ offset: true }).optional(),
});

/** Body de `POST /pause-all`. */
export const pauseAllSchema = z.object({
    paused: z.boolean(),
});

export type PauseAllRequest = z.infer<typeof pauseAllSchema>;

const modeSchema = z.enum(["cauteloso", "equilibrado", "intenso"]);
/** Montos en USD que el usuario escribe a mano: nunca negativos, con techo sano. */
const moneySchema = z.number().finite().min(0).max(100_000);

/** Body de `PATCH /pets/:tipo`: topes, modo y permisos (herramientas del MCP). */
export const updatePetSchema = z
    .object({
        maxPerMove: moneySchema.optional(),
        dailyCap: moneySchema.optional(),
        mode: modeSchema.optional(),
        tools: z.array(z.enum(TOOL_IDS)).max(TOOL_IDS.length).optional(),
    })
    .refine((b) => Object.values(b).some((v) => v !== undefined), { message: "Nada que cambiar" });

/** Body de `POST /rules/parse`. */
export const parseRuleSchema = z.object({ text: z.string().trim().min(3).max(300) });

/** Params de `GET /rules/:petType/simulate`. */
export const workerPetParamsSchema = z.object({ petType: z.enum(["taxie", "piggie", "spike"]) });

/** Query de `GET /wallet/convert/quote`. */
export const convertQuoteQuerySchema = z.object({ amount: z.coerce.number().finite().positive().max(100_000) });

/** Body de `POST /rules`: la regla de un pet, parcial. */
export const ruleUpdateSchema = z.discriminatedUnion("petType", [
    z.object({
        petType: z.literal("taxie"),
        rules: z.strictObject({
            percent: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(25)]).optional(),
            maxPerMonth: moneySchema.optional(),
        }),
    }),
    z.object({
        petType: z.literal("piggie"),
        rules: z.strictObject({
            minFree: moneySchema.optional(),
            maxToYield: moneySchema.optional(),
            mode: modeSchema.optional(),
            emergencyGoal: moneySchema.optional(),
        }),
    }),
    z.object({
        petType: z.literal("spike"),
        rules: z.strictObject({ duplicates: z.boolean().optional(), unused: z.boolean().optional(), unusual: z.boolean().optional() }),
    }),
]);

/** Body de `PATCH /settings`. El belotag no se cambia (se ignora si llega). */
export const updateSettingsSchema = z.object({
    name: z.string().trim().min(1).max(60).optional(),
    /** Se acepta para responder con un error claro: el servidor nunca lo apaga. */
    requireApproval: z.boolean().optional(),
    whatsappReports: z.boolean().optional(),
    fxAlertEnabled: z.boolean().optional(),
    /** Avisa cuando 1 USD vale menos de esto en MXN (simulado). */
    fxAlertThreshold: z.number().min(15).max(20).optional(),
    /** Depósitos automáticos: encenderlos es tu aprobación para esa regla, dentro de los topes. */
    autoDepositImpuestos: z.boolean().optional(),
    autoDepositRindiendo: z.boolean().optional(),
    /** Número para avisos por WhatsApp; "" lo borra. */
    whatsappPhone: z.union([z.string().trim().regex(WHATSAPP_PHONE,"Escribe tu número con + y código de país, solo dígitos."), z.literal("")]).optional(),
});

/** Params de `/custom-pets/:id`. */
export const customPetIdParamsSchema = z.object({
    id: z.string().trim().min(1).max(64),
});

/** Imagen subida de hasta 1 MB (límite del frontend) en base64, con margen. */
const MAX_ICON_CHARS = 1_500_000;

const customPetFields = {
    name: z.string().trim().min(1).max(40),
    job: z.string().trim().max(80),
    // Solo data URLs de imagen: nada de URLs externas que rastreen al usuario.
    icon: z.string().max(MAX_ICON_CHARS).startsWith("data:image/"),
    tools: z.array(z.enum(TOOL_IDS)).min(1).max(TOOL_IDS.length),
    maxPerMove: moneySchema,
    mode: modeSchema,
};

/** Body de `POST /custom-pets` (`NewCustomPet` del frontend). */
export const newCustomPetSchema = z.object(customPetFields);

/** Body de `PATCH /custom-pets/:id`. */
export const updateCustomPetSchema = z.object(customPetFields).partial();

const amountSchema = z.number().finite().positive().max(100_000);

/** Body de `POST /wallet/deposit` y `/wallet/convert`. */
export const walletAmountSchema = z.object({ amount: amountSchema });

/** Body de `POST /wallet/send`. */
export const walletSendSchema = z.object({
    to: z.string().trim().min(1).max(40),
    amount: amountSchema,
});

export type UpdatePetRequest = z.infer<typeof updatePetSchema>;
export type RuleUpdateRequest = z.infer<typeof ruleUpdateSchema>;
export type UpdateSettingsRequest = z.infer<typeof updateSettingsSchema>;
export type NewCustomPetRequest = z.infer<typeof newCustomPetSchema>;
export type UpdateCustomPetRequest = z.infer<typeof updateCustomPetSchema>;
