import assert from "node:assert/strict";
import { describe, it } from "node:test";

// Antes de importar: METACONFIG lee el entorno al cargar. Sin Gemini y sin
// Buildsol, los tests no dependen de la red (palabras clave + datos en memoria).
process.env.PERSISTENCE = "memory";
process.env.GEMINI_API_KEY = "";
process.env.SOL_API_KEY = "";

const { keywordIntent, classifyIntent } = await import("./engine/intent.js");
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
        assert.equal(keywordIntent("hola"), "otro");
    });

    it("'apruébalo' lo detecta la regla fija, antes de cualquier LLM", async () => {
        for (const frase of ["sí, apruébalo", "dale, hazlo", "Aprobar todo", "muévelo ya"]) {
            assert.deepEqual(await classifyIntent(frase), { intent: "aprobar", source: "guard" });
        }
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
        assert.match(r.replyText, /Taxie propone separar \$75 para impuestos, Piggie mover \$100 a rendimiento, Spike congelar el cobro duplicado y Spike convertir 27\.39 USDC a pesos para tus pagos fijos\./);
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
