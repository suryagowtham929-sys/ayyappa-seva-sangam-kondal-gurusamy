# AYYAPPA SEVA SANGAM KONDAL GURUSAMY

Mobile-first **MERN** (MongoDB, Express, React, Node.js) temple trip contribution and expense tracker with **English & Tamil (தமிழ்)** support.

## Features
- **Single-Trip Ledger**: Clean mobile experience focused on your temple trip with Remaining Balance, Total Paid, Total Expenses, and Collection Overview (no person names shown on Home).
- **Who Paid & Allotments**: Add people one-by-one or in bulk with fixed or custom allotted amounts, then mark Paid / Not Paid in one tap or record partial/full payments.
- **Expenses**: Record trip expenses with presets, categories, and quick amount chips.
- **Bilingual (English / தமிழ்)**: Header language switch toggles UI labels and converts entered/existing names and expense items cleanly.
- **Exports**: WhatsApp-ready summary copy and CSV ledger download.

## Prerequisites
- Node.js 18+
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or set `MONGO_URI` in `server/.env`)

## Setup & Run

1. Install dependencies (from the root `aiyapa` folder):
   ```bash
   npm run install:all
   ```

2. Run **both** Express backend and Vite mobile frontend together (from root `aiyapa`):
   ```bash
   npm run dev
   ```
   Open the **Network** URL shown by Vite (e.g. `http://10.70.233.196:5173`) on your mobile phone.

3. Or build and serve everything from port `5000`:
   ```bash
   npm run build
   npm start
   ```

## Tests
```bash
npm run test:server
```
