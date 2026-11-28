---
name: belopets-backend
description: Convenciones obligatorias del backend BeloPets (Express 5 + TypeScript 7 + Drizzle/MySQL + LangChain). Úsalo antes de crear rutas, features, tools, tablas o providers de LLM.
---

# Backend BeloPets — Guía de implementación

Documento de referencia **normativo**. Si algo aquí contradice tu intuición, manda este archivo.

> Regla #1: **no inventes arquitectura nueva**. Copia el patrón del feature más parecido que ya existe (`features/welcome` para lo mínimo, `features/agents` para lo completo) antes de crear estructura propia. Si crees que hace falta un patrón nuevo, pregúntalo primero.

---

## 1. Stack

| Pieza | Versión / decisión |
|---|---|
| Runtime | Node 22, ESM (`"type": "module"`) |
| Lenguaje | TypeScript 7, `module: nodenext`, `strict`, `noUncheckedIndexedAccess` |
| HTTP | Express **5** (reenvía promesas rechazadas al error handler) |
| Validación | Zod 4 |
| Persistencia | Drizzle ORM + `mysql2` (MySQL 8) |
| LLM | LangChain + `deepagents`, providers DeepSeek / Gemini |
| Imports relativos | **Siempre** con extensión `.js`, aunque el archivo sea `.ts` |

---

## 2. Estructura de carpetas

```
src/
├── index.ts                      # arranca Server
├── core/                         # INFRAESTRUCTURA. Cero reglas de negocio.
│   ├── db/                       #   cliente MySQL, schema, seeds, errores
│   ├── http/                     #   ApiResponse + errores HTTP + middlewares (cors, identifyUser)
│   ├── llm/                      #   fábrica de modelos por proveedor
│   ├── metaconfig/               #   lectura de .env (único lugar)
│   ├── routes/                   #   ApiRouter, BaseRoutes, HealthRoutes
│   ├── server/                   #   App (express) y Server (listen/shutdown)
│   └── tools/                    #   catálogo de herramientas del LLM
└── features/                     # NEGOCIO. Una carpeta por dominio.
    ├── accounts/                 #   cuentas y cajitas por usuario
    ├── agents/                   #   subagentes + orquestador financiero
    ├── users/                    #   usuarios + middleware requireUser
    └── welcome/                   #   ejemplo mínimo
```

### Regla de dependencias

```
features/<x>  ──►  core/*        ✅ permitido
core/*        ──►  features/*    ❌ prohibido
```

Única excepción: `core/routes/ApiRouter.ts`, que es el **composition root** y monta los routers de los features. Ya importa `AgentsRoutes` y `WelcomeRoute`; si agregas un feature, agrégalo ahí.

Consecuencia práctica: si un error de `core` necesita una clase, la clase vive en `core`. Ese fue el motivo de mover `UnknownToolError` a `core/tools/errors.ts`.

---

## 3. Crear un endpoint (ruta) — paso a paso

### 3.1 Archivos a crear

```
src/features/<nombre>/
├── dto/
│   ├── <nombre>.request.dto.ts     # schemas Zod de entrada (agrupados por endpoint)
│   ├── <Nombre>ResponseDTO.ts      # UN DTO de respuesta por archivo (PascalCase)
│   └── index.ts                    # barril de los DTOs de respuesta
├── types/                          # tipos de dominio: UNO por archivo (PascalCase)
│   ├── <Entidad>.ts                #   ej. Transaction.ts
│   ├── Create<Entidad>Input.ts     #   ej. CreateTransactionInput.ts
│   └── index.ts                    #   barril: único punto de import
├── mappers/
│   └── <nombre>.mapper.ts          # entidad -> DTO de respuesta
├── errors/                         # errores de negocio: UNA clase por archivo
│   ├── <Entidad>NotFoundError.ts   #   ej. UserNotFoundError.ts
│   ├── <Entidad>AlreadyExistsError.ts
│   └── index.ts                    #   barril: único punto de import
├── repositories/                   # persistencia: un archivo por repositorio
│   ├── <Entidad>Repository.ts      #   interfaz
│   ├── Drizzle<Entidad>Repository.ts
│   └── index.ts                    #   barril
├── services/
│   └── <accion><Entidad>.service.ts  # lógica; lanza AppError; async
├── prompts/                        # solo si el feature habla con un LLM
│   ├── orchestratorBasePrompt.ts   #   un archivo por prompt o builder
│   ├── subagentGuardrails.ts
│   ├── buildFinancialOrchestratorPrompt.ts
│   └── index.ts                    #   barril
├── controller/
│   └── <Nombre>Controller.ts       # sólo HTTP: parsea, llama servicio, responde
└── routes/
    └── <Nombre>Routes.ts           # extiende BaseRoutes y registra métodos
```

