import { randomUUID } from "node:crypto";
import type { RequestHandler, Response } from "express";
import { ApiResponse } from "../../core/http/ApiResponse.js";
import { getEnvOptional } from "../../core/metaconfig/utils.js";
import { BELOPETS_DEMO_USER_ID, DEMO_ACCOUNTS } from "../../core/db/seeds/demoData.js";
import { accountsRepository, InMemoryAccountsRepository } from "../accounts/index.js";
import type { Account } from "../accounts/index.js";
import { getBelopetsState, setBelopetsState } from "../belopets/state/belopetsStore.js";
import type { BelopetsState } from "../belopets/types/index.js";
import { InMemoryTransactionsRepository, transactionsRepository } from "../transactions/index.js";
import type { Transaction } from "../transactions/index.js";
import { InMemoryUsersRepository, usersRepository } from "../users/index.js";

/**
 * Cuentas reales con dinero virtual (Supabase).
 *
 * Quien entra con su cuenta manda `Authorization: Bearer <jwt de Supabase>`.
 * En cada pedido: validamos el token con Supabase Auth, cargamos su fila de
 * `belopets_users` (RLS: cada quien solo ve la suya), la ponemos en memoria y,
 * si el pedido cambia algo, la guardamos ANTES de responder (en Vercel la
 * función puede congelarse apenas responde). Solo usa la clave publicable:
 * el token del usuario es el que da permiso, nunca una clave de servicio.
 *
 * Con Supabase activo, todo pedido sin sesión recibe 401 (salvo /health y /docs).
 * Sin `SUPABASE_URL` todo sigue como antes (demo en memoria con `x-user-id`).
 * ponytail: la fila entera como JSON, última escritura gana entre instancias;
 * tablas por entidad si llega a haber usuarios concurrentes de verdad.
 */
const URL_BASE = getEnvOptional("SUPABASE_URL", "").replace(/\/$/, "");
const ANON_KEY = getEnvOptional("SUPABASE_ANON_KEY", "");
export const cloudEnabled = URL_BASE !== "" && ANON_KEY !== "";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Lo único que responde sin sesión: estado del servicio y documentación. */
const PUBLIC_PATH = /^\/(health|docs)(\/|$)/;

interface Snapshot {
    readonly state: BelopetsState;
    readonly accounts: readonly Account[];
    readonly transactions: readonly Transaction[];
}

export interface AuthUser {
    readonly id: string;
    readonly email?: string;
    readonly user_metadata?: { readonly name?: string };
}

const headers = (token: string): Record<string, string> => ({
    apikey: ANON_KEY,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
});

// ponytail: un token ya validado vale 60 s en esta instancia (un viaje menos a Supabase por pedido);
// cerrar sesión tarda hasta 60 s en cortar aquí. Sin caché si eso llega a importar.
const verified = new Map<string, { user: AuthUser; until: number }>();

async function authUser(token: string): Promise<AuthUser | null> {
    const hit = verified.get(token);
    if (hit && hit.until > Date.now()) return hit.user;
    const res = await fetch(`${URL_BASE}/auth/v1/user`, { headers: headers(token) });
    if (res.status === 401 || res.status === 403) return null;
    if (!res.ok) throw new Error(`Supabase Auth respondió ${res.status}`);
    const user = (await res.json()) as AuthUser;
    if (verified.size > 500) verified.clear();
    verified.set(token, { user, until: Date.now() + 60_000 });
    return user;
}

async function loadSnapshot(token: string, id: string): Promise<Snapshot | null> {
    const res = await fetch(`${URL_BASE}/rest/v1/belopets_users?id=eq.${id}&select=data`, { headers: headers(token) });
    if (!res.ok) throw new Error(`Supabase respondió ${res.status} al leer tu cuenta`);
    const rows = (await res.json()) as { data: Snapshot }[];
    return rows[0]?.data ?? null;
}

async function saveSnapshot(token: string, id: string): Promise<void> {
    const res = await fetch(`${URL_BASE}/rest/v1/belopets_users?on_conflict=id`, {
        method: "POST",
        headers: { ...headers(token), Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ id, data: exportSnapshot(id), updated_at: new Date().toISOString() }),
    });
    if (!res.ok) throw new Error(`Supabase respondió ${res.status} al guardar tu cuenta`);
}

