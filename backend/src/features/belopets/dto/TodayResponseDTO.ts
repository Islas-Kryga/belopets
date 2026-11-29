/** `GET /today`: "Hoy puedes gastar $X". */
export interface TodayResponseDTO {
    readonly canSpendToday: number;
    readonly daysToNextIncome: number;
    readonly free: number;
    readonly pendingBills: readonly { id: string; name: string; amount: number; dueInDays: number }[];
}
