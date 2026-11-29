import type { TOOL_IDS } from "../engine/catalog.js";

/** Herramienta del catálogo. Cada pet solo usa las que tiene permitidas. */
export type ToolId = (typeof TOOL_IDS)[number];
