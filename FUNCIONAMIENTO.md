# Cómo funciona Belopets, de punta a punta

Equipo Sirio Code, Hackathon 30X, reto de Belo "Banca agéntica". Describe la rama `feat/integracion-completa` tal como está en el código; lo que no se puede confirmar ahí, se dice.

---

## 1. Qué es y para quién

Belopets es una billetera de Belo administrada por agentes con forma de mascota ("pets").
Cada pet tiene un trabajo concreto: ahorrar, separar impuestos o vigilar suscripciones.
Los pets **proponen**. La persona **decide**.

Está pensada para freelancers de Latinoamérica que cobran en dólares y gastan en moneda local.
El guion de la demo es Valeria: le llega un pago de $500 de "Estudio Nube" y sus pets reaccionan.

### Las reglas que nunca se rompen

| Regla | Dónde se cumple en el código |
| --- | --- |
| El LLM nunca calcula montos ni decide mover dinero | `engine/rules.ts` calcula todo con funciones puras. El LLM solo reescribe textos (`engine/explain.ts`), entiende frases (`parseRule.service.ts`) y habla (`voice/engine/pupi.ts`). |
| Nada se mueve sin aprobación | `approveProposal.service.ts` es el único camino por el que un pet mueve dinero. El cliente del MCP exige una `McpApproval` (`SimulatedBeloMcpClient.executeApprovedOperation`). |
| "Pedir mi aprobación siempre" no se puede apagar | `getSettings.service.ts` devuelve siempre `requireApproval: true`. `updateSettings.service.ts` lanza `PermissionDeniedError` si llega `requireApproval: false`. |
| Topes del servidor: $500 por movimiento y $1,000 por día | `GLOBAL_CAPS = { perMove: 500, perDay: 1000 }` en `engine/catalog.ts`. Los revisa el Auditor y `updatePet.service.ts` no deja configurar topes más altos. |
| "Pausar todos" | `POST /api/pause-all` (`setPauseAll.service.ts`). En pausa no se crean propuestas y no se aprueba nada. |
| 30 s para deshacer | `UNDO_WINDOW_MS = 30_000` más `UNDO_GRACE_MS = 2_000` de margen por latencia (`catalog.ts`, `undoProposal.service.ts`). |
| La voz nunca aprueba | `APPROVE_RE` en `voice/engine/intent.ts` se evalúa antes que cualquier LLM y responde "Te dejé la propuesta en pantalla". |
| Los datos simulados se marcan como tales | Las respuestas del MCP simulado llevan `source: "belo-mcp-simulado"`. Los textos dicen "(simulado)", "saldo simulado", "Tasa simulada" o "dinero virtual". |
| El XP se da por hábitos, nunca por montos | `missions.service.ts` y `getStreak.service.ts`: XP por quincenas cumplidas, misiones y retos diarios. Ninguno depende de cuánto dinero se mueve. |

---

## 2. Arquitectura

| Capa | Tecnología | Carpeta |
| --- | --- | --- |
| Frontend | Next 16, React 19, SWR, Tailwind 4, shadcn/ui | `frontend/` |
| Backend | Express 5, TypeScript ESM, Zod | `backend/src` |
| Motor | Funciones puras en TypeScript | `backend/src/features/belopets/engine/` |
| Dinero | Cliente del MCP de Belo (hoy simulado) | `backend/src/features/beloMcp/` |
| Cuentas | Supabase Auth + tabla `belopets_users` (opcional) | `backend/src/features/cloud/` |
| Avisos | WhatsApp Cloud API de Meta (opcional) | `backend/src/features/whatsapp/` |

### Cómo fluye una petición

1. Un componente del frontend usa un hook de SWR (`core/hooks/use-belopets.ts`) o llama a `api.*`.
2. Todo pasa por `request()` en `frontend/core/api.ts`.
3. Si `NEXT_PUBLIC_API_URL` está vacío, `request()` responde con `mockRequest()` y no sale a la red.
4. Si tiene valor, hace `fetch` a `${API_URL}${path}` con la identidad:
   - con sesión de Supabase: `Authorization: Bearer <token>`;
   - sin sesión: `x-user-id` (por defecto `valeria`).
5. En el backend, `App.ts` aplica CORS y el parser JSON, y monta `ApiRouter` en `/api`.
6. `ApiRouter` (`core/routes/ApiRouter.ts`) ejecuta primero `cloudSession`, luego monta `/health`, `/welcome`, `/agents`, `/voice`, `/users`, `/accounts`, `/transactions`, `/docs` y, al final, `BelopetsRoutes` en la raíz.
7. `BelopetsRoutes` (`features/belopets/routes/BelopetsRoutes.ts`) pone `requireUser` en cada ruta y delega en `BelopetsController`, que llama a un servicio.
8. La respuesta viaja en el sobre `{ code, data, msg }`. `unwrap()` del frontend extrae `data`.