Regla de `prompts/`: **un archivo por prompt o por función que lo arma**, y el archivo se llama como el símbolo en camelCase (`ORCHESTRATOR_BASE_PROMPT` → `orchestratorBasePrompt.ts`, `buildSubagentSystemPrompt` → `buildSubagentSystemPrompt.ts`). Se importa desde el barril. Prohibido un `financial.prompt.ts` con varios prompts dentro.

Regla de `types/`: **un `interface` o `type` por archivo**, con el nombre del símbolo en PascalCase, y un `index.ts` que reexporta. El detalle completo está en §3.7.

No crees carpetas que queden vacías: si el feature no tiene tipos de dominio propios (por ejemplo `welcome`), no necesita `types/`.

### 3.2 Controller

- Métodos **arrow function** (para no perder `this` al pasarlos a Express).
- `async` cuando tocan servicio o BD.
- **Prohibido `try/catch`**: Express 5 reenvía la promesa rechazada al `errorHandler`.
- **Prohibido `instanceof` / mapear códigos HTTP** aquí.
- Valida con `.parse()` (no `safeParse`): el `ZodError` lo captura el handler central.

```ts
// features/pets/controller/PetsController.ts
import type { Request, Response } from "express";
import { ApiResponse } from "../../../core/http/ApiResponse.js";
import { getUserId } from "../../../core/http/middlewares/identifyUser.js";
import { createPetSchema } from "../dto/pets.request.dto.js";
import type { PetResponseDTO } from "../dto/pets.response.dto.js";
import { PetMapper } from "../mappers/pet.mapper.js";
import { createPetService } from "../services/createPet.service.js";

export class PetsController {
    public createPet = async (req: Request, res: Response): Promise<void> => {
        const dto = createPetSchema.parse(req.body);
        const pet = await createPetService(getUserId(req), dto);

        ApiResponse.created<PetResponseDTO>(
            res,
            PetMapper.toResponseDTO(pet),
            "Mascota creada correctamente",
        );
    };
}
```

### 3.3 Routes

```ts
// features/pets/routes/PetsRoutes.ts
import { identifyUser } from "../../../core/http/middlewares/identifyUser.js";
import { BaseRoutes } from "../../../core/routes/BaseRoutes.js";
import { PetsController } from "../controller/PetsController.js";

export class PetsRoutes extends BaseRoutes<PetsController> {
    constructor() {
        super(PetsController);
    }

    protected initRoutes(): void {
        this.router.use(identifyUser);
        this.router.get("/", this.controller.listPets);
        this.router.post("/", this.controller.createPet);
    }
}
```

⚠️ **Trampa de `BaseRoutes`**: el constructor de la clase base llama a `initRoutes()` **antes** de que corran los inicializadores de campo de tu subclase. Por eso:

- **no declares campos** en la clase de rutas (`private x = ...` llegaría `undefined`);
- el controller debe tener **constructor sin argumentos** (sus dependencias se importan, no se inyectan).

### 3.4 Registrar

```ts
// core/routes/ApiRouter.ts
private registerRoutes(): void {
    this.router.use("/pets", new PetsRoutes().router);   // -> /api/pets
}
```

### 3.5 Servicio

- `async`, recibe `userId` **como primer parámetro** cuando toca datos de usuario.
- Lanza `AppError` (ver §4); no arma respuestas HTTP.
- Nada de `console.log` de depuración.

### 3.6 DTOs y mapper

- `dto/<nombre>.request.dto.ts`: solo Zod + `export type X = z.infer<typeof schema>`. Se **agrupan por endpoint** (todos los schemas de entrada del feature en un archivo), porque cada schema pertenece a una ruta concreta.
- DTOs de **respuesta**: **un archivo por interfaz**, en PascalCase (`dto/SubagentResponseDTO.ts`), con un `dto/index.ts` que reexporta. Se importa siempre desde el barril: `import type { ChatResponseDTO } from "../dto/index.js"`.
- Los DTOs son `readonly`, sin `Date` (usa ISO string) y sin campos internos (`userId` no se devuelve salvo que el frontend lo necesite).
- El mapper es la **única** traducción entidad → DTO. Si el mapper necesita helpers de formato (moneda, fechas), viven en el mismo archivo del mapper.

