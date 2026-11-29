import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Supabase falso: el middleware cree que hay cuentas y fetch responde lo justo.
process.env.PERSISTENCE = "memory";
process.env.SUPABASE_URL = "https://falso.supabase.co";
process.env.SUPABASE_ANON_KEY = "sb_publishable_falsa";

const ID = "0b6c1a52-7a43-4c4e-9a51-3f1f2c9d0e22";
let saved: unknown = null;
let saves = 0;
globalThis.fetch = (async (url: string, init?: RequestInit) => {
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: ID, email: "ana@ejemplo.com" });
    if (init?.method === "POST") {
        saves++;
        saved = (JSON.parse(String(init.body)) as { data: unknown }).data;
        return new Response(null, { status: 201 });
    }
    return Response.json(saved ? [{ data: saved }] : []);
}) as typeof fetch;

const { cloudSession } = await import("./cloudSession.js");
const { getBelopetsState } = await import("../belopets/state/belopetsStore.js");

/** Corre el middleware y luego `handler`, como haría Express; devuelve el status y el cuerpo. */
function run(method: string, path: string, handler: () => void, token: string | null = "tok") {
    return new Promise<{ status: number; body: unknown }>((resolve) => {
        let status = 200;
        const req = { method, path, headers: {} as Record<string, string>, header: (h: string) => (h === "authorization" && token ? `Bearer ${token}` : undefined) };
        const closers: (() => void)[] = [];
        const res = {
            on: (event: string, fn: () => void) => event === "close" && closers.push(fn),
            status(code: number) {
                status = code;
                return res;
            },
            json(body: unknown) {
                resolve({ status, body });
                closers.forEach((fn) => fn()); // Express cierra la respuesta: libera el turno del usuario
                return res;
            },
        };
        cloudSession(req as never, res as never, () => {
            handler();
            res.json({ ok: true });
        });
    });
}

describe("Cuentas en Supabase: qué se guarda", () => {
    it("primera vez: la cuenta nueva se guarda", async () => {
        await run("GET", "/pets", () => {});
        assert.equal(saves, 1);
    });

    it("una lectura que no cambia nada no vuelve a guardar", async () => {
        await run("GET", "/pets", () => {});
        assert.equal(saves, 1);
    });

    it("una lectura que crea algo (Spike al listar) se guarda: la próxima no lo duplica", async () => {
        await run("GET", "/proposals", () => {
            getBelopetsState(ID).localBalance += 1; // cualquier cambio de estado durante un GET
        });
        assert.equal(saves, 2);
        await run("GET", "/proposals", () => {});
        assert.equal(saves, 2, "lo guardado ya trae el cambio");
    });

    it("sin sesión, todo responde 401 salvo /health", async () => {
        assert.equal((await run("GET", "/proposals", () => {}, null)).status, 401);
        assert.equal((await run("GET", "/health", () => {}, null)).status, 200);
    });
});
