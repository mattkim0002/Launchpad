# Idea Desk

A daily startup-idea feed and dossier browser. Each day it scouts a fresh
batch of specific, bootstrappable ideas tailored to your founder profile;
tap any one to build a full research dossier (scorecard, business fit,
value ladder, community signals, execution plan, and an estimated
search-interest chart).

Built with Vite + React. AI generation runs through a serverless proxy so
the Anthropic API key stays server-side.

## Structure

```
ideadesk/
├── api/
│   └── generate.ts     # Vercel serverless proxy → Anthropic Messages API
├── src/
│   ├── IdeaDesk.jsx     # The whole app (feed + dossier views)
│   ├── storage.js       # localStorage-backed persistence shim
│   ├── main.jsx         # React entry
│   └── index.css        # Minimal reset
├── index.html
├── vite.config.js
├── vercel.json
└── .env.example
```

## How it works

- **Feed** — `generateFeedBatch` asks Claude for 5 specific ideas, mixing
  the founder's interests with serendipitous picks.
- **Dossier** — `generateDossier` expands one idea into a full research
  brief as structured JSON.
- All client calls go to `POST /api/generate`, which forwards the prompt
  to Anthropic using `ANTHROPIC_API_KEY` (never shipped to the browser).
- Ideas, feed, and profile persist in `localStorage` (see `src/storage.js`).

## Local development

The frontend (`vite`) and the serverless function (`api/`) run as two
processes. The Vite dev server proxies `/api` to `vercel dev` on port 3000.

```bash
npm install

# terminal 1 — serverless function (needs Vercel CLI: npm i -g vercel)
ANTHROPIC_API_KEY=sk-ant-... vercel dev --listen 3000

# terminal 2 — frontend
npm run dev
```

Then open the Vite URL (default http://localhost:5173).

> Prefer a single process? Run `vercel dev` alone — it serves both the
> built frontend and the API — or point `callClaude` at any other backend
> that returns an Anthropic-shaped `{ content: [...] }` response.

## Deploy (Vercel)

1. Set `ANTHROPIC_API_KEY` in the Vercel project's Environment Variables.
2. Deploy:
   ```bash
   vercel deploy --prod
   ```

Vercel auto-detects Vite for the frontend and deploys `api/generate.ts`
as a serverless function at `/api/generate`.

## Notes

- The search-interest chart is an **AI estimate** of trend shape —
  directional only, not real keyword data.
- The model is set in `api/generate.ts` (`claude-sonnet-4-6`).
