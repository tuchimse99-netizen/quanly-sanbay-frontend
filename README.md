# Nova Admin Dashboard

A complete SaaS-style Admin Dashboard built with React + Vite + TypeScript + Tailwind CSS.

## Stack

- React + Vite + TypeScript (strict)
- Tailwind CSS
- React Router DOM
- Lucide React
- Recharts
- Zustand
- Axios (REST API-ready)
- Mock data in `src/data/`

## Run

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

## Routes

- `/dashboard`
- `/products`
- `/categories`
- `/orders`
- `/customers`
- `/analytics`
- `/messages`
- `/settings`

## Notes

The application is frontend-only. Zustand persists theme/layout and local CRUD state in `localStorage`. Replace the mock store actions with API calls from `src/lib/api.ts` when the backend is available.
