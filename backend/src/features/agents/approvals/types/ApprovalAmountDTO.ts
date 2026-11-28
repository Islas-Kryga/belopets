/** Monto de una solicitud de aprobación, ya formateado para mostrar. */
export interface ApprovalAmountDTO {
    readonly value: number;
    readonly currency: string;
    readonly text: string;
}