```mermaid
flowchart LR
    UI["Componentes + SWR"] --> API["core/api.ts request()"]
    API -->|"NEXT_PUBLIC_API_URL vacío"| MOCK["core/mock-data.ts (en el navegador)"]
    API -->|"Bearer o x-user-id"| APP["Express App.ts /api"]
    APP --> CLOUD["cloudSession (Supabase, opcional)"]
    CLOUD --> ROUTER["ApiRouter"]
    ROUTER --> BP["BelopetsRoutes + requireUser"]
    ROUTER --> VOICE["/voice (Pulpi)"]
    BP --> SVC["Servicios"]
    SVC --> ENGINE["Motor: rules.ts, auditor.ts, catalog.ts"]
    SVC --> STORE["belopetsStore (Map en memoria)"]
    SVC --> MCP["beloMcp (SimulatedBeloMcpClient)"]
    MCP --> REPOS["Repos de cuentas y movimientos"]
    CLOUD <--> SUPA[("Supabase: belopets_users")]
    SVC --> WA["WhatsApp Cloud API"]
```

### Rutas principales de `/api`

| Grupo | Rutas |
| --- | --- |
| Pets | `GET /pets`, `POST /pets/:tipo/toggle`, `PATCH /pets/:tipo`, `GET /pets/:tipo/permissions`, `GET /tools`, `/custom-pets` |
| Reglas | `GET/POST /rules`, `POST /rules/parse`, `GET /rules/:petType/simulate` |
| Propuestas | `GET /proposals`, `POST /proposals/:id/approve`, `/reject`, `/undo`, `GET /decisions` |
| Control | `POST /pause-all`, `GET /status`, `GET/PATCH /settings` |
| Billetera | `GET /movements`, `GET /boxes`, `GET /subscriptions`, `POST /wallet/deposit`, `/wallet/send`, `/wallet/convert`, `GET /wallet/convert/quote` |
| Demo | `POST /simulate/income` |
| Hábitos y reportes | `/today`, `/streak`, `/achievements`, `/missions`, `/moods`, `/ranking`, `/report/monthly`, `/report/weekly`, `/fx`, `/memory`, `/recommendations`, `/notifications`, `/referral` |
| Voz | `POST /voice/session`, `/voice/transcribe`, `/voice/turn`, `/voice/speak` |

La documentación interactiva vive en `/api/docs` (`core/docs/openapi.ts`).

### Identidad: `requireUser`

`requireUser` (`features/users/middlewares/requireUser.ts`) toma el id de la sesión o de `x-user-id`, valida el formato y comprueba que el usuario exista. Sin esto, cualquiera podría inventar un id.

### El modo mock del frontend

- `core/config.ts`: `USE_MOCK = API_URL === ''`. `core/mock-data.ts` replica las mismas rutas y formas que el backend.
- Vive en la memoria del navegador: se reinicia al recargar la página.
- `core/providers.tsx` usa `mockSnapshot()` como `fallback` de SWR, así el primer render ya tiene datos.
- Copia varias reglas del backend: pausa, topes de $500/$1,000, aprobación fija, 30 s para deshacer y Auditor siempre activo.
- No es idéntico al backend. Por ejemplo, `POST /simulate/income` en el mock reinicia la base simulada y conserva ajustes, reglas y pets; no corre `buildPlan`.
- La voz no funciona en mock: `rawRequest()` lanza "La voz necesita el backend".

---

## 3. El motor

Vive en `backend/src/features/belopets/engine/`. Es determinista: con los mismos datos salen las mismas propuestas.

### `catalog.ts`: las constantes

| Constante | Valor | Para qué |
| --- | --- | --- |
| `GLOBAL_CAPS` | $500 por movimiento, $1,000 por día | Topes de todos los pets juntos |
| `UNDO_WINDOW_MS` / `UNDO_GRACE_MS` | 30 s / 2 s | Ventana para deshacer |
| `PROPOSAL_TTL_MS` | 24 h | Una propuesta vence; una rechazada no se repite en 24 h |
| `YIELD_RATE` | 4.50 % anual | Tasa de MEXt (la tasa es real; los saldos son simulados) |
| `BILL_DUE_SOON_DAYS` | 2 | Spike propone pagar cuando faltan 2 días o menos |
| `UNUSED_SUB_DAYS` | 60 | Días sin uso para proponer cancelar |
| `LOCAL_DUE_DAYS` / `LOCAL_CURRENCY` | 7 / MXN | Pagos en pesos que Spike vigila |
| `MODE_FACTOR` | cauteloso 0.5, equilibrado 1, intenso 1.5 | Cuánto de `maxToYield` mueve Piggie |
| `BOX_GOALS` | impuestos 150, rendimiento 300, emergencias 300 | Metas de las cajitas (datos de la demo) |
| `DEMO_INCOME` | $500 de "Estudio Nube" | Pago simulado del guion |
| `XP_PER_QUINCENA` | 50 | XP por quincena cumplida |
| `RULE_PRIORITY` | `BILL_PAY` 1 ... `FX_BUDGET` 7 | Orden de las reglas |

También define `PET_CATALOG` (textos de cada pet), `PET_TOOLS` (14 herramientas) y `PET_DEFAULTS` (topes y permisos de fábrica).

### `rules.ts`: `buildPlan`

`buildPlan(ctx)` recibe el ingreso, los saldos, las reglas, los pets, las suscripciones, los pagos fijos, las metas y las propuestas existentes.
Devuelve `{ proposals, skipped }`.

Orden de prioridad:

