# Belopets

Tu dinero, cuidado por mascotas-agente.

Belopets es un agente general, **Belo Bot**, que orquesta subagentes especializados —los **Belopets**— que el usuario elige por cards. Cada pet es experto en una sola operación financiera y trabaja solo dentro de las reglas que la persona define.

Reto **Banca agéntica** · Hackathon 30X Makers 2026 · Equipo **Sirio Code**

## Los Belopets

- **Piggie** — Ahorro y rendimiento. Ahorra por ti con reglas y pone ese ahorro a generar rendimiento.
- **Spike** — Protege tu presupuesto. Vigila suscripciones y compras: detecta lo que no usas y frena lo que rompe tu presupuesto.
- **Taxie** — Contador freelancer. Cuando te pagan, separa impuestos y emergencias en cajitas y deja el resto libre.
- **Pulpi** — Contabilidad. Organiza movimientos y resúmenes contables; solo lectura, no mueve dinero.
- **Auditor** — Revisa todo. Siempre activo: revisa cada propuesta antes de que llegue al usuario.

## Los 3 candados

1. **Reglas claras** — límites y presupuesto definidos por el usuario.
2. **Aprobación humana** — ningún pet mueve dinero solo: propone, explica y espera el sí.
3. **Explicación simple** — cada movimiento dice qué hizo, por qué y cuánto, en lenguaje simple.

## Demo (60 segundos)

Llega un pago de $500 USDC → Taxie separa el 15% de impuestos → Piggie mueve $100 a rendimiento → Spike detecta una suscripción cobrada dos veces → cierre con el botón **Pausar todos**.

## Estado

En main ya está todo junto: las 14 funciones del frontend, el adaptador MCP de Belo, el puente del frontend, referidos, reto diario, misiones, reporte por WhatsApp y alerta de tipo de cambio. El MCP de Belo está **conectado en vivo** (15 herramientas reales); el token va en `backend/.env` y dura 1 hora (se renueva con el refresh token, ver `backend/MCP-BELO.md`).

## Cómo correrlo

Requisitos: Node.js 20+ y Git.

**Solo el frontend (datos simulados, sin backend):**

```bash
cd frontend
npm install
npm run dev
```

Abre http://localhost:3000 — todo funciona con datos de prueba, no necesitas nada más.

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
NEXT_PUBLIC_API_URL=http://localhost:5000 npm run dev
```

## Estructura planeada

```
belopets/
├── backend/        # Node/Express + TypeScript + LangGraph: Belo Bot (orquestador) + pets + motor de reglas
├── frontend/       # Next.js + PWA: cards de pets, reglas, tarjeta de aprobación, historial, cajitas, chat
├── DESIGN.md       # Design system (formato design.md de Google Labs)
├── README.md
└── demo-video.mp4  # video de 3 minutos
```

## Equipo Sirio Code

- Julio Cesar Islas Espino — Coordinación, repo y Frontend
- Luis Eduardo Ascanio Jimenez — Frontend y Backend
- Josias Santiago Segura Villamarin — Backend
- Adriano Fabrizio Saavedra Guerra — Negocio y Pitch
- Carlos Mario Ruiz Pinacho — salió del equipo el 28 nov

Belotags: Julio y Luis listos; faltan Adriano y Josias.
