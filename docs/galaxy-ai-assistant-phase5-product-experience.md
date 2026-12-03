# Galaxy Perfume Store — Phase 5: Product Card and Selection UX

## Scope
- Replace the product-card 3D flip description interaction with a dedicated responsive description dialog.
- Give the dialog an accessible name, `role=dialog`, `aria-modal=true`, keyboard focus entry, focus trapping, Escape close, backdrop close, body scroll lock, and focus restoration to the invoking button.
- Preserve the existing product description exactly as stored in Supabase, including line breaks; render it as text, not HTML.
- Keep size selection driven by active server-provided storefront sizes and prices.
- When a previously selected size becomes inactive or unavailable after live catalog refresh, safely fall back to the full bottle if active, otherwise the first active size.
- Display the available unit count for the currently selected size rather than a potentially confusing total-ml stock label.
- Preserve server-side order pricing and stock validation; client values remain display/selection state only.

## Existing behavior intentionally retained
- Fixed offer sizes are supplied by the existing storefront API.
- Price per ml and discount calculation remain unchanged.
- Cart items continue to store the selected size and server checkout remains authoritative.
- No changes to product/admin schema or inventory model.

## Safety and scope boundaries
- No Supabase schema/RLS/function/storage changes.
- No new dependencies, environment variables, secrets, or admin credential changes.
- No change to canonical domain, DNS, Google Search Console verification, or Production deployment.
- No new project/repository or root structure changes.

## Verification
- Source inspection confirms the prior flip-card interaction is removed and the new dialog includes keyboard and focus handling.
- Vercel Preview build and manual keyboard/mobile interaction tests are pending.