1. **Pagos fijos** que vencen pronto (Spike, `BILL_PAY`).
2. **Impuestos** (Taxie, `TAX_SPLIT`).
3. **Fondo de emergencias** (Piggie, `EMERGENCY_FIRST`).
4. **Rendimiento** de la plata quieta (Piggie, `IDLE_SWEEP`).
5. **Cobros duplicados** (Spike, `DUPLICATE_SUB`).
6. **Suscripciones sin uso** (Spike, `UNUSED_SUB`).

Cómo decide:

- Calcula el saldo libre restando lo que ya comprometen las propuestas pendientes.
- Cada regla calcula sobre lo que dejan las anteriores.
- Si una regla dejaría corta a otra de más prioridad, no propone. Deja la razón en `skipped` ("Piggie esperó: ...").
- No propone dos veces lo mismo: usa `targetOf()` y la lista `busy` de pendientes y rechazadas hace menos de 24 h.
- Todo monto pasa por `round2()` (`money.ts`).

Cada propuesta lleva título, regla en palabras, explicación, monto, efecto (`move`, `pay-bill`, `freeze-duplicate`, `cancel-subscription` o `convert`), el "antes" y el "después", y los textos para el historial.

Hay una séptima regla que vive fuera de `buildPlan`: `FX_BUDGET` de Spike, en `ensureFxBudget.service.ts` (ver sección 4).

### `auditor.ts`: el Auditor

`audit(proposal, ctx)` revisa una propuesta pendiente contra el estado actual. Devuelve `null` o un `AuditIssue` con código y motivo en simple.

Revisa, en este orden:

| Revisión | Código |
| --- | --- |
| El pet está encendido | `PET_DISABLED` |
| El pet tiene la herramienta que pide el efecto (`toolFor()`) | `PERMISSION_DENIED` |
| La propuesta no venció (24 h) | `PROPOSAL_EXPIRED` |
| No está ya resuelta, y no hay otra pendiente más vieja para lo mismo | `ALREADY_RESOLVED` |
| El monto es válido (solo si mueve dinero) | `VALIDATION_ERROR` |
| No pasa el tope por movimiento del pet ni el global de $500 | `CAP_EXCEEDED` |
| No pasa el tope diario del pet ni el global de $1,000 | `DAILY_CAP_EXCEEDED` |
| Hay saldo en la cajita de origen | `INSUFFICIENT_BALANCE` |

El Auditor corre dos veces:

- en cada lectura de `GET /proposals` (`withAudit()` llena `auditorBlocked`, así la pantalla muestra por qué algo está frenado);
- otra vez justo antes de ejecutar, dentro de `approveProposalService`.

Los topes diarios se cuentan por día de Bogotá (`dayOf()`), en `state.spentToday`.

El Auditor también "explica en simple": `explainProposals()` (`explain.ts`) pide a Gemini reescribir las explicaciones en una sola llamada.
`isSafeRewrite()` solo acepta el texto nuevo si no trae cifras que no estaban y si conserva la palabra "estimación".
Si el LLM falla, tarda o cambia un número, queda la plantilla del motor.

### Un pago simulado genera propuestas

`simulateIncomeService` (`services/simulateIncome.service.ts`), detrás de `POST /api/simulate/income`:

1. Deposita $500 en la cajita libre por el MCP, con `approval: { by: "user" }` y la descripción "Pago de Estudio Nube (simulado)".
2. Si los pets están en pausa, termina aquí. El pago entra, nadie propone y no se manda aviso.
3. Llama a `buildPlan` con los saldos actuales.
4. Pasa las propuestas por `explainProposals`.
5. Las suma a las pendientes y guarda las decisiones omitidas (máximo 30).
6. Aplica los depósitos automáticos que la persona encendió (sección 6).
7. Manda el aviso por WhatsApp si está configurado (sección 6).

### Cómo se aprueba

`approveProposalService` (`services/approveProposal.service.ts`) es el único camino por el que un pet mueve dinero:

1. **Pausa.** Si `state.paused`, lanza `PausedError`.
2. **Candado.** La propuesta debe estar `pending` y `lockProposal(id)` debe dar el candado. El candado se toma antes del primer `await`: un doble clic o dos pestañas no ejecutan dos veces.
3. **Auditor.** Vuelve a correr `audit()` con saldos frescos. Si hay problema, lanza el error que corresponde (`fromAuditIssue`).
4. **MCP.** `executeProposal()` (`proposalEffects.service.ts`) llama al cliente del MCP según el efecto: transferir, mover a rendimiento, pagar, congelar, cancelar o convertir. Si el saldo ya no alcanza, lanza `InsufficientBalanceError`.
5. **Contabilidad.** Si movió dinero, suma el monto a los topes del día (`addSpent`).
6. Marca la propuesta `approved` con `approvedAt` y el `movementId` del recibo.
7. Suelta el candado en `finally`.

Responde la propuesta y las cajitas al día, para no esperar otra lectura.

### Cómo se rechaza

`rejectProposalService` no mueve nada. Registra un movimiento con estado `rejected` ("Lo rechazaste, así que no se movió nada.") y marca la propuesta como rechazada. El motor no la repite en 24 h.

### Cómo se deshace

