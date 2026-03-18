# Sprint 3 — Performance/Optimization Notes

## Implemented

1. Route-level code splitting
- `src/main.tsx` now lazy-loads page modules via `React.lazy` + `Suspense` fallback.
- Result: initial JS payload reduced; route chunks load on demand.

2. Build chunk strategy (Vite)
- `vite.config.ts` updated with manual chunks:
  - `react-vendor`
  - `router`
- Keeps core framework code cached more effectively between navigations.

3. Per-route loading UX
- Added consistent page loading fallback card (`Sayfa yükleniyor…`) while route chunks are fetched.

4. SEO/metadata groundwork from previous sprint remains active
- Dynamic titles/descriptions/canonical/OG/Twitter via `useSeo`.

## Build outcome (current)
- Entry JS (`assets/index-*.js`) reduced to a much smaller bootstrap chunk.
- Pages are split into dedicated chunks (HomePage, CaptionsPage, ArchivePage, DayPage, LoginPage, RegisterPage).

## Next possible optimization steps (optional)
- Replace SVG favicon with app-specific favicon set + social preview image.
- Add real production domain to sitemap/robots.
- Introduce image compression pipeline if media-heavy content is added.
- Run Lighthouse CI baseline and set performance budgets.
