import type { Request, Response } from "express";
import { getAvailableTools } from "../../../core/tools/index.js";
import { demoState } from "../data/demoState.js";

/**
 * Controlador del puente del frontend.
 *
 * IMPORTANTE: estas rutas devuelven el JSON CRUDO (res.json), sin el sobre
 * `{code, data, msg}` de `ApiResponse`, porque el frontend hace
 * `fetch(...).then(r => r.json())` y espera el arreglo/objeto directo
 * (`frontend/core/api.ts`). El error se devuelve como `{ message }` con el
 * código HTTP, que es lo que el frontend lee (`data.detail ?? data.message`).
 */
export class FrontendBridgeController {
    public getPets = (_req: Request, res: Response): void => {
        res.json(demoState.getPets());
    };

    public togglePet = (req: Request, res: Response): void => {
        const pet = demoState.findPet(req.params.tipo as string);
        if (!pet) {
            res.status(404).json({ message: "No encontramos ese pet." });
            return;
        }
        if (pet.locked) {
            res.status(400).json({ message: "El Auditor siempre está activo para protegerte." });
            return;
        }
        res.json(demoState.togglePet(req.params.tipo as string));
    };

    public getTools = (_req: Request, res: Response): void => {
        // El frontend espera { id, name, description, movesMoney }.
        res.json(
            getAvailableTools().map((tool) => ({
                id: tool.id,
                name: tool.displayName,
                description: tool.description,
                movesMoney: tool.requiresApproval,
            })),
        );
    };

    public getProposals = (_req: Request, res: Response): void => {
        res.json(demoState.getProposals());
    };

    public approveProposal = (req: Request, res: Response): void => {
        try {
            const proposal = demoState.approveProposal(req.params.id as string);
            if (!proposal) {
                res.status(404).json({ message: "No encontramos esa propuesta." });
                return;
            }
            res.json(proposal);
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "No se pudo aprobar." });
        }
    };

    public rejectProposal = (req: Request, res: Response): void => {
        const proposal = demoState.rejectProposal(req.params.id as string);
        if (!proposal) {
            res.status(404).json({ message: "No encontramos esa propuesta." });
            return;
        }
        res.json(proposal);
    };

    public undoProposal = (req: Request, res: Response): void => {
        const proposal = demoState.undoProposal(req.params.id as string);
        if (!proposal) {
            res.status(404).json({ message: "No encontramos esa propuesta." });
            return;
        }
        res.json(proposal);
    };

    public getStatus = (_req: Request, res: Response): void => {
        res.json(demoState.getStatus());
    };

    public pauseAll = (req: Request, res: Response): void => {
        const paused = (req.body as { paused?: unknown } | undefined)?.paused;
        if (typeof paused !== "boolean") {
            res.status(400).json({ message: "Falta paused (true o false)." });
            return;
        }
        res.json(demoState.setPaused(paused));
    };

    public getRules = (_req: Request, res: Response): void => {
        res.json(demoState.getRules());
    };

    public updateRules = (req: Request, res: Response): void => {
        try {
            res.json(demoState.updateRules(req.body as { petType?: string; rules?: Record<string, unknown> }));
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Regla no válida." });
        }
    };

    public getBoxes = (_req: Request, res: Response): void => {
        res.json(demoState.getBoxes());
    };

    public getSubscriptions = (_req: Request, res: Response): void => {
        res.json(demoState.getSubscriptions());
    };

    public getMovements = (_req: Request, res: Response): void => {
        res.json(demoState.getMovements());
    };

    public getSettings = (_req: Request, res: Response): void => {
        res.json(demoState.getSettings());
    };

    public getFxQuote = (_req: Request, res: Response): void => {
        res.json(demoState.getFxQuote());
    };

    public getReferral = (_req: Request, res: Response): void => {
        res.json(demoState.getReferral());
    };

    public getDailyChallenge = (_req: Request, res: Response): void => {
        res.json(demoState.getDailyChallenge());
    };

    public completeDailyChallenge = (_req: Request, res: Response): void => {
        try {
            res.json(demoState.completeDailyChallenge());
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "No se pudo completar el reto." });
        }
    };

    public getMissions = (_req: Request, res: Response): void => {
        res.json(demoState.getMissions());
    };

    public completeMission = (req: Request, res: Response): void => {
        try {
            res.json(demoState.completeMission(req.params.id as string));
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "No se pudo completar la misión." });
        }
    };

    public updateSettings = (req: Request, res: Response): void => {
        res.json(demoState.updateSettings(req.body as { name?: string; belotag?: string }));
    };

    public getCustomPets = (_req: Request, res: Response): void => {
        res.json(demoState.getCustomPets());
    };

    public createCustomPet = (req: Request, res: Response): void => {
        try {
            const validToolIds = getAvailableTools().map((tool) => tool.id);
            res.status(201).json(demoState.createCustomPet(req.body as Record<string, unknown>, validToolIds));
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "No se pudo crear el pet." });
        }
    };

    public updateCustomPet = (req: Request, res: Response): void => {
        try {
            const validToolIds = getAvailableTools().map((tool) => tool.id);
            const custom = demoState.updateCustomPet(
                req.params.id as string,
                req.body as Record<string, unknown>,
                validToolIds,
            );
            if (!custom) {
                res.status(404).json({ message: "No encontramos ese pet." });
                return;
            }
            res.json(custom);
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "No se pudo actualizar el pet." });
        }
    };

    public deleteCustomPet = (req: Request, res: Response): void => {
        res.json(demoState.deleteCustomPet(req.params.id as string));
    };

    public toggleCustomPet = (req: Request, res: Response): void => {
        const custom = demoState.toggleCustomPet(req.params.id as string);
        if (!custom) {
            res.status(404).json({ message: "No encontramos ese pet." });
            return;
        }
        res.json(custom);
    };

    public deposit = (req: Request, res: Response): void => {
        try {
            res.json(demoState.deposit((req.body as { amount?: unknown } | undefined)?.amount));
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Monto no válido." });
        }
    };

    public send = (req: Request, res: Response): void => {
        try {
            const body = req.body as { to?: unknown; amount?: unknown } | undefined;
            res.json(demoState.send(body?.to, body?.amount));
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "No se pudo enviar." });
        }
    };

    public convert = (req: Request, res: Response): void => {
        try {
            res.json(demoState.convert((req.body as { amount?: unknown } | undefined)?.amount));
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "No se pudo convertir." });
        }
    };

    public simulateIncome = (_req: Request, res: Response): void => {
        res.json(demoState.simulateIncome());
    };
}
