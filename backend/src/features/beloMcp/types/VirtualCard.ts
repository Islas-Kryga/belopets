import type { McpSource } from "./McpSource.js";

/** Tarjeta virtual prepaga simulada (`prepareVirtualCard`). */
export interface VirtualCard {
    readonly source: McpSource;
    readonly id: string;
    readonly label: string;
    readonly last4: string;
    readonly monthlyLimit: number;
    readonly frozen: boolean;
}
