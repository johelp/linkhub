# 🔗 LinkHub — SaaS de páginas de enlaces

Stack: **Next.js 16 · Supabase · Stripe · Mercado Pago · Vercel/Railway · Tailwind v4 · Zustand · @dnd-kit**

Guía completa de cuentas, variables de entorno, deploy, Stripe/Mercado Pago y rotación de credenciales: ver [`SETUP.md`](./SETUP.md).
Ideas y features planeadas (no construidas): ver [`ROADMAP.md`](./ROADMAP.md).

## ⚠️ Estado actual (26 dic 2026)

**PR #1 ya está mergeado a `main`** (lo que decía esta sección hasta ahora quedó obsoleto). El proyecto creció mucho desde entonces — ver `docs/CHANGELOG.md` para el historial completo (servidor MCP, API keys, dominio propio, emails con identidad propia, páginas legales, alertas/observabilidad, creación de página asistida por IA, etc.) y `docs/developers/` para la arquitectura real.

Verificado recién contra el proyecto de Supabase real (`rfgmqiuujpngemnngzmo`, `ACTIVE_HEALTHY`) con el MCP de Supabase:

| Pendiente | Estado | Por qué importa |
|---|---|---|
| Leaked Password Protection desactivada en Supabase Auth | 🟡 fácil | Un toggle (Auth → Policies) — compara contraseñas nuevas contra HaveIBeenPwned |

**No pendiente, para que no se repita el diagnóstico**: credenciales rotadas, migraciones 002–023 aplicadas y ahora todas con archivo en `supabase/migrations/` (la 023 estaba aplicada en vivo sin commitear — reconstruida y documentada el 26 dic 2026), Auth URL configuration al día, PR #1 mergeado — todo esto que decía la versión anterior de esta sección ya está resuelto.

## Planes (por tipo de bloque)

| Bloque / Feature | Free | Pro (€19/mes) |
|---|---|---|
| Link, Etiqueta de sección, Divisor | ✅ | ✅ |
| Destacado, Desplegable, Redes, Contacto, Texto, Imagen, Video, Captura de email, Cobrar (MP), Entradas a evento, Horario, Reseñas de Google, Tarjeta de sellos, Menú/Carta, FAQ, vCard, Mapa, Solicitar cita, Pedido por WhatsApp | ❌ | ✅ |
| Multiidioma | ❌ | ✅ |
| Filtros de temporada | ❌ | ✅ |
| QR personalizado | básico | ✅ |
| Dominio propio | ❌ | ✅ |
| Páginas | 1 | ∞ |

22 bloques en total (`src/lib/blocks/registry.ts` es la fuente de verdad si esta tabla queda desactualizada de nuevo) — catálogo completo visible en la home del sitio.

## Setup local

```bash
git clone https://github.com/johelp/linkhub.git && cd linkhub
npm install
cp .env.local.example .env.local   # completar con Supabase (y Stripe si vas a probar pagos)
npm run dev
```

**Supabase:** correr en orden todo lo que hay en `supabase/migrations/` en el SQL Editor.
**Auth redirect:** `http://localhost:3000/auth/callback`

## Deploy Vercel

1. Push a GitHub
2. Importar en vercel.com → agregar env vars
3. Actualizar Supabase redirect URL al dominio de producción

## Estructura clave

```
src/app/
  page.tsx              → Landing SaaS
  auth/                 → Magic link login
  dashboard/            → Panel usuario
  editor/[pageId]/      → Editor visual 3 columnas
  p/[slug]/             → Página pública (SSG + ISR)
  api/pages/            → PATCH/DELETE
  api/qr/               → Generación QR SVG + PNG
src/hooks/useEditorStore.ts → Zustand (undo/redo, bloques)
src/lib/blocks/registry.ts  → Definición de todos los bloques
src/types/index.ts          → Tipos + PLAN_LIMITS
supabase/migrations/        → Schema SQL completo
```
