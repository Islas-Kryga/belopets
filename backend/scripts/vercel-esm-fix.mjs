// Solo para Vercel: @langchain/langgraph-sdk trae paquetes ESM empaquetados
// (dist/node_modules/.pnpm/*) sin package.json. Node local los detecta como ESM,
// pero el cargador de Vercel no, y la función se cae al arrancar. Les damos
// su package.json con "type": "module". No toca nada más.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = "node_modules/@langchain/langgraph-sdk/dist/node_modules/.pnpm";
if (existsSync(root)) {
    for (const entry of readdirSync(root)) {
        const modules = join(root, entry, "node_modules");
        if (!existsSync(modules)) continue;
        for (const name of readdirSync(modules)) {
            const dir = join(modules, name);
            const pkg = join(dir, "package.json");
            if (name.startsWith(".") || existsSync(pkg)) continue;
            writeFileSync(pkg, JSON.stringify({ name, type: "module" }));
            console.log(`[vercel-esm-fix] ${dir}`);
        }
    }
}
