# AYYAPPA SEVA SANGAM KONDAL GURUSAMY

Mobile-first **MERN** (MongoDB, Express, React, Node.js) temple trip contribution and expense tracker with **English & Tamil (தமிழ்)** support, **Render** backend deployment, and **Dual Capacitor Android APKs** (**Admin APK** + **User View-Only APK**).

## 1. Local Development
1. Install dependencies:
   ```bash
   npm run install:all
   ```
2. Run both Express backend (`:5000`) and Vite frontend (`:5173`) together:
   ```bash
   npm run dev
   ```
   To preview the **User (View-Only)** version in browser:
   ```bash
   npm run dev:user
   ```

## 2. Deploy Backend on Render
1. Push this repo to GitHub.
2. Create a free MongoDB cluster on **MongoDB Atlas** and copy the connection string (`MONGO_URI`).
3. On **Render**, create a **Blueprint** (uses `render.yaml`) or a **Web Service**:
   - **Build Command**: `npm --prefix server install && npm --prefix client install && npm --prefix client run build:web`
   - **Start Command**: `npm --prefix server start`
   - **Environment Variables**:
     - `MONGO_URI`: your MongoDB Atlas connection string
     - `ADMIN_KEY`: a secret key (e.g., `gurusamy-2026-secret`) — only the Admin APK sends this key

## 3. Deploy User View-Only Website on Vercel (Optional)
1. Import the same GitHub repository in **Vercel**.
2. Set **Root Directory** to `client` (uses `client/vercel.json`, which builds view-only `viewer` mode).
3. Add **Environment Variable**:
   - `VITE_API_BASE_URL`: `https://YOUR-RENDER-SERVICE.onrender.com/api`
4. Deploy.

## 4. Build Admin & User Android APKs (Capacitor)
1. Edit [client/.env.admin](client/.env.admin):
   ```env
   VITE_API_BASE_URL=https://YOUR-RENDER-SERVICE.onrender.com/api
   VITE_APP_ROLE=admin
   VITE_ADMIN_KEY=your-same-admin-key-from-render
   ```
2. Edit [client/.env.user](client/.env.user):
   ```env
   VITE_API_BASE_URL=https://YOUR-RENDER-SERVICE.onrender.com/api
   VITE_APP_ROLE=viewer
   ```
3. Build both APKs:
   ```bash
   npm run apk:all
   ```
   Output APKs are saved to `releases/`:
   - `releases/ayyappa-seva-admin.apk` (`com.ayyappasevasangam.admin` — Full Admin Edit Access)
   - `releases/ayyappa-seva-user.apk` (`com.ayyappasevasangam.user` — View-Only for Members)

## Tests
```bash
npm run test:server
```