### 3.7 Tipos de dominio (`types/`)

Un **archivo por `interface` o `type`**, con el nombre del símbolo en PascalCase, más un barril `index.ts`:

```
src/features/transactions/types/
├── Transaction.ts
├── CreateTransactionInput.ts
└── index.ts
```

```ts
// types/Transaction.ts  — un solo símbolo, con el nombre del archivo
import type { TransactionType } from "../../../core/db/index.js";

export interface Transaction {
    readonly id: string;
    readonly type: TransactionType;
    readonly amount: number;
    readonly occurredAt: Date;
}
```

```ts
// types/index.ts  — barril, único punto de import
export type { Transaction } from "./Transaction.js";
export type { CreateTransactionInput } from "./CreateTransactionInput.js";
```

Reglas:

- Se importa **siempre desde el barril**: `import type { Transaction } from "../types/index.js"`. Nunca `../types/Transaction.js` desde fuera de la carpeta.
- **Prohibido el archivo agregado** (`transaction.types.ts` con varios tipos dentro). Si existe uno, se parte en `types/` y se borran las referencias viejas.
- Nombre del archivo = nombre del símbolo exportado. Si un tipo deja de usarse, se **borra el archivo**; no se deja comentado.
- `types/` es para el **dominio** (entidades e inputs de creación). Los DTOs HTTP viven en `dto/`, no aquí.
- Si el feature no tiene tipos propios (como `welcome`), **no** crea `types/` vacío.

---

## 4. Errores: el contrato obligatorio

**Nunca** escribas `res.status(400).json(...)` a mano. Lanza un error y deja que el handler central decida.

```
src/core/http/errors/
├── AppError.ts        # base + BadRequest(400) Unauthorized(401) Forbidden(403)
│                      # NotFound(404) Conflict(409) TooManyRequests(429)
│                      # Internal(500) BadGateway(502) ServiceUnavailable(503)
├── errorHandler.ts    # ÚNICO lugar que traduce error -> HTTP
├── notFoundHandler.ts # 404 JSON para rutas inexistentes
└── zodIssues.ts       # formato de issues de Zod
```

Un error de negocio se declara **en su feature**, **una clase por archivo**, dentro de `errors/`:

```
src/features/pets/errors/
├── PetNameTakenError.ts
├── PetNotFoundError.ts
└── index.ts                 # barril: único punto de import
```

```ts
// features/pets/errors/PetNameTakenError.ts
import { ConflictError } from "../../../core/http/errors/index.js";

export class PetNameTakenError extends ConflictError {
    constructor(name: string) {
        super(`Ya existe una mascota llamada "${name}"`, {
            code: "PET_NAME_TAKEN",
            details: { name },
        });
    }
}
```

```ts
// features/pets/errors/index.ts
export { PetNameTakenError } from "./PetNameTakenError.js";
export { PetNotFoundError } from "./PetNotFoundError.js";
```

Reglas:

- Se importa **siempre desde el barril**: `import { PetNotFoundError } from "../errors/index.js"`.
- **Prohibido el archivo agregado** (`errors.ts` con varias clases dentro). Si existe uno, se parte en `errors/` y se borran las referencias viejas.
- Nombre del archivo = nombre de la clase. Si una clase deja de usarse, se **borra el archivo**.
- El prefijo va por sujeto, no por capa: `UserNotFoundError`, `AccountAlreadyExistsError`, `ApprovalPendingError`.
- **Excepción**: `core/http/errors/AppError.ts` conserva la jerarquía base (la clase `AppError` y sus subclases HTTP) junta, porque se leen como una familia. Lo que se parte es el error *de negocio*, no la base.
- **`core/db/errors.ts` no se parte**: no son clases, son helpers (`isDuplicateEntryError`, `isDatabaseUnavailableError`). Se queda como módulo de funciones.

Reglas:

