# Puente del frontend — qué rutas ya tiene el backend

El frontend (`frontend/core/api.ts`) llama a `${NEXT_PUBLIC_API_URL}` + paths
**SIN** prefijo `/api`: `/pets`, `/proposals`, `/tools`, `/status`, etc. El
backend montaba todo bajo `/api/`, así que el front y el back no hablaban.
Este puente (`src/features/frontend-bridge/`) monta las rutas en la raíz y
devuelve el JSON crudo que el frontend espera (sin el sobre
`{code, data, msg}` de `ApiResponse`).

## Ya implementado (rama `feature/julio-backend-rutas`)

- `GET /pets` — 4 pets (Piggie, Spike, Taxie, Auditor) con los valores del mock.
- `POST /pets/:tipo/toggle` — prende/apaga (el Auditor está bloqueado).
- `GET /tools` — catálogo del registro central (las 7 locales + las `belo_*`
  del MCP cuando está conectado), mapeado a `{ id, name, description, movesMoney }`.
- `GET /proposals` — las 3 propuestas del demo: Taxie separa $75 (15% de $500),
  Piggie mueve $100 a rendimiento, Spike congela el duplicado de Música+ $9.99.
- `POST /proposals/:id/approve` — aplica el efecto en las cajas y marca aprobada.
- `POST /proposals/:id/reject` — la marca rechazada.
- `POST /proposals/:id/undo` — revierte el efecto y vuelve a pendiente.
- `GET /status` y `POST /pause-all` — `{ paused }`.

Los datos son **en memoria** y replican el mock del frontend al centavo
(pago $500, libre $500, impuestos $108, rindiendo $150). Al reiniciar el
servidor todo vuelve a su estado inicial.

## Cómo probarlo

```bash
cd backend
npm install
npm run dev   # puerto 5000
curl localhost:5000/pets
curl localhost:5000/proposals
curl -X POST localhost:5000/proposals/p-piggie/approve
```

Para que el frontend lo use: en `frontend/.env.local`,
`NEXT_PUBLIC_API_URL=http://localhost:5000` y `npm run dev`.

## Falta (siguiente paso: Luis/Josias o Claude)

- `GET /rules` + `POST /rules`
- `GET /boxes`, `GET /subscriptions`, `GET /movements`
- `GET /settings` + `PATCH /settings`
- `GET/POST/PATCH/DELETE /custom-pets`
- `POST /simulate/income`, `POST /wallet/deposit|send|convert`
- Persistencia real (MySQL) y el MCP en vivo en vez del estado en memoria.
