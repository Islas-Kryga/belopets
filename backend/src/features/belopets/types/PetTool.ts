/** Herramienta que un Belopet propio puede usar. Las que mueven dinero pasan por el Auditor y tu sí. */
export interface PetTool {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly movesMoney: boolean;
}
