/** Un valor de "antes" o "después" en la tarjeta de aprobación. */
export interface Snapshot {
    readonly label: string;
    readonly value: number;
    readonly unit: "usd" | "cobros" | "mxn";
}