- Un error **esperado** (4xx) es `isOperational` por defecto → se registra en una línea, sin stack.
- Un `500` no se lanza nunca por reglas de negocio; si llega, es un bug.
- Manda `details` con datos accionables (`slug`, `toolIds`, issues), no con mensajes largos.
- No inventes un `code` nuevo si ya existe uno equivalente.

### Códigos ya usados

`ROUTE_NOT_FOUND`, `VALIDATION_ERROR`, `INVALID_JSON`, `UNKNOWN_TOOL`,
`INVALID_SUBAGENT_NAME`, `SUBAGENT_SLUG_CONFLICT`, `SUBAGENT_LIMIT_REACHED`,
`LLM_NOT_CONFIGURED`, `LLM_UNSUPPORTED_PROVIDER`, `LLM_UNAVAILABLE`,
`LLM_EMPTY_RESPONSE`, `DATABASE_UNAVAILABLE`, `INTERNAL_ERROR`.

---

## 5. `ApiResponse` — sobre de todas las respuestas

Archivo: `src/core/http/ApiResponse.ts`. **No lo dupliques ni crees otro.**

### Éxito

```ts
ApiResponse.ok(res, data, "Mensaje");            // 200
ApiResponse.created(res, data, "Mensaje");       // 201
```

```json
{ "code": 200, "data": { ... }, "msg": "Mensaje" }
```

### Error

Solo lo usa el `errorHandler`. Un controller **no** llama a `ApiResponse.error`.

```ts
ApiResponse.error(res, "Mensaje", statusCode, { errorCode, details });
```

```json
{
  "code": 409,
  "data": null,
  "msg": "Ya existe un subagente con el identificador \"riesgo\"",
  "error": { "code": "SUBAGENT_SLUG_CONFLICT", "details": { "slug": "riesgo" } }
}
```

Reglas:
- `data` es **siempre `null`** en errores; los detalles van en `error.details`.
- `code` (raíz) = status HTTP. `error.code` = código de negocio estable.
- `msg` va en español y es apto para mostrar al usuario final.

---

## 6. Crear una tool (herramienta del LLM)

Las tools viven **solo** en `src/core/tools/`. Nunca en `features/`.

### 6.1 Generador (úsalo, no escribas las 2 archivos a mano)

```bash
npm run create:tool -- sendTransfer \
  --category movimientos \
  --display "Enviar transferencia" \
  --description "Envía dinero a un contacto. Úsala solo si el usuario confirma monto y destinatario."
```

Genera:

```
src/core/tools/sendTransfer/
├── schema.ts    # schema Zod de entrada
└── index.ts     # clase con @Tool (registro automático)
```

y agrega el `import` ordenado dentro del bloque `TOOLS:INICIO`/`TOOLS:FIN` de `core/tools/index.ts`. **No edites ese bloque a mano.**

Categorías válidas: `portafolio`, `mercado`, `movimientos`, `riesgo`.

### 6.2 Contrato de los dos archivos

```ts
// schema.ts — solo el schema
export const sendTransferSchema = z.object({
    amount: z.number().positive().describe("Monto a enviar"),
    contact: z.string().min(1).describe("Alias del destinatario"),
});
export type SendTransferInput = z.infer<typeof sendTransferSchema>;
```

```ts
// index.ts — lógica + registro
@Tool({
    id: "send_transfer",
    displayName: "Enviar transferencia",
    description: "Envía dinero a un contacto confirmado.",
    category: "movimientos",
    schema: sendTransferSchema,
})
export class SendTransferTool {
    public async execute(input: SendTransferInput): Promise<string> {
        return JSON.stringify({ ok: true, transferId: "..." });
    }
}
```

Reglas no negociables:

- `execute` devuelve **siempre un `string`** (normalmente `JSON.stringify` de un objeto). Sin `Date` ni clases: serializa.
- `id` en `snake_case`; es a la vez el id del catálogo y el `name` que ve el LLM.
- La clase debe poder construirse **sin argumentos** y tener método `execute`.
- `.describe()` en cada campo del schema es la documentación que lee el LLM. Sin `.describe()`, el modelo adivina.
- Prohibido `emoji` (se quitó del contrato).
- Prohibido llamar a `registerTool` a mano: el decorador `@Tool` ya lo hace.
- Prohibido usar nombres reservados: `task`, `general-purpose`, `ls`, `read_file`,
  `write_file`, `edit_file`, `delete`, `glob`, `grep`, `execute`,
  `start_async_task`, `check_async_task`, `update_async_task`, `cancel_async_task`.
