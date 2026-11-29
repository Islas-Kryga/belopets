import { getEnvOptional } from "../../core/metaconfig/utils.js";
import { formatUSD } from "../belopets/engine/money.js";

/**
 * Avisos por WhatsApp (WhatsApp Cloud API de Meta). Solo AVISA: nunca aprueba
 * ni mueve dinero; para decidir, el mensaje lleva a la app.
 *
 * Sin `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_ID` no se manda nada y todo sigue igual.
 * Ojo: fuera de la ventana de 24 h desde el último mensaje de la persona, Meta
 * solo acepta plantillas aprobadas; dentro de ella, este texto libre llega.
 */
const TOKEN = getEnvOptional("WHATSAPP_TOKEN", "");
const PHONE_ID = getEnvOptional("WHATSAPP_PHONE_ID", "");
const VERSION = getEnvOptional("WHATSAPP_API_VERSION", "v23.0");
const APP_URL = getEnvOptional("APP_URL", "").replace(/\/$/, "");

export const whatsappEnabled = TOKEN !== "" && PHONE_ID !== "";

/** Número en formato internacional: + y de 8 a 15 dígitos. */
export const WHATSAPP_PHONE = /^\+\d{8,15}$/;

export function incomeMessage(income: number, pending: number, autoApplied: number): string {
    const lines = [`Belopets: llegó tu pago de ${formatUSD(income)} (dinero virtual).`];
    if (autoApplied > 0) lines.push(`${autoApplied} ${autoApplied === 1 ? "depósito automático se aplicó" : "depósitos automáticos se aplicaron"}. Puedes deshacerlos en 30 s.`);
    lines.push(
        pending > 0
            ? `Tus pets tienen ${pending} ${pending === 1 ? "propuesta" : "propuestas"} esperando tu sí. Nada se mueve sin ti.`
            : "No hay nada esperando tu sí.",
    );
    if (APP_URL) lines.push(`Revisa en la app: ${APP_URL}/chat`);
    return lines.join("\n");
}

/** Manda un texto. Devuelve si Meta lo aceptó; nunca lanza (un aviso no frena tu pago). */
export async function sendWhatsApp(to: string, body: string): Promise<boolean> {
    if (!whatsappEnabled || !WHATSAPP_PHONE.test(to)) return false;
    try {
        const res = await fetch(`https://graph.facebook.com/${VERSION}/${PHONE_ID}/messages`, {
            method: "POST",
            headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
            body: JSON.stringify({ messaging_product: "whatsapp", to: to.slice(1), type: "text", text: { body } }),
        });
        if (!res.ok) console.warn(`[whatsapp] Meta respondió ${res.status}: ${await res.text()}`);
        return res.ok;
    } catch (error) {
        console.warn("[whatsapp] no se pudo enviar:", error);
        return false;
    }
}
