# Galaxy AI Assistant — Phase 1

## Scope

Phase 1 adds a server-side foundation for the future fragrance advisor. It does not add a customer-facing chat widget, support workflows, account management, SEO automation, security automation, or scheduled daily recommendations. Those belong to later phases.

## Endpoint

- Method: POST
- Path: /api/assistant/chat
- Content-Type: application/json
- Request body:

\`\`\`json
{
  "messages": [
    { "role": "user", "content": "دنبال یک عطر چوبی و تلخ هستم." }
  ]
}
\`\`\`

- Successful response:

\`\`\`json
{
  "reply": "..."
}
\`\`\`

Only user and assistant messages are accepted. The last message must be from the user. Conversation history is not persisted by this endpoint. Messages and the public product catalog are transmitted to Vercel AI Gateway and the selected model provider to generate a response. Gateway/provider processing and retention are governed by their applicable terms and settings; review those before public launch.

## Live product data

The endpoint reads only the public catalog tables through the Supabase anon key and the existing public Row Level Security policies:

- products
- store_settings.base_price_per_ml
- categories
- product_categories

No service-role key is used. No database schema, policy, or data is changed.

Only products with positive total stock are supplied to the model. The fixed store volumes are 10, 20, 30, 40, 50, and 100 ml. Price and discount calculations follow the existing storefront rules. The model is instructed not to invent product details, prices, discounts, or stock.

## AI Gateway configuration

The endpoint uses the Vercel AI Gateway OpenAI-compatible Chat Completions endpoint.

- AI_GATEWAY_API_KEY: optional when Vercel OIDC is available; keep it server-only.
- VERCEL_OIDC_TOKEN: supplied automatically to supported Vercel deployments; do not copy it into source code.
- AI_GATEWAY_MODEL: optional model override. Default: openai/gpt-5.6-luna.

For local development, use a linked Vercel project and refresh local environment configuration with the Vercel CLI, or configure an AI Gateway API key in an uncommitted local environment file. Never paste secrets into chat or commit them.

## Request protections

- Same-origin Origin validation when the browser sends an Origin header.
- JSON body size limit of 12 KB.
- At most 12 messages, 1,200 characters per message, and 5,000 total history characters.
- Best-effort in-memory limit of 8 requests per IP per minute per serverless instance.
- 25-second upstream timeout.
- No-store response and request caching.
- Provider errors are translated to safe user-facing messages; secrets and raw upstream errors are not returned.
- No customer messages are persisted.

The in-memory limit is not a substitute for a shared rate limiter or Vercel Firewall rules. Serverless instances do not share memory. Before public launch, configure an edge-level rate limit for this endpoint.

## Verification checklist

1. Confirm AI Gateway is enabled for the Vercel project and OIDC is available, or configure AI_GATEWAY_API_KEY securely.
2. Confirm AI_GATEWAY_MODEL is available in the live Gateway model catalog if overriding the default.
3. Deploy a Preview build and test with a product known to exist and be in stock.
4. Test malformed JSON, oversized payload, invalid message roles, cross-origin requests, rate limiting, missing AI credentials, and upstream timeout.
5. Confirm the assistant never suggests a product or volume absent from the live catalog.
6. Do not merge to Production until Preview tests pass.