- Datos mock mientras no haya fuente real: van en `core/tools/fixtures/`, y cada
  generador lleva el comentario `⚠️ PUNTO DE CONEXIÓN A DATOS REALES`.

---

## 7. Base de datos

```
core/db/
├── index.ts        # API pública: getDb, closeDatabase, withTransaction, isDuplicateEntryError, schema
├── client.ts       # pool mysql2 + drizzle (lazy, sesión en UTC)
├── schema/         # una tabla por archivo + barril
├── errors.ts       # códigos del driver -> helpers
├── health.ts       # ping para /api/health
├── transaction.ts  # withTransaction(fn)
└── seeds/          # datos demo (CLI)
```

Reglas:

- **Solo** `import { getDb } from ".../core/db/index.js"`. Nunca importes `client.ts` ni `schema/` desde fuera de `core/db`.
- Una tabla nueva: `core/db/schema/<tabla>.ts` + exportarla en `schema/index.ts` y en `db/index.ts`.
- Migraciones: `npm run db:generate` y luego `npm run db:migrate`. El SQL se versiona en `drizzle/`. En el hackatón puedes usar `npm run db:push`.
- El repositorio **vive en el feature**, dentro de su propia carpeta `repositories/`:

```
features/<x>/repositories/
├── <Nombre>Repository.ts            # interfaz (contrato)
├── Drizzle<Nombre>Repository.ts     # implementación MySQL
├── InMemory<Nombre>Repository.ts    # opcional, para demo/tests
└── index.ts                         # barril: interfaz + implementaciones
```

  - Se importa **desde el barril**: `import type { XRepository } from "../repositories/index.js"`.
  - La **instancia única** (el singleton con el `PERSISTENCE=...`) vive en `features/<x>/index.ts`, no en `repositories/`.
  - Un archivo por repositorio, con el nombre del símbolo en PascalCase. Prohibido un `x.repository.ts` suelto en la raíz del feature.
- Toda consulta filtra por `userId`. No existe `findById(id)` sin `userId`: es la defensa contra IDOR.
- `created_at` va en `datetime(3)` y la sesión se fija en UTC. **Nunca** `timestamp` (topa en 2038).
- Columnas indexables: `varchar(n)`, nunca `text` (MySQL no indexa `text` sin prefijo).

---

## 8. LLM

`src/core/llm/` es la **única** puerta para obtener un modelo:

```ts
import { getChatModel } from "../../core/llm/index.js";

const model = getChatModel();                 // proveedor y modelo por defecto
const otro  = getChatModel("gemini-2.0-flash", "gemini");
```

- Prohibido instanciar `ChatOpenAI` / `ChatGoogleGenerativeAI` fuera de `providers/`.
- Agregar proveedor: `providers/<x>Provider.ts` + una línea en `registry.ts` + el id en el tipo `AiProvider` de `metaconfig`.
- Los defaults de modelo y base URL viven en el provider, **no** en `metaconfig`.
- Sin API key se lanza `LlmConfigurationError` → `503 LLM_NOT_CONFIGURED`. El servidor debe arrancar igual.

---

## 9. Configuración y comandos

Todo `.env` se lee **solo** en `core/metaconfig/index.ts`. Prohibido `process.env.X` fuera de ahí (excepción: los providers de LLM, que resuelven su propia credencial).

```bash
npm run dev            # tsx watch
npm run build          # tsc -> dist/
npm start              # node dist/index.js
npm run create:tool -- <nombre>
npm run db:create · db:generate · db:push · db:migrate · db:seed · db:setup
```

---

## 10. Reglas anti-código-basura (obligatorias)

Un archivo existe porque **alguien lo importa**. Si no, no se crea.

### Prohibido