`undoProposalService` (`services/undoProposal.service.ts`):

1. La propuesta debe estar `approved`.
2. Deben haber pasado 32 s o menos desde `approvedAt` (30 s más 2 s de gracia).
3. Toma el candado.
4. `revertProposal()` devuelve la plata por el MCP con `approval: { by: "undo" }` y sin crear un movimiento nuevo. Si esa plata ya se usó, lanza `InsufficientBalanceError`.
5. Resta el monto de los topes del día.
6. Marca el movimiento original como `undone`.
7. La propuesta vuelve a `pending`.

Deshacer funciona también en pausa: siempre protege a la persona.
Descongelar un cobro o reactivar una suscripción solo cambia el estado local; un comentario `ponytail:` avisa que con el MCP real habría que agregar la operación inversa. El frontend muestra la cuenta regresiva en `features/approvals/approval-card.tsx`.

---

## 4. Cada pet

| Pet | Qué hace | Herramientas de fábrica | Tope por movimiento | Tope diario |
| --- | --- | --- | --- | --- |
| Piggie | Llena el fondo de emergencias y luego pone a rendir la plata quieta | `leer_saldo`, `mover_alcancia`, `mover_rendimiento` | $100 | $200 |
| Spike | Paga gastos fijos, congela duplicados, propone cancelar suscripciones sin uso y convierte a pesos lo que falta | `leer_movimientos`, `detectar_suscripciones`, `congelar_cobro`, `cancelar_suscripcion`, `pagar_servicio`, `convertir_moneda` | $400 | $400 |
| Taxie | Separa el porcentaje de impuestos de cada pago | `leer_saldo`, `mover_alcancia` | $200 | $300 |
| Auditor | Revisa cada propuesta y la explica en simple | `leer_saldo`, `leer_movimientos` | $0 | $0 |
| Pulpi | Organiza movimientos y hace resúmenes. Solo lee | `leer_movimientos` | $0 | $0 |
| Belo Bot / Pulpi | Conversa, enruta pedidos y responde por voz. Nunca aprueba | No es un pet configurable | No aplica | No aplica |

Además de su propio tope, todo pet queda bajo el global de $500 y $1,000.

### Piggie

- Regla por defecto: deja $300 libres (`minFree`), mueve hasta $100 a rendimiento (`maxToYield`), modo equilibrado.
- Primero `EMERGENCY_FIRST`: llena el fondo de emergencias hasta la meta (por defecto $300; en Cajitas se elige entre 300, 500, 1,000 y 1,500).
- Mientras el fondo no llegue a la meta, no propone rendimiento y lo explica.
- Después `IDLE_SWEEP`: mueve a MEXt lo que pasa de `minFree`, con techo `maxToYield × MODE_FACTOR` y su tope.

### Spike

- `BILL_PAY`: pagos fijos que vencen en 2 días o menos, si alcanza el saldo libre. Avisa si el monto subió.
- `DUPLICATE_SUB`: encendido por defecto. Congela el cobro repetido (en la demo, Música+ cobrada dos veces).
- `UNUSED_SUB`: apagado por defecto. Propone cancelar suscripciones con 60 días o más sin uso.
- `FX_BUDGET`: lo crea `ensureFxBudgetProposal()` en cada `GET /proposals`. Si los pesos no cubren los pagos en MXN de los próximos 7 días, propone convertir desde USDC solo lo que falta. Monto y tasa salen del código y del MCP simulado. Pasa por el Auditor y la aprobación como cualquier otra.

### Taxie

- Regla por defecto: 15 % de cada pago.
- Acepta un tope mensual opcional (`maxPerMonth`), por ejemplo con la frase "nunca más de $200 al mes".
- Siempre aclara que es una estimación, no asesoría fiscal.

### Auditor

- Está bloqueado (`locked: true`). `togglePet` y `updatePet` no lo dejan apagar ni cambiar.
- No mueve dinero y no aprueba nada por la persona.

### Pulpi

- Solo tiene `leer_movimientos` y topes en $0.
- `buildPlan` no tiene reglas para Pulpi: no genera propuestas.
- En el frontend aparece en Mis pets y en el panel de Belo Bot como "Organizar tus movimientos y hacer resúmenes".

### Belo Bot y Pulpi

- **Chat de texto** (`frontend/features/belo-bot/chat-view.tsx`): enruta por palabras clave hacia el pet que corresponde. El comentario del código dice que un LLM podría reemplazar esa ruta más adelante; hoy no lo hace.
- **Llamada de voz** con Pulpi (`/api/voice/*`, `features/voice/`):
  - `APPROVE_RE` detecta "apruébalo", "dale", "hazlo" antes del LLM y nunca mueve dinero.
  - `askPupi()` usa Gemini para entender y redactar. Solo puede usar las cifras de "datos".
  - Un filtro (`CLAIMS_ACTION`) descarta respuestas donde Pulpi diga "aprobé", "moví" o "pagué".
  - Si la persona toca Aprobar en pantalla durante la llamada, `voiceTurn` solo lo cuenta.
  - La voz usa Buildsol (`SOL_API_KEY`). Sin clave, la llamada sigue por texto.

### Pets propios y permisos

