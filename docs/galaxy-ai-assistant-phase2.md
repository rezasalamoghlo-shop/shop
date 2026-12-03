# Galaxy AI Assistant — Phase 2

## Customer fragrance advisor

- Adds a customer-facing fragrance advisor section on the existing homepage.
- The existing special-order / human support conversation is preserved and relabeled as a special-order workflow.
- The homepage fragrance-advisor feature card links to the new advisor section.

## Recommendation accuracy

The API now sends the model the live catalog with:
- Exact product IDs and names
- Full product descriptions and the structured \`fragrance_profile\` JSON field
- Product image URLs
- Active category names
- Current stock and only the fixed sale volumes (10, 20, 30, 40, 50, 100 ml)
- Server-computed list prices, discounts, and final prices

The model must return JSON containing \`reply\` and \`recommended_product_ids\`. The server validates every returned ID against the current catalog and builds recommendation cards itself. Product names, images, prices, volumes, stock, and links are never copied from model-generated text.

If the model returns an unknown product ID, it is discarded. Products without stock or without a saleable volume cannot be shown as recommendations. The assistant is instructed to ask one clarifying question instead of guessing when the recorded product data does not support a reliable match.

## Data and privacy

- Reads public catalog data through Supabase anon key and existing RLS.
- Does not use service-role credentials.
- Does not write to Supabase or persist conversations.
- Chat history remains in browser memory only for the current page session.
- The conversation and public product catalog are sent to Vercel AI Gateway and the configured model provider for response generation. Provider processing and retention are governed by applicable terms and settings.

## Not included

- Daily signature fragrance scheduler/editor
- Customer account access or support case handling
- Security monitoring automation
- SEO reporting and automated SEO changes
- Cart/order actions from the AI advisor

Those remain future phases.