1. **Archivos placeholder**: vacíos, `export {}`, `// TODO` sin dueño, `//export barril`.
2. **Barrels innecesarios**: `index.ts` solo si es la API pública de un módulo (`core/db`, `core/tools`, `core/llm`, `core/http/errors`). No hagas `index.ts` dentro de `services/` o `dto/`. **Excepción obligatoria**: `types/index.ts` (§3.7).
3. **Helpers de un solo uso**: si una función tiene un consumidor, no la extraigas a `utils/`.
4. **Abstracciones especulativas**: sin factories, strategies, interfaces ni capas "por si acaso". La interfaz de repositorio existe porque ya hay **dos** implementaciones.
5. **Duplicar**: `ApiResponse`, el formato de issues de Zod, el mapeo de errores a HTTP, la lectura de `.env`, la creación de modelos LLM y el pool de MySQL ya existen. Imports, no copias.
6. **`try/catch` en controllers** y **`instanceof`** fuera de `errorHandler`.
7. **`any`**, `as` injustificado y `@ts-ignore`. Si necesitas un cast, coméntalo.
8. **Código muerto**: campos, params, exports o DTOs que nadie usa. (`noUnusedLocals` está apagado: la disciplina es tuya.)
9. **Dependencias nuevas** sin justificarlas y sin preguntar.
10. **Comentarios que repiten el código** (`// devuelve el saldo`). Solo comenta el **por qué**, las decisiones y las trampas.
11. **`console.log`** de depuración. Logging solo en `errorHandler` y en el arranque/shutdown del servidor.
12. **Rutas, tablas o endpoints no pedidos**. No "de paso" agregues un CRUD completo.

### Obligatorio

1. Imports relativos con `.js`.
2. Type-only imports con `import type` (el proyecto usa `verbatimModuleSyntax`).
3. `readonly` en campos de DTOs e interfaces.
4. Errores de negocio como clases que extienden las de `core/http/errors`.
5. `userId` propagado explícitamente desde el controller hasta el repositorio.
6. Comentario `⚠️ PUNTO DE CONEXIÓN A ...` donde haya mock que luego se reemplaza.
7. **Un `interface`/`type` de dominio por archivo** dentro de `types/`, con barril `index.ts` (§3.7).
8. **Una clase de error por archivo** dentro de `errors/`, con barril `index.ts` (§4). Nunca un `errors.ts` con varias clases.
9. **Un repositorio por archivo** dentro de `repositories/`, con barril `index.ts` (§7). El singleton se queda en `features/<x>/index.ts`.
10. **Un DTO de respuesta por archivo** dentro de `dto/`, con barril `index.ts` (§3.6). Los schemas Zod sí se agrupan por endpoint en `<nombre>.request.dto.ts`.
11. **Un prompt (o un builder de prompt) por archivo** dentro de `prompts/`, con barril `index.ts` (§3.1).

---

## 11. Definition of Done

Antes de decir "listo":

- [ ] `npx tsc --noEmit` sin errores.
- [ ] `npm run build` sin errores.
- [ ] El endpoint se probó con `curl` real y devuelve el sobre correcto.
- [ ] Probaste al menos un camino de error (400/404/409) y el `error.code` es el esperado.
- [ ] `grep` sin referencias al código que reemplazaste.
- [ ] Sin archivos nuevos que nadie importe.
- [ ] Si tocaste el schema: migración generada y aplicada, y `GET /api/health` en `ok`.
- [ ] Si agregaste o cambiaste un endpoint: actualizaste `src/core/docs/openapi.ts` (se publica en `GET /api/docs`).

---

## 12. Checklist rápido por tarea

**Nuevo endpoint**
1. `dto` (Zod + DTO respuesta) → 2. si hay entidad propia, `types/` con un archivo por tipo + barril → 3. `mapper` → 4. `service` → 5. `controller` → 6. `routes` → 7. registrar en `ApiRouter` → 8. actualizar `core/docs/openapi.ts` → 9. `curl`.

**Nueva tool**
1. `npm run create:tool -- <nombre> --category <cat> --description "..."` → 2. llenar `schema.ts` con `.describe()` → 3. implementar `execute` devolviendo string → 4. `npm run build` → 5. verificar en `GET /api/agents/tools`.

**Nueva tabla**
1. `core/db/schema/<tabla>.ts` → 2. exportar en `schema/index.ts` y `db/index.ts` → 3. `npm run db:generate` → 4. `npm run db:migrate` → 5. `types/` de la entidad → 6. `repositories/<Entidad>Repository.ts` (interfaz) → 7. `repositories/Drizzle<Entidad>Repository.ts` → 8. singleton en `features/<x>/index.ts`.

**Nuevo feature**
1. Crear `features/<x>/` copiando el layout de `agents/` → 2. `XController` + `XRoutes` → 3. registrar en `ApiRouter` → 4. si necesita errores, `features/<x>/errors.ts` extendiendo los de core.
