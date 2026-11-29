import type { MissionDTO, MissionsResponseDTO } from "../dto/index.js";
import { dayOf } from "../engine/auditor.js";
import { goalsOf } from "../engine/catalog.js";
import { getBelopetsState } from "../state/belopetsStore.js";
import { getStreakService } from "./getStreak.service.js";
import { balancesOf, loadBoxAccounts } from "./loadBoxAccounts.service.js";

export type Habit = "decidir" | "avisos" | "coach" | "memoria";

export const XP_DAILY = 10;
export const XP_PER_LEVEL = 200;

/** Registra que la persona hizo un hábito (lo llama el controlador, no la voz ni otros servicios). */
export function recordHabit(userId: string, habit: Habit, now = new Date()): void {
    const state = getBelopetsState(userId);
    state.habits = { ...state.habits, [habit]: now.toISOString() };
}

/** Un reto por día, rotando. Todos son hábitos: ninguno pide mover plata. */
const DAILY: readonly (Omit<MissionDTO, "id" | "xp" | "done"> & { readonly habit: Habit })[] = [
    { habit: "decidir", title: "Decide una propuesta", description: "Aprueba o rechaza algo que te propusieron tus pets. Las dos cuentan.", cta: { label: "Ver propuestas", href: "/chat#por-aprobar" } },
    { habit: "avisos", title: "Revisa un aviso", description: "Toca la campana de arriba y abre uno de tus avisos.", cta: { label: "Ir a la cartera", href: "/" } },
    { habit: "coach", title: "Lee tu coach de la semana", description: "En Mi mes, abre la pestaña Coach de la semana.", cta: { label: "Abrir reporte", href: "/reporte" } },
    { habit: "memoria", title: "Revisa lo que Pulpi sabe de ti", description: "Mira qué aprendió de ti y borra lo que no quieras.", cta: { label: "Ver memoria", href: "/memoria" } },
];

/** Índice del día en Bogotá (días desde 1970): misma rotación para todos ese día. */
const dayIndex = (now: Date): number => Math.floor(Date.parse(dayOf(now)) / 86_400_000);

/** `GET /missions`: XP total = racha + misiones cumplidas + retos diarios. Nunca por montos. */
export const getMissionsService = async (userId: string, now = new Date()): Promise<MissionsResponseDTO> => {
    const state = getBelopetsState(userId);
    const today = dayOf(now);
    const pick = DAILY[dayIndex(now) % DAILY.length]!;
    const last = state.habits[pick.habit];
    const dailyDone = last !== undefined && dayOf(new Date(last)) === today;
    if (dailyDone && !state.dailyDone.includes(today)) state.dailyDone = [...state.dailyDone, today];

    const { emergencias } = balancesOf(await loadBoxAccounts(userId));
    const mission = (id: string, title: string, description: string, xp: number, done: boolean, label: string, href: string): MissionDTO => ({
        id,
        title,
        description,
        xp,
        done,
        cta: { label, href },
    });
    const missions: MissionDTO[] = [
        mission("primera-decision", "Decide tu primera propuesta", "Aprobar o rechazar: lo importante es que decidas tú.", 20, state.proposals.some((p) => p.status !== "pending"), "Ver propuestas", "/chat#por-aprobar"),
        mission("tope-taxie", "Ponle un tope a Taxie", "Escribe una regla con tus palabras, como \"nunca más de $200 al mes\".", 30, (state.rules.taxie.maxPerMonth ?? 0) > 0, "Crear regla", "/configuracion#regla"),
        mission("pausa", "Prueba Pausar todos", "Está arriba a la derecha. Tus pets dejan de proponer hasta que lo quites.", 20, state.pausedAt !== null, "Ir a la cartera", "/"),
        mission("memoria", "Revisa lo que Pulpi sabe de ti", "Tú decides qué recuerda.", 15, state.habits.memoria !== undefined, "Ver memoria", "/memoria"),
        mission("fondo", "Completa tu fondo de emergencias", "Piggie lo llena antes de mover plata a rendimiento.", 40, emergencias >= goalsOf(state.rules).emergencias, "Ver cajitas", "/cajitas"),
        mission("primer-belopet", "Crea tu primer Belopet", "Elige su ícono, su nombre y qué herramientas puede usar. Igual que los demás, nunca mueve dinero sin tu sí.", 30, state.customPets.length > 0, "Crear mi Belopet", "/pets"),
        mission("belopet-dinero", "Dale a tu Belopet una herramienta que mueva dinero", "Con tope por movimiento y tu aprobación siempre. El Auditor lo revisa antes que tú.", 40, state.customPets.some((p) => p.maxPerMove > 0), "Crear mi Belopet", "/pets"),
    ];

    const streak = (await getStreakService(userId, now)).xp;
    const fromMissions = missions.filter((m) => m.done).reduce((s, m) => s + m.xp, 0);
    const daily = state.dailyDone.length * XP_DAILY;
    const total = streak + fromMissions + daily;
    const level = Math.floor(total / XP_PER_LEVEL) + 1;
    return {
        xp: { total, streak, missions: fromMissions, daily, level, levelFloor: (level - 1) * XP_PER_LEVEL, nextLevelAt: level * XP_PER_LEVEL },
        daily: { id: `reto-${today}`, title: pick.title, description: pick.description, xp: XP_DAILY, done: dailyDone, cta: pick.cta },
        missions,
    };
};
