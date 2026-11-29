import type { Request, Response } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { getAuthenticatedUserId } from "../../users/middlewares/requireUser.js";
import {
    convertQuoteQuerySchema,
    customPetIdParamsSchema,
    listProposalsQuerySchema,
    newCustomPetSchema,
    parseRuleSchema,
    pauseAllSchema,
    petTypeParamsSchema,
    proposalIdParamsSchema,
    ruleUpdateSchema,
    updateCustomPetSchema,
    updatePetSchema,
    updateSettingsSchema,
    walletAmountSchema,
    walletSendSchema,
    workerPetParamsSchema,
    itemIdParamsSchema,
} from "../dto/belopets.request.dto.js";
import type {
    AchievementResponseDTO,
    MonthlyReportResponseDTO,
    StreakResponseDTO,
    BoxResponseDTO,
    ConvertQuoteResponseDTO,
    ParsedRuleResponseDTO,
    PermissionChangeResponseDTO,
    RuleSimulationResponseDTO,
    TodayResponseDTO,
    CustomPetResponseDTO,
    DeleteCustomPetResponseDTO,
    MovementResponseDTO,
    PetResponseDTO,
    PetToolResponseDTO,
    ProposalResponseDTO,
    ProposalWithBoxesResponseDTO,
    RuleSetResponseDTO,
    SettingsResponseDTO,
    SimulateIncomeResponseDTO,
    SkippedDecisionResponseDTO,
    StatusResponseDTO,
    SubscriptionResponseDTO,
    FxResponseDTO,
    MemoryFactResponseDTO,
    NotificationResponseDTO,
    RecommendationResponseDTO,
    WeeklyReportResponseDTO,
    MissionsResponseDTO,
    PetMoodResponseDTO,
    RankingResponseDTO,
} from "../dto/index.js";
import { PET_TOOLS, goalsOf } from "../engine/catalog.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { BelopetsMapper } from "../mappers/belopets.mapper.js";
import { approveProposalService } from "../services/approveProposal.service.js";
import type { ProposalResult } from "../services/approveProposal.service.js";
import { createCustomPetService } from "../services/createCustomPet.service.js";
import { deleteCustomPetService } from "../services/deleteCustomPet.service.js";
import { getRulesService } from "../services/getRules.service.js";
import { getMonthlyReportService, getWeeklyReportService } from "../services/getMonthlyReport.service.js";
import { getStreakService } from "../services/getStreak.service.js";
import { getFxService } from "../services/getFx.service.js";
import { getMissionsService, recordHabit } from "../services/missions.service.js";
import { listMoodsService } from "../services/moods.service.js";
import { getRankingService } from "../services/ranking.service.js";
import { forgetMemoryService, listMemoryService } from "../services/memory.service.js";
import { listRecommendationsService } from "../services/listRecommendations.service.js";
import { listNotificationsService, markNotificationReadService } from "../services/notifications.service.js";
import { listAchievementsService } from "../services/listAchievements.service.js";
import { getTodayService } from "../services/getToday.service.js";
import { listPermissionLogService } from "../services/listPermissionLog.service.js";
import { parseRuleService } from "../services/parseRule.service.js";
import { quoteConvertService } from "../services/quoteConvert.service.js";
import { simulateRuleService } from "../services/simulateRule.service.js";
import { getSettingsService } from "../services/getSettings.service.js";
import { listCustomPetsService } from "../services/listCustomPets.service.js";
import { listDecisionsService } from "../services/listDecisions.service.js";
import { listSubscriptionsService } from "../services/listSubscriptions.service.js";
import { updateCustomPetService } from "../services/updateCustomPet.service.js";
import { updatePetService } from "../services/updatePet.service.js";
import { updateRulesService } from "../services/updateRules.service.js";
import { updateSettingsService } from "../services/updateSettings.service.js";
import { getReferralService } from "../services/referral.service.js";
import type { ReferralResponseDTO } from "../services/referral.service.js";
import { walletConvertService } from "../services/walletConvert.service.js";
import { walletDepositService } from "../services/walletDeposit.service.js";
import { walletSendService } from "../services/walletSend.service.js";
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
const goals = (userId: string) => goalsOf(getBelopetsState(userId).rules);
const withBoxes = ({ proposal, boxes }: ProposalResult, userId: string): ProposalWithBoxesResponseDTO => ({
    ...BelopetsMapper.toProposalDTO(proposal),
    boxes: BelopetsMapper.toBoxDTOs(boxes, goals(userId)),
});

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
        const { since } = listProposalsQuerySchema.parse(req.query);
        const proposals = await listProposalsService(getAuthenticatedUserId(req), since);
        ApiResponse.ok<ProposalResponseDTO[]>(res, proposals.map(BelopetsMapper.toProposalDTO), "Propuestas obtenidas");
    };

    public listDecisions = async (req: Request, res: Response): Promise<void> => {
        const decisions = await listDecisionsService(getAuthenticatedUserId(req));
        ApiResponse.ok<SkippedDecisionResponseDTO[]>(res, [...decisions], "Decisiones obtenidas");
    };

    public approveProposal = async (req: Request, res: Response): Promise<void> => {
        const { id } = proposalIdParamsSchema.parse(req.params);
        const result = await approveProposalService(getAuthenticatedUserId(req), id);
        recordHabit(getAuthenticatedUserId(req), "decidir");
        ApiResponse.ok<ProposalWithBoxesResponseDTO>(res, withBoxes(result, getAuthenticatedUserId(req)), "Aprobado y ejecutado");
    };

    public rejectProposal = async (req: Request, res: Response): Promise<void> => {
        const { id } = proposalIdParamsSchema.parse(req.params);
        const proposal = await rejectProposalService(getAuthenticatedUserId(req), id);
        recordHabit(getAuthenticatedUserId(req), "decidir");
        ApiResponse.ok<ProposalResponseDTO>(res, BelopetsMapper.toProposalDTO(proposal), "Rechazado. No se movió nada.");
    };

    public undoProposal = async (req: Request, res: Response): Promise<void> => {
        const { id } = proposalIdParamsSchema.parse(req.params);
        const result = await undoProposalService(getAuthenticatedUserId(req), id);
        ApiResponse.ok<ProposalWithBoxesResponseDTO>(res, withBoxes(result, getAuthenticatedUserId(req)), "Deshecho. Todo volvió a como estaba.");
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
        const userId = getAuthenticatedUserId(req);
        const boxes = await loadBoxAccounts(userId);
        ApiResponse.ok<BoxResponseDTO[]>(res, BelopetsMapper.toBoxDTOs(boxes, goals(userId)), "Cajitas obtenidas");
    };

    public simulateIncome = async (req: Request, res: Response): Promise<void> => {
        await simulateIncomeService(getAuthenticatedUserId(req));
        ApiResponse.ok<SimulateIncomeResponseDTO>(res, { ok: true }, "Pago simulado recibido");
    };

    public updatePet = async (req: Request, res: Response): Promise<void> => {
        const { tipo } = petTypeParamsSchema.parse(req.params);
        const changes = updatePetSchema.parse(req.body);
        const pet = await updatePetService(getAuthenticatedUserId(req), tipo, changes);
        ApiResponse.ok<PetResponseDTO>(res, BelopetsMapper.toPetDTO(pet), "Pet actualizado");
    };

    public listTools = async (_req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<PetToolResponseDTO[]>(res, [...PET_TOOLS], "Herramientas obtenidas");
    };

    public listCustomPets = async (req: Request, res: Response): Promise<void> => {
        const pets = await listCustomPetsService(getAuthenticatedUserId(req));
        ApiResponse.ok<CustomPetResponseDTO[]>(res, pets.map(BelopetsMapper.toCustomPetDTO), "Belopets obtenidos");
    };

    public createCustomPet = async (req: Request, res: Response): Promise<void> => {
        const data = newCustomPetSchema.parse(req.body);
        const pet = await createCustomPetService(getAuthenticatedUserId(req), data);
        ApiResponse.created<CustomPetResponseDTO>(res, BelopetsMapper.toCustomPetDTO(pet), "Belopet creado");
    };

    public updateCustomPet = async (req: Request, res: Response): Promise<void> => {
        const { id } = customPetIdParamsSchema.parse(req.params);
        const changes = updateCustomPetSchema.parse(req.body);
        const pet = await updateCustomPetService(getAuthenticatedUserId(req), id, changes);
        ApiResponse.ok<CustomPetResponseDTO>(res, BelopetsMapper.toCustomPetDTO(pet), "Belopet actualizado");
    };

    public toggleCustomPet = async (req: Request, res: Response): Promise<void> => {
        const { id } = customPetIdParamsSchema.parse(req.params);
        const pet = await updateCustomPetService(getAuthenticatedUserId(req), id, { toggle: true });
        ApiResponse.ok<CustomPetResponseDTO>(res, BelopetsMapper.toCustomPetDTO(pet), pet.enabled ? "Belopet encendido" : "Belopet apagado");
    };

    public deleteCustomPet = async (req: Request, res: Response): Promise<void> => {
        const { id } = customPetIdParamsSchema.parse(req.params);
        await deleteCustomPetService(getAuthenticatedUserId(req), id);
        ApiResponse.ok<DeleteCustomPetResponseDTO>(res, { ok: true }, "Belopet eliminado");
    };

    public getRules = async (req: Request, res: Response): Promise<void> => {
        const rules = await getRulesService(getAuthenticatedUserId(req));
        ApiResponse.ok<RuleSetResponseDTO>(res, rules, "Reglas obtenidas");
    };

    public updateRules = async (req: Request, res: Response): Promise<void> => {
        const update = ruleUpdateSchema.parse(req.body);
        const rules = await updateRulesService(getAuthenticatedUserId(req), update);
        ApiResponse.ok<RuleSetResponseDTO>(res, rules, "Regla guardada. Aplica desde el próximo pago.");
    };

    public listSubscriptions = async (req: Request, res: Response): Promise<void> => {
        const subscriptions = await listSubscriptionsService(getAuthenticatedUserId(req));
        ApiResponse.ok<SubscriptionResponseDTO[]>(res, [...subscriptions], "Suscripciones obtenidas");
    };

    public getSettings = async (req: Request, res: Response): Promise<void> => {
        const settings = await getSettingsService(getAuthenticatedUserId(req));
        ApiResponse.ok<SettingsResponseDTO>(res, settings, "Configuración obtenida");
    };

    public updateSettings = async (req: Request, res: Response): Promise<void> => {
        const changes = updateSettingsSchema.parse(req.body);
        const settings = await updateSettingsService(getAuthenticatedUserId(req), changes);
        ApiResponse.ok<SettingsResponseDTO>(res, settings, "Configuración guardada");
    };

    public getReferral = (req: Request, res: Response): void => {
        ApiResponse.ok<ReferralResponseDTO>(res, getReferralService(getAuthenticatedUserId(req)), "Referidos (simulado)");
    };

    public walletDeposit = async (req: Request, res: Response): Promise<void> => {
        const { amount } = walletAmountSchema.parse(req.body);
        const tx = await walletDepositService(getAuthenticatedUserId(req), amount);
        ApiResponse.ok<MovementResponseDTO>(res, BelopetsMapper.toMovementDTO(tx), "Ingreso registrado (simulado)");
    };

    public walletSend = async (req: Request, res: Response): Promise<void> => {
        const { to, amount } = walletSendSchema.parse(req.body);
        const tx = await walletSendService(getAuthenticatedUserId(req), to, amount);
        ApiResponse.ok<MovementResponseDTO>(res, BelopetsMapper.toMovementDTO(tx), "Envío registrado (simulado)");
    };

    public getStreak = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<StreakResponseDTO>(res, await getStreakService(getAuthenticatedUserId(req)), "Tu racha");
    };

    public listAchievements = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<AchievementResponseDTO[]>(res, await listAchievementsService(getAuthenticatedUserId(req)), "Tus logros");
    };

    public getMonthlyReport = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<MonthlyReportResponseDTO>(res, await getMonthlyReportService(getAuthenticatedUserId(req)), "Tu mes con tus pets");
    };

    public getWeeklyReport = async (req: Request, res: Response): Promise<void> => {
        recordHabit(getAuthenticatedUserId(req), "coach");
        ApiResponse.ok<WeeklyReportResponseDTO>(res, await getWeeklyReportService(getAuthenticatedUserId(req)), "Tu semana con tus pets");
    };

    public getFx = async (_req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<FxResponseDTO>(res, await getFxService(), "Tasa de hoy (simulada)");
    };

    public listMemory = async (req: Request, res: Response): Promise<void> => {
        // Belo Bot lee la memoria al cargar: solo la pantalla /memoria (?vista=1) cuenta como hábito.
        if (req.query.vista) recordHabit(getAuthenticatedUserId(req), "memoria");
        ApiResponse.ok<MemoryFactResponseDTO[]>(res, await listMemoryService(getAuthenticatedUserId(req)), "Lo que Pulpi sabe de ti");
    };

    public forgetMemory = async (req: Request, res: Response): Promise<void> => {
        const { id } = itemIdParamsSchema.parse(req.params);
        ApiResponse.ok<MemoryFactResponseDTO[]>(res, await forgetMemoryService(getAuthenticatedUserId(req), id), "Listo, Pulpi lo olvidó");
    };

    public listRecommendations = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<RecommendationResponseDTO[]>(res, await listRecommendationsService(getAuthenticatedUserId(req)), "Recomendaciones");
    };

    public listNotifications = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<NotificationResponseDTO[]>(res, await listNotificationsService(getAuthenticatedUserId(req)), "Avisos");
    };

    public markNotificationRead = async (req: Request, res: Response): Promise<void> => {
        const { id } = itemIdParamsSchema.parse(req.params);
        recordHabit(getAuthenticatedUserId(req), "avisos");
        ApiResponse.ok<NotificationResponseDTO[]>(res, await markNotificationReadService(getAuthenticatedUserId(req), id), "Aviso leído");
    };

    public getMissions = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<MissionsResponseDTO>(res, await getMissionsService(getAuthenticatedUserId(req)), "Tus misiones");
    };

    public listMoods = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<PetMoodResponseDTO[]>(res, await listMoodsService(getAuthenticatedUserId(req)), "Cómo están tus pets");
    };

    public getRanking = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<RankingResponseDTO>(res, await getRankingService(getAuthenticatedUserId(req)), "Ranking (demo)");
    };

    public parseRule = async (req: Request, res: Response): Promise<void> => {
        const { text } = parseRuleSchema.parse(req.body);
        ApiResponse.ok<ParsedRuleResponseDTO>(res, await parseRuleService(text), "Así entendí tu regla. No se guardó nada todavía.");
    };

    public simulateRule = async (req: Request, res: Response): Promise<void> => {
        const { petType } = workerPetParamsSchema.parse(req.params);
        const result = await simulateRuleService(getAuthenticatedUserId(req), petType);
        ApiResponse.ok<RuleSimulationResponseDTO>(res, result, "Simulación sobre el último mes");
    };

    public getToday = async (req: Request, res: Response): Promise<void> => {
        ApiResponse.ok<TodayResponseDTO>(res, await getTodayService(getAuthenticatedUserId(req)), "Lo que puedes gastar hoy");
    };

    public listPermissionLog = async (req: Request, res: Response): Promise<void> => {
        const { tipo } = petTypeParamsSchema.parse(req.params);
        const log = await listPermissionLogService(getAuthenticatedUserId(req), tipo);
        ApiResponse.ok<PermissionChangeResponseDTO[]>(res, [...log], "Registro de permisos");
    };

    public quoteConvert = async (req: Request, res: Response): Promise<void> => {
        const { amount } = convertQuoteQuerySchema.parse(req.query);
        ApiResponse.ok<ConvertQuoteResponseDTO | null>(res, await quoteConvertService(amount), "Mejor ruta (tasas simuladas)");
    };

    public walletConvert = async (req: Request, res: Response): Promise<void> => {
        const { amount } = walletAmountSchema.parse(req.body);
        const tx = await walletConvertService(getAuthenticatedUserId(req), amount);
        ApiResponse.ok<MovementResponseDTO>(res, BelopetsMapper.toMovementDTO(tx), "Conversión registrada (simulada)");
    };
}
