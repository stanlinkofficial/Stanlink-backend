# STANLINK Backend

STANLINK is a WiFi management and payment platform.

## Requirements
- Node.js 20 or newer
- Existing Supabase project
- Supabase project URL and service-role key

## Setup
1. Run `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env`.
4. Run `npm test`.
5. Run `npm start`.
6. Open `http://localhost:3000/` and `http://localhost:3000/api/health`.

## Security
- Never commit `.env` or other secret files.
- Never expose the Supabase service-role key in frontend code or public repositories.
- The service-role key bypasses Supabase Row Level Security (RLS).
- Keep all privileged credentials server-side.
- A browser redirect must never activate internet access without server-side payment verification.

## Platform modules
- Admin authentication and authorization
- Packages, customers and vouchers
- Routers and network devices
- Gateway and Fiber V2 management
- Payment management
- Billing and usage calculations
- STANLINK AI
- Audit logging and automated tests

## Development
Before changing the database, verify existing column definitions, constraints, indexes and authorization rules. Avoid guessing database structures or creating duplicate tables.

Payment activation must only happen after server-side verification of a completed transaction and matching stored amount.