const memoryRepos = () => {
    if (
        !(accountsRepository instanceof InMemoryAccountsRepository) ||
        !(transactionsRepository instanceof InMemoryTransactionsRepository) ||
        !(usersRepository instanceof InMemoryUsersRepository)
    ) {
        throw new Error("Las cuentas en Supabase necesitan PERSISTENCE=memory");
    }
    return { accounts: accountsRepository, transactions: transactionsRepository, users: usersRepository };
};

export function exportSnapshot(id: string): Snapshot {
    const repos = memoryRepos();
    return { state: getBelopetsState(id), accounts: repos.accounts.exportUser(id), transactions: repos.transactions.exportUser(id) };
}

/** Pone en memoria la cuenta guardada o, si es nueva, la arma con dinero virtual. */
export function hydrate(user: AuthUser, saved: Snapshot | null): void {
    const repos = memoryRepos();
    const name = user.user_metadata?.name?.trim() || user.email?.split("@")[0] || "Tú";
    repos.users.upsert({ id: user.id, email: user.email ?? `${user.id}@belopets.local`, displayName: name });

    if (saved) {
        setBelopetsState(user.id, saved.state);
        repos.accounts.importUser(user.id, saved.accounts);
        repos.transactions.importUser(user.id, saved.transactions);
        return;
    }

    // Cuenta nueva: las mismas cajitas de la demo, con dinero virtual.
    setBelopetsState(user.id, null);
    getBelopetsState(user.id).displayName = name;
    const now = new Date();
    repos.accounts.importUser(
        user.id,
        DEMO_ACCOUNTS.filter((a) => a.userId === BELOPETS_DEMO_USER_ID).map((a) => ({
            id: randomUUID(),
            userId: user.id,
            kind: a.kind,
            alias: a.alias,
            currency: a.currency ?? "USD",
            balance: a.balance,
            isActive: true,
            createdAt: now,
        })),
    );
    repos.transactions.importUser(user.id, []);
}

/** Pedidos del mismo usuario, de a uno por instancia: nadie pisa el estado de otro pedido. */
const queues = new Map<string, Promise<void>>();

async function waitTurn(id: string, res: Response): Promise<void> {
    const previous = queues.get(id) ?? Promise.resolve();
    let release = (): void => {};
    const mine = new Promise<void>((resolve) => (release = resolve));
    const tail = previous.then(() => mine);
    queues.set(id, tail);
    res.on("close", () => {
        release();
        if (queues.get(id) === tail) queues.delete(id);
    });
    await previous;
}

export const cloudSession: RequestHandler = (req, res, next): void => {
    if (!cloudEnabled) return next();

    const token = /^Bearer (.+)$/.exec(req.header("authorization") ?? "")?.[1];
    if (!token) {
        // Con cuentas activas, todo pide sesión: la demo en memoria se partía entre
        // instancias de Vercel (propuestas que "no existen" al aprobar).
        if (PUBLIC_PATH.test(req.path)) return next();
        ApiResponse.error(res, "Entra con tu cuenta para continuar.", 401, { errorCode: "SESSION_REQUIRED" });
        return;
    }

    void (async () => {
        const user = await authUser(token);
        if (!user || !UUID.test(user.id)) {
            ApiResponse.error(res, "Tu sesión venció. Entra de nuevo.", 401, { errorCode: "SESSION_INVALID" });
            return;
        }
        await waitTurn(user.id, res);
        const saved = await loadSnapshot(token, user.id);
        hydrate(user, saved);
        req.headers["x-user-id"] = user.id;

        // Una lectura también puede crear algo (p. ej. Spike propone convertir a pesos al listar
        // propuestas). Si no se guarda, la próxima lectura la vuelve a crear con otro id.
        const baseline = req.method === "GET" && saved ? JSON.stringify(exportSnapshot(user.id)) : null;
        const send = res.json.bind(res);
        res.json = (body: unknown) => {
            if (baseline !== null && JSON.stringify(exportSnapshot(user.id)) === baseline) return send(body);
            saveSnapshot(token, user.id).then(
                () => send(body),
                (error: unknown) => {
                    console.error("[cloud]", error);
                    res.status(503);
                    send({ success: false, message: "No pudimos guardar el cambio. Intenta de nuevo." });
                },
            );
            return res;
        };
        next();
    })().catch(next);
};
