# LinkBiz Frontend

Next.js app for LinkBiz: business owner hub and public business pages. Customers are anonymous; no customer accounts.

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** or yarn
- Backend API running (see backend README)

## Local setup

1. Clone the repository (or open the frontend folder).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` from the example:
   ```bash
   cp .env.example .env
   ```
4. Edit `.env` and set:
   - `NEXT_PUBLIC_API_BASE_URL` — backend API URL (e.g. `http://localhost:4000`).

## Run commands

- **Development:** `npm run dev` — runs at [http://localhost:3000](http://localhost:3000).
- **Build:** `npm run build`
- **Production:** `npm run start` (run after build)

## Notes

- No WhatsApp automation; WhatsApp is used only as a redirect link after saving a lead.
- Customers are anonymous; only business owners and admins have accounts.
- Admin login redirects to `/admin/dashboard`; credentials are created via backend seed (do not put real admin credentials in the README or code).
