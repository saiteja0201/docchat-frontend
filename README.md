# Chat With Your Documents: frontend

Next.js (App Router) + Tailwind. The browser talks only to this origin; `/api/*` is proxied to the backend
(separate `backend` repo), so session cookies stay same-origin.

## Run
```
cp .env.example .env.local    # API_URL=http://localhost:4000 (where the backend runs)
npm install
npm run dev                   # http://localhost:3000
```
Start the backend first. `API_URL` is read when Next starts (and baked in at `next build`).

Docker: `docker build --build-arg API_URL=http://host.docker.internal:4000 -t docchat-web . && docker run -p 3000:3000 docchat-web`