- Las personas pueden crear Belopets propios (`/custom-pets`) combinando herramientas de `PET_TOOLS`. Nunca crean herramientas nuevas.
- `buildPlan` no genera propuestas para pets propios: hoy no mueven dinero en el backend.
- Cada alta o baja de herramientas de un pet queda en `permissionLog` (`GET /pets/:tipo/permissions`).
- Un pet solo puede tener herramientas de su catálogo de fábrica.

### Hábitos y XP

- XP total = racha (50 por quincena cumplida) + misiones cumplidas + retos diarios (10 cada uno). El historial de quincenas previas es de la demo.
- Las misiones son hábitos: decidir una propuesta, poner un tope a Taxie, probar "Pausar todos", revisar la memoria, completar el fondo de emergencias.

---

## 5. El MCP de Belo

Hay dos piezas distintas. Conviene no confundirlas.

### 5.1 Las "manos": `features/beloMcp/`

- `BeloMcpClient` es la interfaz por la que todo el sistema lee y mueve dinero.
- La única implementación es `SimulatedBeloMcpClient`. `beloMcp/index.ts` la instancia siempre.
- Trabaja sobre los repositorios de cuentas y movimientos. Tasas y comisiones son simuladas (por ejemplo, 1 USDC = 18.2 MXN con 1.2 % de comisión).
- `executeApprovedOperation` exige una aprobación (`by: "user"`, o `by: "proposal"` / `by: "undo"` con `proposalId`). Sin ella lanza `OperationNotApprovedError`.
- No existe todavía un `RealBeloMcpClient`. **Aunque el adaptador del punto 5.2 esté conectado, el dinero de los pets sigue moviéndose por el cliente simulado.**

### 5.2 El adaptador del MCP real: `core/mcp/belo-mcp.ts`

- Se llama al arrancar (`src/index.ts` y `api/index.js`) con `loadBeloMcpTools()`.
- MCP real: `https://b2b.belo.app/mcp`, transporte HTTP, OAuth.
- **Modo simulado** (por defecto): si `BELO_MCP_MODE` no es `conectado` o falta `BELO_MCP_TOKEN`, avisa en consola y no registra nada.
- **Modo conectado**: lista las herramientas del MCP con `@langchain/mcp-adapters` y las registra en el catálogo central con prefijo `belo_`.
- Si el MCP no responde, sigue en simulado. El servidor no se cae.
- Las herramientas registradas alimentan al orquestador de `/api/agents` (LangGraph). El frontend actual no llama a `/api/agents`.

### Por qué solo registra herramientas de solo lectura

```ts
const READ_ONLY = /^(get|list|search|fetch|read|query|describe|check|show)(_|-|[A-Z]|$)|(^|_)(balances?|quotes?|rates?|prices?|history)$/;
```

- `isReadOnlyTool(name)` es una lista de permitidos. Lo que no calza queda fuera (negar por defecto).
- Motivo: el LLM nunca decide mover dinero. Si una herramienta del MCP pudiera transferir, convertir o hacer un swap, el agente podría intentar usarla.
- Mover dinero pasa solo por el motor: propuesta, Aprobar, `BeloMcpClient`.
- Lo prueba `belo-mcp.test.ts`.

### Diferencias con `backend/MCP-BELO.md`

- MCP-BELO.md dice que las herramientas que mueven dinero "piden aprobación" y que el grafo se pausa. El código actual es más estricto: **no las registra**.
- La sección "Lo que falta" de MCP-BELO.md dice que faltan las rutas que espera el frontend. Ya existen en `BelopetsRoutes`: esa parte está desactualizada.

---

## 6. Lo nuevo de esta etapa

### 6.1 Cuentas con dinero virtual en Supabase

Archivos: `backend/src/features/cloud/cloudSession.ts`, `backend/supabase/belopets_users.sql`, `frontend/core/auth.ts`, `frontend/app/entrar/page.tsx`.

**Todo está apagado sin variables.** Si falta `SUPABASE_URL` o `SUPABASE_ANON_KEY`, `cloudSession` deja pasar la petición y la demo sigue con `x-user-id`.

En el frontend:

