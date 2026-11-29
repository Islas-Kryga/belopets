/** Una vuelta de la llamada: lo que dijo la persona y lo que respondió Pulpi. */
export interface Exchange {
    readonly persona: string;
    readonly pupi: string;
}

interface Conversation {
    turns: Exchange[];
    /** Cuántas veces salió cada plantilla: la siguiente usa otra forma de decirlo. */
    readonly spins: Map<string, number>;
}

const MAX_TURNS = 6;
// ponytail: memoria en proceso y con tope; se pierde al reiniciar el servidor, como la llamada.
const MAX_CONVERSATIONS = 300;
const conversations = new Map<string, Conversation>();

/** La conversación de esta llamada (o del chat, si no hay `sessionId`). */
export function conversationFor(userId: string, sessionId?: string): Conversation {
    const key = `${userId}:${sessionId ?? "chat"}`;
    const found = conversations.get(key) ?? { turns: [], spins: new Map() };
    conversations.delete(key);
    conversations.set(key, found);
    if (conversations.size > MAX_CONVERSATIONS) conversations.delete(conversations.keys().next().value!);
    return found;
}

export function remember(c: Conversation, persona: string, pupi: string): void {
    c.turns = [...c.turns, { persona, pupi }].slice(-MAX_TURNS);
}

/** Rota entre formas de decir lo mismo: la primera vez, la primera. */
export function vary(c: Conversation, key: string, variants: readonly string[]): string {
    const n = c.spins.get(key) ?? 0;
    c.spins.set(key, n + 1);
    return variants[n % variants.length]!;
}
