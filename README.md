# STAN WIFI Backend — Stage 1 starter

This is a clean Node.js backend foundation for the STAN WIFI project.
It does not modify your existing Supabase database.

## Requirements
- Node.js 20 or newer
- Your existing Supabase project
- Supabase project URL and service-role key

## Setup
1. Extract this ZIP.
2. Open the `stan-wifi-backend` folder in a code editor or terminal.
3. Run `npm install`.
4. Copy `.env.example` to a file named `.env`.
5. Fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
6. Run `npm test`.
7. Run `npm start`.
8. Open `http://localhost:3000/` and `http://localhost:3000/api/health`.

## Security
- Never put `.env` in GitHub.
- Never paste the service-role key into chat, screenshots, frontend code, or a public repository.
- The service-role key bypasses Supabase RLS. Keep it server-side only.
- The health endpoint checks whether the backend can query the `packages` table; it does not expose package data.

## Next development stage
Before adding admin/customer/payment routes, verify the exact column definitions, constraints, indexes, and intended authorization rules in the existing database. Do not guess column names or create duplicate tables.

Planned modules:
- Admin authentication and authorization
- Public package listing and customer checkout
- Selcom order creation and verified webhook processing
- MikroTik session provisioning and expiry
- Audit logging and automated tests

Payment activation must only happen after server-side verification of a completed Selcom transaction and matching stored amount. A browser redirect must never activate internet access.
