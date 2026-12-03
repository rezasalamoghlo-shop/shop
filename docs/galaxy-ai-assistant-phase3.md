# Galaxy AI Assistant — Phase 3

## Daily signature fragrance

- Adds a dedicated daily recommendation card to the existing homepage section «رایحه، امضای شماست».
- The recommendation is selected deterministically from the eligible catalog using the Tehran calendar date, so every visitor sees the same fragrance during a given local day.
- Candidate products must have positive total stock and at least one active, in-stock fixed-volume row in `product_sizes` (10, 20, 30, 40, 50, or 100 ml). The public Supabase policies are respected; only active size rows are selectable.
- The API reads through the Supabase anon key and does not write to the database or use service-role credentials.
- The card shows the product image, exact fragrance facts parsed from the saved description, available volumes, and a store link.
- The usage occasion is explicitly editorial guidance derived from the recorded fragrance family and season. Notes, gender, season, longevity, and projection are shown only when present in the product record.
- If no eligible product exists, the card displays an empty state instead of inventing a recommendation.

## Stability and privacy

- No cron job, new table, migration, package, environment variable, or admin credential is required.
- The date-based selection is stable for the Tehran calendar day and rotates across the eligible products.
- Responses are not cached so inventory and active size changes take effect immediately.
- No customer information or chat history is collected.
