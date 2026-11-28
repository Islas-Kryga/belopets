# Belopets · web

Panel web de Belopets (Next.js + Tailwind + shadcn/ui). Usa datos simulados hasta que el backend esté listo.

## Cómo correrlo

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
```

## Conectar el backend (FastAPI)

Crea `frontend/.env.local` con:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Sin esa variable, la app responde con el mock en memoria de `core/mock-data.ts`. El mock usa las mismas rutas y la misma forma de JSON que tendrá la API: `/pets`, `/rules`, `/proposals`, `/movements`, `/boxes`, `/subscriptions`, `/pause-all` y `/simulate/income`.

## Estructura

- `design-system/`: tokens de color, tipografía y movimiento. La documentación está en `docs/design-system/`.
- `components/common/`: componentes compartidos. Se importan siempre desde `@/components/common`.
- `components/ui/`: primitivas de shadcn.
- `core/`: tipos, API, mock, hooks, providers y layout.
- `features/`: una carpeta por funcionalidad (home, approvals, history, pets, settings, belo-bot).
- `app/`: las rutas, que solo arman las páginas.

Las reglas y el reparto de features están en `docs/frontend-arquitectura.md`.
