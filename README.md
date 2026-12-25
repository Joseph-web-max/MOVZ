# MOVZ — movie discovery and authorized media platform

This package is a starter implementation, not a fully deployed commercial streaming service.

## Included
- `index.html`: responsive MOVZ catalogue UI, search, genre filters, details, local watchlist and demo recommendation helper.
- `generator.html`: local admin/setup console and authorized media-source register.
- `supabase/schema.sql`: starter database tables and row-level security policies.
- `supabase/functions/tmdb-proxy/index.ts`: secure TMDB proxy starter.

## Run locally
Open `index.html` in a browser. The demo catalogue works without API keys.

## Connect TMDB securely
1. Create a TMDB account and request an API key/token.
2. Create a Supabase project.
3. Run `supabase/schema.sql` in the Supabase SQL editor.
4. Install the Supabase CLI and link your project.
5. Set the backend secret: `supabase secrets set TMDB_API_KEY=YOUR_TMDB_API_READ_ACCESS_TOKEN`
6. Deploy: `supabase functions deploy tmdb-proxy`
7. Call your function from the frontend, e.g. `https://PROJECT_REF.supabase.co/functions/v1/tmdb-proxy?path=trending/movie/week`.
8. Replace local demo search with backend calls and add authentication.

## Security
- Never put Supabase service-role keys, TMDB secrets or AI provider secrets in frontend files.
- The local API key field in `generator.html` is for quick private testing only.
- Before public launch, remove local key storage and route all requests through backend functions.
- Configure allowed origins, rate limits, authentication and abuse protection.
- The sample CORS wildcard must be restricted to your deployed domain for production.
- Add admin-role policies before enabling catalogue writes from an admin dashboard.

## Streaming and downloads
TMDB, OMDb and similar metadata APIs do not grant movie playback or download rights. Add only content you own, have licensed, or are explicitly allowed to redistribute. For public-domain and openly licensed works, verify the rights and any attribution/share-alike conditions for each title. Store playback URLs privately and return them only after server-side authorization checks.

## Production work still required
- Supabase Auth UI and account recovery.
- Server-backed watchlists and watch history.
- Admin role management and audit logs.
- Secure media entitlement checks and signed URLs.
- AI recommendation Edge Function with provider secret.
- Provider-specific API terms, privacy policy, terms of service and takedown process.
- Real device testing, accessibility and performance checks.
