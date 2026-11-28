# Belopets · web

Panel web de Belopets (Next.js + Tailwind + shadcn/ui). Usa datos simulados hasta que el backend esté listo.

## Cómo correrlo

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
```

## Conectar el backend (Node/Express)

Crea `frontend/.env.local` con:

```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Sin esa variable, la app responde con el mock en memoria de `core/mock-data.ts`. El mock usa las mismas rutas y la misma forma de JSON que tendrá la API: `/pets`, `/rules`, `/proposals`, `/movements`, `/boxes`, `/subscriptions`, `/pause-all` y `/simulate/income`.

## Estructura

- `design-system/`: tokens de color, tipografía y movimiento. La documentación canónica es `DESIGN.md` en la raíz del repo.
- `components/common/`: componentes compartidos. Se importan siempre desde `@/components/common`.
- `components/ui/`: primitivas de shadcn.
- `core/`: tipos, API, mock, hooks, providers y layout.
- `features/`: una carpeta por funcionalidad (home, wallet, approvals, pets, settings, belo-bot, boxes, history).
- `app/`: las rutas, que solo arman las páginas (Cartera, Mis pets, Cajitas, Chat, Historial, Configuración).
