# MCP real de Belo — cómo ir en vivo

El backend ya trae el adaptador (`src/core/mcp/belo-mcp.ts`): lista las
herramientas del MCP de Belo y las registra en el catálogo central con el
prefijo `belo_`. Sin token, arranca en modo simulado con las 7 herramientas
locales y el demo no se rompe.

## El MCP

- URL: `https://b2b.belo.app/mcp` — transporte HTTP, autenticación OAuth, **sin
  client ID ni secret**.
- Capacidades: saldos, direcciones de depósito, movimientos, contactos y
  alcancías; transferir por belotag/correo, CVU/CBU/alias o dirección crypto;
  convertir moneda; retirar por Pix.
- **Aprobación en 2 pasos:** cada movimiento de dinero pide cotización y el
  usuario la aprueba con un link de Belo + código por correo. **Sin
  aprobación NADA se ejecuta.** El link de aprobación vence en 15 minutos.
- **Acceso concedido a Julio** (correo de hackathones@30x.com, 28 nov 08:50,
  a juliocesar.islas3@gmail.com). Ana no puede registrarse (menor de edad) y
  Fabrizio tampoco puede registrarse en Belo: **el login lo tiene que hacer
  Julio (o Luis, con la cuenta de Julio delante).**

## Ir en vivo en 3 pasos

1. **Login OAuth.** En una terminal con Claude Code:
   `claude mcp add --transport http belo https://b2b.belo.app/mcp`
   Inicia sesión con Google (**juliocesar.islas3@gmail.com**) o con el código
   por correo, y acepta los permisos que Belo muestra.
2. **Saca el token de acceso** que guardó el cliente MCP (en la configuración
   del cliente que hizo el login, p. ej. `~/.claude.json`) y pégalo en el
   `.env` del backend como `BELO_MCP_TOKEN`. **Nunca lo subas al repo ni lo
   pegues en el grupo de WhatsApp.**
3. **Actívalo:** en el mismo `.env`, `BELO_MCP_MODE=conectado`, y reinicia
   con `npm run dev`. Al arrancar verás
   `[belo-mcp] Conectado: N herramientas del MCP de Belo (...)`.
   Si ves `[belo-mcp] Modo simulado`, el token falta o no sirve.

## Reglas que el adaptador ya aplica

- Cada herramienta del MCP entra como `belo_<nombre>` (sin choques con las
  locales) y con su descripción original, para que el LLM la use igual.
- **Lo que mueve dinero pide aprobación siempre** (transferir, enviar,
  convertir, retirar, pagar): el grafo se pausa antes de ejecutarlo, igual que
  con las tools locales. Es el candado 1 del proyecto.
- Si el MCP no responde o el token expiró, el backend **no se cae**: avisa y
  sigue en simulado. Si el token expiró, repite el paso 1 y pega el nuevo.

## Lo que falta para el demo en vivo (no es de este adaptador)

- **MySQL arriba + migraciones + seed** (`npm run db:setup`) y verificar que
  el backend arranca. Sin base, el arranque depende de `PERSISTENCE=memory`.
- **Las rutas que el frontend espera** (`/pets`, `/rules`, `/proposals`,
  `/boxes`, `/subscriptions`, `/settings`, `/pause-all`, `/status`,
  `/simulate/income`, `/wallet`, `/movements`, `/tools`, `/custom-pets`):
  hoy el backend monta `/agents`, `/accounts`, `/transactions`, `/users`,
  `/welcome`, `/health`, `/docs`. El frontend habla con el backend solo si
  tiene `NEXT_PUBLIC_API_URL` apuntando a él.
