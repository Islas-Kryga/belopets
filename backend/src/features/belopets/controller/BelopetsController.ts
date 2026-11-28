import type { Request, Response } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { getAuthenticatedUserId } from "../../users/middlewares/requireUser.js";
import {
    pauseAllSchema,
    petTypeParamsSchema,
    proposalIdParamsSchema,
} from "../dto/belopets.request.dto.js";
import type {
    BoxResponseDTO,
    MovementResponseDTO,
    PetResponseDTO,
    ProposalResponseDTO,
    SimulateIncomeResponseDTO,
    StatusResponseDTO,
} from "../dto/index.js";
import { BelopetsMapper } from "../mappers/belopets.mapper.js";
import { approveProposalService } from "../services/approveProposal.service.js";
import { getStatusService } from "../services/getStatus.service.js";
import { listMovementsService } from "../services/listMovements.service.js";
import { listPetsService } from "../services/listPets.service.js";
import { listProposalsService } from "../services/listProposals.service.js";
import { loadBoxAccounts } from "../services/loadBoxAccounts.service.js";
import { rejectProposalService } from "../services/rejectProposal.service.js";
import { setPauseAllService } from "../services/setPauseAll.service.js";
import { simulateIncomeService } from "../services/simulateIncome.service.js";
import { togglePetService } from "../services/togglePet.service.js";
import { undoProposalService } from "../services/undoProposal.service.js";

/** Contrato de `frontend/core/api.ts`: rutas y formas de `frontend/core/types.ts`. */
export class BelopetsController {
    public listPets = async (req: Request, res: Response): Promise<void> => {
        const pets = await listPetsService(getAuthenticatedUserId(req));
        ApiResponse.ok<PetResponseDTO[]>(res, pets.map(BelopetsMapper.toPetDTO), "Pets obtenidos");
    };

    public togglePet = async (req: Request, res: Response): Promise<void> => {
        const { tipo } = petTypeParamsSchema.parse(req.params);
        const pet = await togglePetService(getAuthenticatedUserId(req), tipo);
        ApiResponse.ok<PetResponseDTO>(res, BelopetsMapper.toPetDTO(pet), pet.enabled ? "Pet encendido" : "Pet apagado");
    };

    public listProposals = async (req: Request, res: Response): Promise<void> => {
        const proposals = await listProposalsService(getAuthenticatedUserId(req));
        ApiResponse.ok<ProposalResponseDTO[]>(res, proposals.map(BelopetsMapper.toProposalDTO), "Propuestas obtenidas");
    };

    public approveProposal = async (req: Request, res: Response): Promise<void> => {
        const { id } = proposalIdParamsSchema.parse(req.params);
        const proposal = await approveProposalService(getAuthenticatedUserId(req), id);
        ApiResponse.ok<ProposalResponseDTO>(res, BelopetsMapper.toProposalDTO(proposal), "Aprobado y ejecutado");
    };

    public rejectProposal = async (req: Request, res: Response): Promise<void> => {
        const { id } = proposalIdParamsSchema.parse(req.params);
        const proposal = await rejectProposalService(getAuthenticatedUserId(req), id);
        ApiResponse.ok<ProposalResponseDTO>(res, BelopetsMapper.toProposalDTO(proposal), "Rechazado. No se movió nada.");
    };

    public undoProposal = async (req: Request, res: Response): Promise<void> => {
        const { id } = proposalIdParamsSchema.parse(req.params);
        const proposal = await undoProposalService(getAuthenticatedUserId(req), id);
        ApiResponse.ok<ProposalResponseDTO>(res, BelopetsMapper.toProposalDTO(proposal), "Deshecho. Todo volvió a como estaba.");
    };

    public pauseAll = async (req: Request, res: Response): Promise<void> => {
        const { paused } = pauseAllSchema.parse(req.body);
        const value = await setPauseAllService(getAuthenticatedUserId(req), paused);
        ApiResponse.ok<StatusResponseDTO>(res, { paused: value }, value ? "Pets en pausa" : "Pets activos");
    };

    public getStatus = async (req: Request, res: Response): Promise<void> => {
        const paused = await getStatusService(getAuthenticatedUserId(req));
        ApiResponse.ok<StatusResponseDTO>(res, { paused }, "Estado obtenido");
    };

    public listMovements = async (req: Request, res: Response): Promise<void> => {
        const movements = await listMovementsService(getAuthenticatedUserId(req));
        ApiResponse.ok<MovementResponseDTO[]>(res, movements.map(BelopetsMapper.toMovementDTO), "Movimientos obtenidos");
    };

    public listBoxes = async (req: Request, res: Response): Promise<void> => {
        const boxes = await loadBoxAccounts(getAuthenticatedUserId(req));
        ApiResponse.ok<BoxResponseDTO[]>(res, BelopetsMapper.toBoxDTOs(boxes), "Cajitas obtenidas");
    };

    public simulateIncome = async (req: Request, res: Response): Promise<void> => {
        await simulateIncomeService(getAuthenticatedUserId(req));
        ApiResponse.ok<SimulateIncomeResponseDTO>(res, { ok: true }, "Pago simulado recibido");
    };
}
