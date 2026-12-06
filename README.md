# KULM — Wholesale Bamboo Procurement Platform

A modern wholesale bamboo storefront with volume-tier ordering, order status tracking, and a credential-protected `/admin` approval & grower ledger portal.

## Quick Start

```bash
npm install
npm run build
npm start
```

Open **http://localhost:3001** in your browser:
- **Public Storefront (`/`)**: Browse bamboo varieties by category, configure lengths/treatments/volume tiers, generate an AI-assisted Bill of Materials with the **AI Specifier** (`gemini-4-hydrogen`), place wholesale orders, and track orders by Reference ID.
- **Admin Login & Approval Portal (`/admin`)**: Navigate to `http://localhost:3001/admin` and sign in to approve/decline/dispatch orders, record grower bamboo purchases, and manage catalog stock.

## Gemini API Configuration

To enable the **AI Project Specifier** (`POST /api/ai/specify` powered by `@google/genai` and `gemini-4-hydrogen`), set `GEMINI_API_KEY` in `.env.local` or your environment before starting the server. See `.env.example`.

## Default Admin Credentials

- **Username**: `admin`
- **Password**: `kulm2026`

You can override these using environment variables (`ADMIN_USER`, `ADMIN_PASS`, `AUTH_SECRET`, `PORT`) before starting the server. See `.env.example`.

## Development Mode

```bash
npm run dev
```

Runs the Express API on port `3001` and the Vite dev server on port `5173`.
