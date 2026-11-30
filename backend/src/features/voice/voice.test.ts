import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Antes de importar: METACONFIG lee el entorno al cargar. Sin Gemini y sin
// Buildsol, los tests no dependen de la red (palabras clave + datos en memoria).
process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";
process.env.SOL_API_KEY = "";

const { keywordIntent } = await import("./engine/intent.js");
const { validReply } = await import("./engine/pupi.js");
const { toSpokenText } = await import("./services/speakText.service.js");
const { voiceTurnService, LEFT_ON_SCREEN } = await import("./services/voiceTurn.service.js");
const { createVoiceSessionService } = await import("./services/createVoiceSession.service.js");
const { listProposalsService } = await import("../belopets/services/listProposals.service.js");
const { approveProposalService } = await import("../belopets/services/approveProposal.service.js");
const { setPauseAllService } = await import("../belopets/services/setPauseAll.service.js");
const { balancesOf, loadBoxAccounts } = await import("../belopets/services/loadBoxAccounts.service.js");
const { formatUSD } = await import("../belopets/engine/money.js");

const user = "valeria";
const boxes = async () => balancesOf(await loadBoxAccounts(user));

describe("intención (sin LLM)", () => {
    it("el guion de la demo se enruta bien por palabras clave", () => {
        assert.equal(keywordIntent("¿Cuánto tengo libre?"), "saldo");
        assert.equal(keywordIntent("Me acaba de llegar un pago, ¿qué me recomiendas?"), "pago_recibido");
        assert.equal(keywordIntent("¿cuánto llevo para impuestos?"), "impuestos");
        assert.equal(keywordIntent("hola"), "saludo");
        assert.equal(keywordIntent("cuéntame un chiste"), "otro");
    });

    it("'apruébalo' lo detecta la regla fija, antes de cualquier LLM", async () => {
        for (const frase of ["sí, apruébalo", "dale, hazlo", "Aprobar todo", "muévelo ya"]) {
            assert.equal(keywordIntent(frase), "aprobar");
            const r = await voiceTurnService("otra-persona", { text: frase });
            assert.deepEqual([r.intent, r.intentSource], ["aprobar", "guard"]);
        }
    });

    it("'¿qué puedes hacer por mí?' contesta con los números reales, no con un saludo genérico", async () => {
        const r = await voiceTurnService(user, { text: "¿qué puedes hacer por mí?" });
        assert.equal(r.intent, "otro");
        assert.match(r.replyText, /libres/);
        assert.match(r.replyText, /\$\d/);
        assert.doesNotMatch(r.replyText, /¿Qué necesitas\?/);
    });

    it("las preguntas nuevas de finanzas tienen su tema", () => {
        assert.equal(keywordIntent("¿Qué me van a cobrar esta semana?"), "proximos_cobros");
        assert.equal(keywordIntent("¿A cuánto está el dólar hoy?"), "pesos");
        assert.equal(keywordIntent("¿En qué se me va la plata?"), "gastos");
        assert.equal(keywordIntent("¿Cómo voy con mi racha?"), "progreso");
        assert.equal(keywordIntent("¿Qué tengo por aprobar?"), "pendientes");
        assert.equal(keywordIntent("Hola Pulpi"), "saludo");
    });
});

describe("voz hablada", () => {
    it("los montos se leen en palabras", () => {
        assert.equal(toSpokenText("Tienes $272.22 libres y $75 para impuestos."), "Tienes 272 dólares con 22 centavos libres y 75 dólares para impuestos.");
        assert.equal(toSpokenText("Te quedan $1,000.00"), "Te quedan 1000 dólares");
    });

    it("sin Buildsol la sesión falla con 503 VOICE_UNAVAILABLE (el frontend pasa a texto)", async () => {
        await assert.rejects(createVoiceSessionService(), (e: { statusCode?: number; code?: string }) => e.statusCode === 503 && e.code === "VOICE_UNAVAILABLE");
    });
});

