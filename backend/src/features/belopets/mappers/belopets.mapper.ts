import type { Account } from "../../accounts/index.js";
import type { Transaction } from "../../transactions/index.js";
import type {
    BoxResponseDTO,
    CustomPetResponseDTO,
    MovementResponseDTO,
    PetResponseDTO,
    ProposalResponseDTO,
} from "../dto/index.js";
import { BOX_GOALS, PET_CATALOG, PET_DEFAULTS } from "../engine/catalog.js";
import type { BoxId, CustomPet, GoalBoxId, PetConfig, PetType, Proposal } from "../types/index.js";

const ACTORS: readonly string[] = ["piggie", "spike", "taxie", "auditor", "pulpi", "belo"];

const BOXES: Record<BoxId, Omit<BoxResponseDTO, "amount">> = {
    disponible: { id: "disponible", name: "Libre", group: "disponible", petType: null },
    impuestos: { id: "impuestos", name: "Impuestos", group: "reservado", petType: "taxie", note: "Estimación" },
    rendimiento: { id: "rendimiento", name: "Rindiendo", group: "reservado", petType: "piggie", note: "MEXt 4.50% anual · saldo simulado" },
    emergencias: { id: "emergencias", name: "Emergencias", group: "reservado", petType: "piggie", note: "Para imprevistos" },
};

export class BelopetsMapper {
    public static toPetDTO(config: PetConfig): PetResponseDTO {
        const info = PET_CATALOG[config.type];
        return {
            type: config.type,
            name: info.name,
            job: info.job,
            description: info.description,
            can: info.can,
            cannot: info.cannot,
            maxPerMove: config.maxPerMove,
            dailyCap: config.dailyCap,
            tools: config.tools,
            allowedTools: PET_DEFAULTS[config.type].tools,
            mode: config.mode,
            enabled: config.enabled,
            locked: info.locked,
        };
    }

    public static toCustomPetDTO(pet: CustomPet): CustomPetResponseDTO {
        // El estado se guarda en Supabase como JSON: al cargarlo, createdAt llega
        // como string, no como Date. `new Date(...)` lo acepta en los dos casos
        // (igual que las cuentas y las transacciones, que reviven sus fechas al
        // importar). Sin esto, GET /custom-pets daba 500 y /pets no mostraba
        // ningún Belopet personalizado aunque sí se hubiera creado.
        return { ...pet, createdAt: new Date(pet.createdAt).toISOString() };
    }

    public static toProposalDTO(proposal: Proposal): ProposalResponseDTO {
        const { movementId: _internal, ...dto } = proposal;
        return dto;
    }

    /** Siempre las cuatro cajitas; una cuenta que no existe se muestra en 0. */
    public static toBoxDTOs(
        accounts: Partial<Record<BoxId, Account>>,
        goals: Readonly<Record<GoalBoxId, number>> = BOX_GOALS,
    ): BoxResponseDTO[] {
        return (Object.keys(BOXES) as BoxId[]).map((id) => ({
            ...BOXES[id],
            amount: accounts[id]?.balance ?? 0,
            ...(id === "disponible" ? {} : { goal: goals[id] }),
        }));
    }

    public static toMovementDTO(tx: Transaction): MovementResponseDTO {
        const agent = tx.agent?.toLowerCase() ?? "";
        // `as`: ACTORS.includes ya garantizó que es uno de esos literales.
        const actor = ACTORS.includes(agent) ? (agent as PetType | "belo") : "user";
        const byPet = actor !== "user" && actor !== "belo";

        return {
            id: tx.id,
            actor,
            title: tx.description,
            amount: Math.abs(tx.amount),
            direction: BelopetsMapper.directionOf(tx, byPet),
            createdAt: tx.occurredAt.toISOString(),
            why: tx.note ?? tx.category ?? "",
            status: tx.status,
        };
    }

    private static directionOf(tx: Transaction, byPet: boolean): MovementResponseDTO["direction"] {
        // Rechazado o congelado: quedó en el historial, pero no movió saldo.
        if (tx.status === "rejected" || tx.type === "security") return "none";
        // Un pet solo mueve entre tus cajitas; nunca saca dinero de tu cuenta.
        if (byPet && (tx.type === "tax" || tx.type === "saving" || tx.type === "transfer")) return "internal";
        if (tx.amount > 0) return "in";
        if (tx.amount < 0) return "out";
        return "none";
    }
}
