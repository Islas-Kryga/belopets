import type { Proposal, RuleId } from "../types/index.js";

/** Reglas que cuentan para la racha: separar impuestos o ahorrar. */
export const STREAK_RULES: readonly RuleId[] = ["TAX_SPLIT", "IDLE_SWEEP", "EMERGENCY_FIRST"];

const bogota = (d: Date) =>
    d.toLocaleDateString("en-CA", { timeZone: "America/Bogota" }).split("-").map(Number) as [number, number, number];

/** Número de quincena (1–15 y 16–fin de mes, hora de Bogotá). Dos quincenas seguidas difieren en 1. */
export const quincenaOf = (d: Date): number => {
    const [y, m, day] = bogota(d);
    return (y * 12 + (m - 1)) * 2 + (day <= 15 ? 0 : 1);
};

/** Último instante de una quincena: 23:59:59 en Bogotá (UTC-5). */
export const quincenaEnd = (q: number): Date => {
    const month = Math.floor(q / 2);
    const y = Math.floor(month / 12);
    const m = month % 12;
    const day = q % 2 === 0 ? 15 : new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, day, 23 + 5, 59, 59));
};

/** Quincenas con al menos una propuesta aprobada de esas reglas, más las `demoPast` anteriores de la demo. */
export function doneQuincenas(
    proposals: readonly Proposal[],
    now: Date,
    demoPast: number,
    rules: readonly RuleId[] = STREAK_RULES,
): Set<number> {
    const cur = quincenaOf(now);
    const done = new Set(Array.from({ length: demoPast }, (_, i) => cur - 1 - i));
    for (const p of proposals) {
        if (p.status === "approved" && p.approvedAt && rules.includes(p.rule)) done.add(quincenaOf(new Date(p.approvedAt)));
    }
    return done;
}

export interface StreakInfo {
    readonly current: number;
    readonly best: number;
    /** Hasta cuándo hay que aprobar un ahorro o impuestos para no perder la racha. */
    readonly nextDeadline: string;
    readonly daysLeft: number;
    readonly doneThisQuincena: boolean;
}

/** Racha estilo Duolingo: quincenas seguidas cumplidas. La actual cuenta si ya se cumplió. */
export function computeStreak(done: ReadonlySet<number>, now: Date): StreakInfo {
    const cur = quincenaOf(now);
    const doneThisQuincena = done.has(cur);
    let current = 0;
    for (let q = doneThisQuincena ? cur : cur - 1; done.has(q); q--) current++;
    let best = 0;
    for (const q of done) {
        if (done.has(q - 1)) continue;
        let run = 0;
        while (done.has(q + run)) run++;
        best = Math.max(best, run);
    }
    const deadline = quincenaEnd(doneThisQuincena ? cur + 1 : cur);
    const daysLeft = Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / 86_400_000));
    return { current, best, nextDeadline: deadline.toISOString(), daysLeft, doneThisQuincena };
}
