# Galaxy AI Assistant — Phase 4: Security Monitoring Baseline

## Implemented

- Adds `lib/security-monitor.ts` for structured, privacy-minimized security events.
- Events include event name, severity, route, HTTP method, timestamp, Vercel request ID when present, and a one-way truncated SHA-256 client fingerprint.
- Request bodies, passwords, phone numbers, addresses, authorization headers, cookies, and tokens are never written to these security events.
- Adds best-effort per-function-instance rate limits to admin login (6 attempts / 15 minutes), customer login (12 / 15 minutes), and order creation (12 / minute).
- Logs failed admin/customer authentication attempts, rejected cross-origin order creation, oversized order payloads, suspicious order validation patterns, assistant cross-origin requests, assistant rate-limit hits, and oversized assistant payloads.
- Adds origin validation and a 32 KB request-body limit to order creation.
- Existing assistant request validation, order validation, admin authentication, Supabase RLS, and server-only service-role usage remain in place.

## Important operational limits

- The in-memory limiter is per serverless function instance. It is a useful local abuse brake, not a globally consistent distributed rate limiter. It can reset on cold starts and counters are not shared across instances.
- Structured events are emitted to Vercel server logs. This code does not claim to send email/SMS/push notifications and does not create durable security-event storage.
- Production-wide WAF rate limits and deny/challenge rules are intentionally not published by this change. Vercel Firewall rules must be staged in log mode, reviewed against real traffic (including Googlebot and checkout), tested in Preview, and explicitly published by an administrator.
- No IP is automatically blocked by application code. No account is automatically suspended. No orders are automatically cancelled as a security reaction.

## Out of scope / not changed

- No Supabase schema, RLS policy, function, or storage changes.
- No new secrets, environment variables, dependencies, or tables.
- No changes to DNS, canonical domain, Google Search Console verification, admin credentials, or Production deployment.
- No guarantee of absolute immunity from compromise.

## Verification still required

- Preview build and route-level tests are pending.
- Review Vercel function logs for the `galaxy_security_event` type after Preview testing.
- Review Vercel Firewall traffic before staging any production rate-limit or deny rules.
