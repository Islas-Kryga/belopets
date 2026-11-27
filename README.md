# Belopets

Tu dinero, cuidado por mascotas-agente.

Belopets es un agente general, **Belo Bot**, que orquesta subagentes especializados —los **Belopets**— que el usuario elige por cards. Cada pet es experto en una sola operación financiera y trabaja solo dentro de las reglas que la persona define.

Reto **Banca agéntica** · Hackathon 30X Makers 2026 · Equipo **Sirio Code**

## Los 3 Belopets

- **Piggie** — Ahorro y rendimiento. Ahorra por ti con reglas y pone ese ahorro a generar rendimiento.
- **Spike** — Protege tu presupuesto. Vigila suscripciones y compras: detecta lo que no usas y frena lo que rompe tu presupuesto.
- **Taxie** — Contador freelancer. Cuando te pagan, separa impuestos y emergencias en cajitas y deja el resto libre.

## Los 3 candados

1. **Reglas claras** — límites y presupuesto definidos por el usuario.
2. **Aprobación humana** — ningún pet mueve dinero solo: propone, explica y espera el sí.
3. **Explicación simple** — cada movimiento dice qué hizo, por qué y cuánto, en lenguaje simple.

## Demo (60 segundos)

Llega un pago de $500 USDC → Taxie separa el 15% de impuestos → Piggie mueve $100 a rendimiento → Spike detecta una suscripción cobrada dos veces → cierre con el botón **Pausar todos**.

## Estado

En construcción. El desarrollo empieza después del kickoff (vie 27 nov, 16:00 hora México). La demo corre sobre datos simulados y un MCP de Belo simulado y etiquetado como tal: no existe una API/MCP pública de Belo.

## Estructura planeada

```
belopets/
├── backend/        # FastAPI + Belo Bot (orquestador) + pets + motor de reglas
├── frontend/       # React: cards de pets, reglas, tarjeta de aprobación, historial, cajitas
├── README.md
└── demo-video.mp4  # video de 3 minutos
```

## Equipo Sirio Code

- Julio Cesar Islas Espino — Backend + agentes
- Carlos Mario Ruiz Pinacho — Frontend
- Adriano Fabrizio Saavedra Guerra — Producto y Pitch
- Luis Eduardo Ascanio Jimenez — Fullstack y móvil
- Josias Santiago Segura Villamarin — Full stack con IA

Belotags: Julio y Luis listos; faltan Adriano y Carlos.