- `auth.ts` crea el cliente de Supabase solo si existen `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `/entrar` permite crear cuenta (con nombre) o entrar con correo y contraseña (mínimo 8 caracteres).
- Si Supabase no devuelve sesión (confirmación por correo activada), avisa "Te mandamos un correo" y cambia a "Entrar".
- `api.ts` manda `Authorization: Bearer <access_token>` cuando hay sesión.

En el backend, por cada petición con token:

1. **Token JWT.** `authUser()` lo valida con `GET {SUPABASE_URL}/auth/v1/user`. Si no sirve, responde 401 `SESSION_INVALID`.
2. **Cola por usuario.** `waitTurn()` encadena las peticiones del mismo usuario: en una instancia, una petición no pisa el estado de otra.
3. **Carga.** `loadSnapshot()` lee su fila de `belopets_users` **con el token del usuario**, no con una clave de servicio.
4. **Hidratación.** `hydrate()` pone en memoria el estado, las cuentas y los movimientos guardados. Si es nueva, arma las mismas cajitas de la demo con dinero virtual y el nombre de la persona.
5. Reemplaza `x-user-id` por el id real del usuario.
6. **Guardado antes de responder.** Si la petición no es `GET` (o la cuenta es nueva), envuelve `res.json` para guardar con `saveSnapshot()` y solo después responder. En Vercel la función puede congelarse apenas responde. Si el guardado falla, responde 503 "No pudimos guardar el cambio".

Protección extra: sin token, si llega un `x-user-id` con forma de UUID (id de Supabase), responde 401 `SESSION_REQUIRED`. Sin sesión solo se usa la demo, nunca la cuenta de otra persona.

**RLS** (`belopets_users.sql`):

- Tabla `public.belopets_users`: `id uuid` (referencia a `auth.users`, borrado en cascada), `data jsonb`, `updated_at`.
- RLS activa, con tres políticas para `authenticated`: leer, crear y guardar solo si `auth.uid() = id`.
- No hay política de borrado.

Límites conocidos (comentario `ponytail:` del código):

- La fila entera se guarda como un JSON.
- Entre instancias gana la última escritura. La cola solo ordena peticiones dentro de una instancia.
- Requiere `PERSISTENCE=memory`; si no, `memoryRepos()` lanza un error.

### 6.2 Depósitos automáticos

Archivos: `autoApproved` en `simulateIncome.service.ts` y `AutoDeposit` en `frontend/features/boxes/boxes-list.tsx`.

- En Cajitas, las cajitas **Impuestos** y **Rindiendo** tienen un interruptor ("Sepáralo solo de cada pago" / "Apártalo solo de cada pago").
- El interruptor guarda `autoDepositImpuestos` o `autoDepositRindiendo` con `PATCH /settings`. Los dos empiezan apagados.
- **Encender el interruptor es la aprobación de esa regla.** Así lo dicen el DTO de settings y el componente.
- Al llegar un pago, `autoApproved()` elige solo propuestas `move` hacia `impuestos` (Taxie) o `rendimiento` (Piggie) cuyo interruptor está encendido.
- No aplica al fondo de emergencias, a pagos fijos, a suscripciones ni a conversiones.
- Cada una pasa por `approveProposalService`, el mismo camino que el botón Aprobar: pausa, candado, Auditor y topes de $500/$1,000.
- Se pueden deshacer en 30 s como cualquier aprobación.
- Si algo la frena, queda pendiente esperando el sí de la persona.
- En pausa no se aplica nada: `simulateIncomeService` termina antes.

Contexto: en el merge `3df53eb` se descartaron los depósitos automáticos de Julio porque vivían en el estado local del frontend. En `0f66c0e` volvieron, pero del lado del servidor y por el camino de aprobación.

### 6.3 Avisos por WhatsApp

Archivo: `backend/src/features/whatsapp/whatsapp.ts`.

- Usa la WhatsApp Cloud API de Meta (`graph.facebook.com/{versión}/{PHONE_ID}/messages`).
- Solo se activa con `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_ID`.
- La persona activa "Enviar el reporte por WhatsApp" y guarda su número en Configuración (`alerts-settings.tsx`). El número se valida con `+` y de 8 a 15 dígitos.
- Hoy solo se manda un aviso: al llegar un pago (`incomeMessage`). Dice el monto (dinero virtual), cuántos depósitos automáticos se aplicaron y cuántas propuestas esperan el sí. Si hay `APP_URL`, agrega el enlace a `/chat`.
- **Solo informa.** No aprueba ni mueve dinero. Para decidir, el mensaje lleva a la app.
- `sendWhatsApp()` nunca lanza: un aviso fallido no frena el pago.
- **Ventana de 24 h de Meta:** el código manda texto libre (`type: "text"`). Según el comentario del código, Meta solo lo entrega dentro de las 24 h desde el último mensaje de la persona. Fuera de esa ventana Meta exige plantillas aprobadas, y el código no las implementa.

### 6.4 Merge con el trabajo de Julio

Commit `3df53eb`, "Merge main: UI de Julio sobre nuestro motor". Une `818bcce` (nuestra rama) con `b28a167` (main, que traía las 16 ramas de Julio integradas en `d697fe0` y `7bd9309`).

**Qué se tomó de main:**

- La UI de Julio: Inicio simple, Chat con propuestas, Mis pets plegable, Cajitas, Configuración plegable, flujo guiado, debate mensual, tarjeta de dinero, misiones, referidos y avisos.
- El adaptador del MCP real (`core/mcp/belo-mcp.ts`) y `MCP-BELO.md`, con la restricción nueva de `isReadOnlyTool`.
- Referidos (simulado) y avisos en Configuración (WhatsApp y alerta de tasa), llevados a `/api` con validación Zod.
- El README nuevo.

**Qué se dejó fuera y por qué** (según el mensaje del merge):

| Se descartó | Por qué |
| --- | --- |
| Puente de demo (`features/frontend-bridge`) | Duplicaba el estado y no aplicaba los topes de $500/$1,000, la aprobación fija ni los 30 s para deshacer. El código sigue en el repo, pero `App.ts` no lo monta. |
| Aprobaciones en estado local | Aprobar debe pasar por el servidor, el Auditor y el MCP. |
| Depósitos automáticos (versión de Julio) | Vivían en el frontend. Volvieron en `0f66c0e`, del lado del servidor. |
| XP por tocar una misión | El XP es por hábitos cumplidos, no por clics. |
| Topes editables | Los topes globales son del servidor; nadie los sube desde la app. |

Al cerrar el merge había 93 pruebas en verde. Hoy hay 97. Después vinieron `0f66c0e` (Supabase, depósitos automáticos y WhatsApp) y `122e8f6` / `bfa297b` (Vercel).

---

## 7. Despliegue en Vercel

| Proyecto | URL |
| --- | --- |
| Frontend | https://belopets-theta.vercel.app |
| Backend | https://belopets-api.vercel.app |

`backend/.vercel/project.json` enlaza el backend al proyecto `belopets-api`. El frontend tiene su propia carpeta `.vercel`.

### `backend/vercel.json`

- `buildCommand`: `npm run build && node scripts/vercel-esm-fix.mjs`. Compila TypeScript a `dist/` y luego aplica el arreglo de ESM.
- `outputDirectory`: `public` (solo `robots.txt`). Antes Vercel servía el código de `api/index.js` como estático.
- `functions["api/index.js"]`: incluye `dist/**` y `node_modules/@langchain/langgraph-sdk/**`, con `maxDuration` de 60 s.
- `rewrites`: todo (`/(.*)`) va a `/api`, o sea, a la función.

### `backend/api/index.js`

- Es la entrada de la función. Importa lo compilado en `dist/`, así Vercel no recompila TypeScript.
- Llama a `loadBeloMcpTools()` y exporta `new App().instance`, la misma app de Express sin `listen`.

### `backend/scripts/vercel-esm-fix.mjs`

- `@langchain/langgraph-sdk` trae paquetes ESM empaquetados en `dist/node_modules/.pnpm/*` sin `package.json`.
- Node local los detecta como ESM; el cargador de Vercel no, y la función se cae al arrancar.
- El script les crea un `package.json` con `"type": "module"`. No toca nada más.

### Otros detalles

- `frontend/.vercelignore` evita subir `.env.local` y `.env*.local`. Las variables `NEXT_PUBLIC_*` se fijan al compilar el frontend: cambiarlas exige un nuevo despliegue.
- No se puede confirmar desde el código qué variables tiene cada proyecto en Vercel. Para que el frontend use el backend, `NEXT_PUBLIC_API_URL` debe ser `https://belopets-api.vercel.app/api`; si está vacío, el sitio corre en modo mock.

### Aviso importante: el estado vive en memoria

- Sin Supabase, el estado de Belopets vive en un `Map` en memoria (`belopetsStore.ts`). Con `PERSISTENCE=memory`, cuentas y movimientos también.
- En Vercel cada instancia de la función tiene su propia memoria y puede reiniciarse en cualquier momento.
- Resultado: la demo puede volver a su estado inicial entre peticiones, o dos peticiones pueden ver estados distintos.
- Con Supabase, el estado se guarda en `belopets_users` en cada cambio y se vuelve a cargar en cada petición.

---

## 8. Variables de entorno

Nunca copies valores de `.env` ni de `.env.local`. Las plantillas son `backend/.env.example` y `frontend/.env.example`.

### Backend (`backend/.env.example`)

| Variable | Para qué sirve | Secreta |
| --- | --- | --- |
| `PORT` | Puerto local (5000) | No |
| `AI_PROVIDER` | Proveedor del LLM del orquestador: `deepseek` o `gemini` | No |
| `DEEPSEEK_API_KEY` | Clave de DeepSeek para el orquestador de `/api/agents` | Sí |
| `GEMINI_API_KEY` | Clave de Gemini: explicaciones del Auditor, reglas en lenguaje natural, Pulpi. Sin ella, todo usa plantillas y palabras clave | Sí |
| `AI_MAIN_MODEL`, `AI_SUBAGENT_MODEL`, `AI_BASE_URL`, `AI_TEMPERATURE`, `AI_TIMEOUT_MS`, `AI_MAX_RETRIES` | Ajustes opcionales del LLM del orquestador | No |
| `AGENTS_MAX_SUBAGENTS_PER_USER`, `AGENTS_MAX_TOOLS_PER_SUBAGENT` | Límites del orquestador | No |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME` | Conexión a MySQL 8 | No |
| `DB_PASSWORD` | Contraseña de MySQL | Sí |
| `PERSISTENCE` | `drizzle` (MySQL, por defecto) o `memory` (sin base). Supabase exige `memory` | No |
| `DB_POOL_MAX`, `DB_LOG` | Pool y depuración de la base | No |
| `SOL_API_KEY` | Clave de Buildsol para la voz | Sí |
| `SOL_VOICE_ID` | Voz de Buildsol (vacío = por defecto) | No |
| `VOICE_INTENT_MODEL` | Modelo de Gemini para `geminiJson` (por defecto `gemini-3.5-flash-lite`) | No |
| `BELO_MCP_URL` | URL del MCP real (por defecto `https://b2b.belo.app/mcp`) | No |
| `BELO_MCP_MODE` | `simulado` (por defecto) o `conectado` | No |
| `BELO_MCP_TOKEN` | Token OAuth del MCP de Belo | Sí |
| `SUPABASE_URL` | URL del proyecto de Supabase | No |
| `SUPABASE_ANON_KEY` | Clave publicable (anon). Puede ser pública porque la RLS protege los datos. Nunca usar la de servicio | No, pero solo la anon |
| `WHATSAPP_TOKEN` | Token de la app de Meta | Sí |
| `WHATSAPP_PHONE_ID` | Phone number ID de WhatsApp | No |
| `WHATSAPP_API_VERSION` | Versión de la Graph API (por defecto `v23.0`) | No |
| `APP_URL` | URL pública del frontend, para el enlace del aviso | No |

El código también lee estas variables, que no están en `.env.example`:

| Variable | Para qué sirve | Secreta |
| --- | --- | --- |
| `CORS_ORIGINS` | Orígenes permitidos, separados por comas (por defecto `*`) | No |
| `SOL_BASE_URL` | Base de la API de Buildsol | No |
| `VOICE_INTENT_TIMEOUT_MS`, `VOICE_REPLY_TIMEOUT_MS` | Tiempos máximos de Gemini (3 s y 5 s por defecto) | No |

### Frontend (`frontend/.env.example`)

| Variable | Para qué sirve | Secreta |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | URL del backend con `/api`. Vacío = modo mock | No |
| `NEXT_PUBLIC_USER_ID` | Usuario que se manda en `x-user-id` sin sesión (por defecto `valeria`) | No |
| `NEXT_PUBLIC_SUPABASE_URL` | URL de Supabase para Auth | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave publicable de Supabase | No, pero solo la anon |

`core/config.ts` también lee `NEXT_PUBLIC_BELO_MCP_MODE`, pero no está en `.env.example` y no se encontró otro archivo del frontend que use esa constante.

Todo lo que empieza con `NEXT_PUBLIC_` llega al navegador. Nunca pongas ahí un secreto.

---

## 9. Cómo correrlo en local

Requisitos: Node.js 20 o superior.

### Solo el frontend (modo mock)

```bash
cd frontend
npm install
npm run dev
```

Abre http://localhost:3000. Todo funciona con datos simulados en el navegador.

### Backend y frontend juntos

```bash
# Terminal 1
cd backend
cp .env.example .env      # edita .env; sin MySQL pon PERSISTENCE=memory
npm install
npm run dev               # tsx watch, escucha en http://localhost:5000
# o bien: npm run build && npm start

# Terminal 2
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:5000/api npm run dev
```

Notas:

- Por defecto `PERSISTENCE` es `drizzle` y necesita MySQL. Con MySQL: `npm run db:setup` (crea la base, aplica el schema y carga el seed).
- Sin `GEMINI_API_KEY`, el motor funciona igual; solo cambian los textos.
- Sin `BELO_MCP_TOKEN`, verás `[belo-mcp] Modo simulado` al arrancar. Es lo esperado.

### Pruebas

```bash
cd backend
npm test
```

Corre `node --import tsx --test "src/**/*.test.ts"`. Resultado verificado al escribir este documento: **97 pruebas en 14 suites, 97 en verde, 0 fallidas** (unos 30 s).

