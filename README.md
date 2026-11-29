# 🐾 Belopets

**Tu dinero, cuidado por mascotas-agente.**

> Belo Bot orquesta subagentes especializados —los **Belopets**— que el usuario elige por cards.
> Cada pet es experto en **una sola operación financiera** y trabaja solo dentro de las reglas
> que la persona define. Nada se mueve sin tu sí.

[![Hackathon 30X Makers 2026](https://img.shields.io/badge/Hackathon-30X%20Makers%202026-5D18D1)](https://hackathon.30x.com)
[![Reto](https://img.shields.io/badge/Reto-Banca%20ag%C3%A9ntica%20%28Belo%29-0E7A55)](https://hackathon.30x.com)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2016-black)](./frontend)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)](./frontend)
[![MCP de Belo](https://img.shields.io/badge/MCP%20de%20Belo-Conectado%20en%20vivo-0E7A55)](./backend/MCP-BELO.md)
[![PWA](https://img.shields.io/badge/PWA-S%C3%AD-75F5C1)](./frontend/public/manifest.json)

Reto **Banca agéntica** · Hackathon 30X Makers 2026 · Equipo **Sirio Code**

---

## El demo en 60 segundos

Llega un pago de **$500** → **Taxie** separa el 15% de impuestos → **Piggie** mueve $100 a
rendimiento → **Spike** detecta una suscripción cobrada dos veces → cierras con el botón
**Pausar todos**. Todo con tu aprobación antes de mover un peso.

## Los Belopets

| Pet | Hace | No hace |
| --- | --- | --- |
| 🐷 **Piggie** — Ahorro y rendimiento | Ahorra por ti con reglas y pone ese ahorro a generar rendimiento (MEXt 4.50%) | Nunca mueve más de tu tope por movimiento |
| 🐶 **Spike** — Protege tu presupuesto | Vigila suscripciones y compras: detecta lo que no usas y frena lo que rompe tu presupuesto | Nunca cancela nada sin tu sí |
| 🐱 **Taxie** — Contador freelancer | Cuando te pagan, separa impuestos (15%) y deja el resto libre | Nunca toca tu dinero libre |
| 🐙 **Pulpi** — Contabilidad | Organiza movimientos y resúmenes contables | Solo lectura: no mueve dinero |
| 🦉 **Auditor** — Revisa todo | Revisa cada propuesta antes de que llegue al usuario | Siempre activo, no se puede apagar |

Y **Pulpi**, el Belo Bot que orquesta a todos y te habla en el chat.

## Los 3 candados

1. **Reglas claras** — límites y presupuesto definidos por ti.
2. **Aprobación humana** — ningún pet mueve dinero solo: propone, explica y espera tu sí.
   Este candado **no se puede apagar**.
3. **Explicación simple** — cada movimiento dice qué hizo, por qué y cuánto, en lenguaje simple.

## Lo que ya está

- **Inicio simple** — racha quincenal, Tu dinero, acciones y Por aprobar, sin saturar.
- **Flujo guiado** — Empezar: cuéntale a Pulpi, tus pets se encargan, revisa y aprueba.
- **Chat con Pulpi** — la propuesta se ve y se aprueba sin salir del chat.
- **Debate mensual** — al final del mes los pets debaten tus números y te dan el reporte.
- **Retención** — reto diario, misiones con XP, referidos (tú ganas USDT 3, tu amigo USDT 5),
  racha quincenal y reporte por WhatsApp (solo el resumen; el debate se queda en la app).
- **Alertas** — tipo de cambio (avísame si 1 USD₮ baja de tu umbral) y próximos cobros.
- **Cajitas** — tu plata separada por destino, con depósito automático.
- **MCP de Belo en vivo** — 15 herramientas reales del MCP (saldos, movimientos, contactos,
  alcancías, transferencias con tu aprobación). Ver [`backend/MCP-BELO.md`](./backend/MCP-BELO.md).

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | Next.js 16 + React 19 + TypeScript + Tailwind 4 + shadcn/ui + PWA |
| Backend | Node.js + Express 5 + TypeScript + LangGraph (human-in-the-loop) |
| Agente | LangChain + MCP de Belo (`@langchain/mcp-adapters`) |
| Datos del demo | Simulados y declarados como tales; el MCP real es opt-in con tu token |

## Cómo correrlo

Requisitos: Node.js 20+ y Git.

**Solo el frontend (datos simulados, sin backend):**

```bash
cd frontend
npm install
npm run dev
```

Abre <http://localhost:3000> — todo funciona con datos de prueba, no necesitas nada más.

**Con el backend real (y el MCP de Belo en vivo):**

```bash
# 1. Backend: copia backend/.env.example a backend/.env y ponle tu BELO_MCP_TOKEN
#    (cómo sacarlo: backend/MCP-BELO.md). Sin token, el backend corre en modo simulado.
cd backend
npm install
npm run build
npm start          # escucha en http://localhost:5000

# 2. Frontend apuntando al backend (en otra terminal):
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:5000/api npm run dev
```

> El token del MCP dura **1 hora** y se renueva con el refresh token
> (`files/mcp-oauth/mcp_oauth_refresh.py` en el workspace del equipo).
> Nunca va a Git: vive solo en `backend/.env`.

## Estructura

```
belopets/
├── backend/        # Node/Express + TypeScript + LangGraph: Belo Bot (orquestador) + pets + motor de reglas
├── frontend/       # Next.js + PWA: pets, reglas, aprobación, historial, cajitas, chat, debate
├── DESIGN.md       # Design system (formato design.md de Google Labs)
├── index.html      # Página del proyecto (GitHub Pages)
└── README.md
```

## Equipo Sirio Code

| Integrante | Rol |
| --- | --- |
| Julio Cesar Islas Espino | Coordinación, repo y Frontend |
| Luis Eduardo Ascanio Jimenez | Frontend y Backend |
| Josias Santiago Segura Villamarin | Backend |
| Adriano Fabrizio Saavedra Guerra | Negocio y Pitch |
| Carlos Mario Ruiz Pinacho | Salió del equipo el 28 nov |

Belotags: Julio y Luis listos; faltan Adriano y Josias.