describe("turnos de Belo Bot (PERSISTENCE=memory, valeria)", () => {
    it("silencio: pide que repita", async () => {
        assert.equal((await voiceTurnService(user, { text: "  " })).intent, "silencio");
    });

    it("'¿Cuánto tengo libre?' responde con el saldo real", async () => {
        const { disponible } = await boxes();
        const r = await voiceTurnService(user, { text: "¿Cuánto tengo libre?" });
        assert.ok(r.replyText.startsWith(`Tienes ${formatUSD(disponible)} libres`));
    });

    it("'me llegó un pago': Taxie y Piggie proponen, monto y saldo después, propuesta en pantalla", async () => {
        const r = await voiceTurnService(user, { text: "Me acaba de llegar un pago, ¿qué me recomiendas?" });
        assert.deepEqual(r.proposals.map((p) => p.petType), ["taxie", "piggie", "spike", "spike"]);
        assert.match(r.replyText, /Taxie propone separar \$75 para impuestos, Piggie mover \$100 a rendimiento, Spike congelar el cobro duplicado y Spike convertir 27\.39 USDT a pesos para tus pagos fijos\./);
        assert.match(r.replyText, /Si apruebas todo, te quedan \$\d/);
        assert.ok(r.replyText.endsWith(LEFT_ON_SCREEN));
    });

    it("'sí, apruébalo' NO mueve dinero: repite que toque el botón", async () => {
        const before = await boxes();
        const r = await voiceTurnService(user, { text: "sí, apruébalo" });
        assert.equal(r.replyText, `No puedo aprobar por voz. ${LEFT_ON_SCREEN}`);
        assert.deepEqual(await boxes(), before);
        assert.ok((await listProposalsService(user)).every((p) => p.status === "pending"));
    });

    it("al tocar Aprobar, Belo Bot confirma con el saldo después", async () => {
        const taxie = (await listProposalsService(user)).find((p) => p.petType === "taxie")!;
        await approveProposalService(user, taxie.id);
        const r = await voiceTurnService(user, { text: "", approvedProposalId: taxie.id });
        const { disponible } = await boxes();
        assert.equal(r.replyText, `Listo. Taxie separó $75 para impuestos. Te quedan ${formatUSD(disponible)} libres.`);
    });

    it("en pausa no propone ni aprueba", async () => {
        await setPauseAllService(user, true);
        assert.match((await voiceTurnService(user, { text: "apruébalo" })).replyText, /en pausa/);
        assert.match((await voiceTurnService(user, { text: "me llegó un pago" })).replyText, /en pausa/);
        await setPauseAllService(user, false);
    });
});

describe("Pulpi: personalidad sin inventar cifras", () => {
    it("el texto del LLM solo vale con números que ya estaban en los datos", () => {
        const allowed = new Set([272.22, 75, 15]);
        assert.equal(validReply("¡Hola! Tienes $272.22 libres y $75 para impuestos.", allowed), "¡Hola! Tienes $272.22 libres y $75 para impuestos.");
        assert.equal(validReply("Tienes $300 libres.", allowed), null, "cifra inventada");
        assert.equal(validReply("Listo, ya moví $75 a impuestos.", allowed), null, "dice que movió plata");
        assert.equal(validReply("- Saldo: $75", allowed), null, "listas no se leen bien en voz");
        assert.equal(validReply(42, allowed), null);
    });

    it("sin LLM, preguntar lo mismo dos veces no suena igual", async () => {
        const a = await voiceTurnService(user, { text: "¿Cuánto tengo libre?", sessionId: "llamada-1" });
        const b = await voiceTurnService(user, { text: "¿Y cuánto tengo libre ahora?", sessionId: "llamada-1" });
        assert.equal(a.intent, "saldo");
        assert.notEqual(a.replyText, b.replyText);
        assert.equal(a.replySource, "plantilla");
    });

    it("responde preguntas de finanzas más allá de los pets, con datos reales", async () => {
        const cobros = await voiceTurnService(user, { text: "¿Qué me van a cobrar pronto?", sessionId: "llamada-2" });
        assert.match(cobros.replyText, /Luz y agua/);
        const pesos = await voiceTurnService(user, { text: "¿A cuánto está el dólar?", sessionId: "llamada-2" });
        assert.match(pesos.replyText, /MXN.*Tasas simuladas/);
        const racha = await voiceTurnService(user, { text: "¿Cómo voy con mi racha?", sessionId: "llamada-2" });
        assert.match(racha.replyText, /quincenas.*XP/);
        const hola = await voiceTurnService(user, { text: "Hola", sessionId: "llamada-2" });
        assert.match(hola.replyText, /Pulpi/);
    });

    it("si el servidor olvidó la llamada, sigue el hilo que manda el teléfono (sin pisar el suyo)", async () => {
        const { conversationFor } = await import("./engine/conversation.js");
        const hilo = [{ persona: "¿Cuánto tengo libre?", pupi: "Tienes $272.22 libres." }];
        await voiceTurnService(user, { text: "¿Y para impuestos?", sessionId: "llamada-nueva", history: hilo });
        assert.deepEqual(conversationFor(user, "llamada-nueva").turns.map((t) => t.persona), ["¿Cuánto tengo libre?", "¿Y para impuestos?"]);
        await voiceTurnService(user, { text: "Hola", sessionId: "llamada-nueva", history: [{ persona: "otra cosa", pupi: "x" }] });
        assert.equal(conversationFor(user, "llamada-nueva").turns.length, 3, "con memoria propia, no la reemplaza");
    });
});
