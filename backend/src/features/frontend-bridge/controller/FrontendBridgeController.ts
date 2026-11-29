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
        const proposal = demoState.approveProposal(req.params.id as string);
        if (!proposal) {
            res.status(404).json({ message: "No encontramos esa propuesta." });
            return;
        }
        res.json(proposal);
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
}
