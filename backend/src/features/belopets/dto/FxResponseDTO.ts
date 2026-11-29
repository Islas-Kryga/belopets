/** `GET /fx`: tasa de hoy contra el promedio de 7 días. Todo simulado. */
export interface FxResponseDTO {
    readonly pair: string;
    readonly current: number;
    readonly average7d: number;
    /** Cuánto mejor (+) o peor (-) que el promedio, en %. */
    readonly diffPercent: number;
    /** Más de 1% mejor que el promedio: hay aviso. */
    readonly better: boolean;
    readonly history: readonly { readonly date: string; readonly rate: number }[];
    readonly source: "simulado";
}
