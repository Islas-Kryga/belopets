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

En construcción. El desarrollo empieza después del kickoff (vie 27 nov, 16:00 hora México). Acceso al MCP real de Belo concedido: https://b2b.belo.app/mcp (OAuth, sin client ID/secret). La demo corre sobre datos simulados hasta conectarlo.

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
