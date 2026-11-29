/** Reglas fijas del motor. Prioridad: pagos fijos → impuestos → emergencias → ahorro → suscripciones. */
export type RuleId = "BILL_PAY" | "TAX_SPLIT" | "EMERGENCY_FIRST" | "IDLE_SWEEP" | "DUPLICATE_SUB" | "UNUSED_SUB" | "FX_BUDGET";