Cubren el motor, el Auditor, la aprobación y el deshacer, la pausa, los topes, el merge, Supabase (`cloudSession.test.ts`), el MCP (`belo-mcp.test.ts`) y la voz.

El frontend no tiene pruebas automáticas; tiene `npm run typecheck`.

---

## 10. Pendientes para conectar

### Supabase (cuentas reales con dinero virtual)

1. Crear el proyecto en Supabase.
2. Abrir el editor SQL y ejecutar `backend/supabase/belopets_users.sql`.
3. En el proyecto de Vercel del **backend**: `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `PERSISTENCE=memory`.
4. En el proyecto de Vercel del **frontend**: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Volver a desplegar los dos (las `NEXT_PUBLIC_*` se fijan al compilar).
6. Si se quiere entrar al instante, desactivar la confirmación por correo en la configuración de Auth de Supabase. Si sigue activa, `/entrar` pide confirmar el correo antes de entrar.

### WhatsApp

1. En la app de Meta: sacar el token y el Phone number ID.
2. En el backend de Vercel: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` y `APP_URL=https://belopets-theta.vercel.app`.
3. Guardar el número en Configuración y activar "Enviar el reporte por WhatsApp".
4. Recordar la ventana de 24 h: para probar, la persona debe haber escrito antes al número de la empresa. Fuera de la ventana harían falta plantillas, que el código no implementa.

### LLM en producción

- Poner `GEMINI_API_KEY` en el backend de Vercel si se quieren las explicaciones del Auditor reescritas, las reglas en lenguaje natural con LLM y las respuestas de Pulpi con personalidad.
- Sin la clave, todo funciona con plantillas y palabras clave. Los montos no cambian: nunca dependen del LLM.

### Otros pendientes vistos en el código

- No existe `RealBeloMcpClient`: el dinero de los pets se mueve siempre en el MCP simulado.
- Sin Supabase el estado se pierde al reiniciar; con Supabase gana la última escritura entre instancias.
- `backend/MCP-BELO.md` tiene partes desactualizadas, y `features/frontend-bridge` sigue en el repo aunque no se monta.
