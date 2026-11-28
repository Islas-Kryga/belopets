#!/usr/bin/env node
/**
 * Generador de herramientas.
 *
 *   npm run create:tool -- sendTransfer
 *   npm run create:tool -- "Notificar alerta" --category mercado
 *
 * Crea:
 *   src/core/tools/<camelCase>/schema.ts   (schema Zod de entrada)
 *   src/core/tools/<camelCase>/index.ts    (clase decorada con @Tool)
 *
 * y agrega el import correspondiente en `src/core/tools/index.ts` (bloque
 * marcado `TOOLS:INICIO` / `TOOLS:FIN`), sin tocar el resto del archivo.
 *
 * Es Node puro (sin dependencias) para que funcione antes de instalar nada.
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CATEGORIES = ["portafolio", "mercado", "movimientos", "riesgo"];
const BARREL_START = "// === TOOLS:INICIO (generado por scripts/create-tool.mjs, no editar) ===";
const BARREL_END = "// === TOOLS:FIN ===";
const RESERVED = new Set([
  "task", "general-purpose", "ls", "read_file", "write_file", "edit_file",
  "delete", "glob", "grep", "execute", "start_async_task", "check_async_task",
  "update_async_task", "cancel_async_task",
  // infraestructura del propio catálogo
  "registry", "types", "errors", "index", "fixtures", "decorators",
]);

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");
const toolsDir = path.join(projectRoot, "src", "core", "tools");
const barrelPath = path.join(toolsDir, "index.ts");

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const positional = [];
  const flags = {};

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--") {
      continue;
    }

    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const value = argv[index + 1];

      if (value === undefined || value.startsWith("--")) {
        fail(`La opción --${key} necesita un valor`);
      }

      flags[key] = value;
      index += 1;
      continue;
    }

    positional.push(arg);
  }

  return { positional, flags };
}

/** "Notificar alerta" | "notificar-alerta" | "notificarAlerta" -> piezas. */
function deriveNames(rawName) {
  const words = rawName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());

  if (words.length === 0) {
    fail(`El nombre "${rawName}" no produce un identificador válido`);
  }

  const pascal = words.map((word) => word[0].toUpperCase() + word.slice(1)).join("");
  const camel = words[0] + pascal.slice(words[0].length);
  const snake = words.join("_");

  return { pascal, camel, snake };
}

/** Escapa un texto para insertarlo dentro de un literal de string TS. */
function quote(value) {
  return JSON.stringify(value);
}

async function fileExists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

function schemaTemplate({ pascal, camel, snake }) {
  return `import { z } from "zod";

/**
 * Argumentos de la herramienta \`${snake}\`.
 *
 * Define aquí los campos que el LLM puede enviar. Usa \`.describe()\` (no
 * comentarios) para explicarle al modelo qué poner en cada campo: esa
 * descripción es la que viaja al prompt.
 */
export const ${camel}Schema = z.object({
    // Ejemplo:
    // ticker: z.string().trim().min(1).describe("Símbolo del instrumento, ej. AAPL"),
    // limit: z.number().int().min(1).max(20).default(5).describe("Cantidad de resultados"),
});

export type ${pascal}Input = z.infer<typeof ${camel}Schema>;
`;
}

function indexTemplate({ pascal, camel, snake, displayName, description, category }) {
  return `import { Tool } from "../decorators/Tool.js";
import { ${camel}Schema } from "./schema.js";
import type { ${pascal}Input } from "./schema.js";

@Tool({
    id: ${quote(snake)},
    displayName: ${quote(displayName)},
    description: ${quote(description)},
    category: ${quote(category)},
    schema: ${camel}Schema,
})
export class ${pascal}Tool {
    public async execute(input: ${pascal}Input): Promise<string> {
        // TODO: implementa la lógica. Devuelve SIEMPRE un string
        // (\`JSON.stringify\` de un objeto) para que el LLM reciba algo predecible.
        return JSON.stringify({ ok: true, input });
    }
}
`;
}

async function registerInBarrel(folderName) {
  const barrel = await readFile(barrelPath, "utf8");
  const startIndex = barrel.indexOf(BARREL_START);
  const endIndex = barrel.indexOf(BARREL_END);

  if (startIndex === -1 || endIndex === -1) {
    fail(
      `No encontré los marcadores del barril en core/tools/index.ts.\n` +
        `Agrega el import a mano: import "./${folderName}/index.js";`,
    );
  }

  const before = barrel.slice(0, startIndex + BARREL_START.length);
  const after = barrel.slice(endIndex);
  const currentBlock = barrel.slice(startIndex + BARREL_START.length, endIndex);

  const imports = currentBlock
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("import "))
    .map((line) => line.replace(/\s+/g, " "));

  imports.push(`import "./${folderName}/index.js";`);

  const unique = [...new Set(imports)].sort((a, b) => a.localeCompare(b));
  const newBlock = `\n${unique.join("\n")}\n`;

  await writeFile(barrelPath, `${before}${newBlock}${after}`, "utf8");
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const rawName = positional[0];

  if (!rawName) {
    console.error(`
Uso: npm run create:tool -- <nombre> [opciones]

Opciones:
  --category <categoría>   ${CATEGORIES.join(" | ")}  (por defecto: portafolio)
  --description "<texto>"  Descripción que verá el LLM (obligatoria en la práctica)
  --display "<texto>"      Nombre visible en el frontend

Ejemplo:
  npm run create:tool -- sendTransfer --category movimientos \\
    --description "Envía dinero a un contacto confirmado" --display "Enviar transferencia"
`);
    process.exit(1);
  }

  const names = deriveNames(rawName);
  const { pascal, camel, snake } = names;

  if (RESERVED.has(camel) || RESERVED.has(snake)) {
    fail(`"${rawName}" se resuelve a un nombre reservado (${camel} / ${snake})`);
  }

  const category = flags.category ?? "portafolio";

  if (!CATEGORIES.includes(category)) {
    fail(`Categoría inválida "${category}". Usa: ${CATEGORIES.join(", ")}`);
  }

  const targetDir = path.join(toolsDir, camel);

  if (await fileExists(targetDir)) {
    fail(`Ya existe la herramienta: src/core/tools/${camel}/`);
  }

  const displayName = flags.display ?? camel;
  const description = flags.description ?? `Herramienta ${displayName}`;

  await mkdir(targetDir, { recursive: true });

  await writeFile(path.join(targetDir, "schema.ts"), schemaTemplate(names), "utf8");
  await writeFile(
    path.join(targetDir, "index.ts"),
    indexTemplate({ ...names, displayName, description, category }),
    "utf8",
  );
  await registerInBarrel(camel);

  console.log(`
✔ Herramienta creada

  src/core/tools/${camel}/schema.ts   <- define el schema Zod
  src/core/tools/${camel}/index.ts    <- clase decorada con @Tool

  id: ${snake}   |   categoría: ${category}

Siguientes pasos:
  1. Edita schema.ts con los campos de entrada.
  2. Implementa execute() en index.ts (devuelve un string).
  3. npm run build
`);
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
