# LaunchPad

AI-powered Chrome extension that auto-fills job applications on Greenhouse and Lever.

## Structure

```
launchpad/
├── extension/        # Chrome extension (Vite + React + TypeScript)
│   ├── src/
│   │   ├── background/   # MV3 service worker
│   │   ├── content/      # ATS detection + field injection
│   │   ├── sidepanel/    # Main React UI (side panel)
│   │   ├── popup/        # Minimal popup
│   │   └── lib/          # Shared utilities + types
│   ├── manifest.json
│   └── dist/             # Built extension (load this in Chrome)
└── api/
    └── generate.ts       # Vercel serverless function (OpenAI)
```

## Setup

### Extension
```bash
cd extension
npm install
npm run build        # or: npm run dev (watch mode)
```

Load `extension/dist/` in Chrome via `chrome://extensions` → "Load unpacked".

### Vercel API
```bash
# Set environment variable in Vercel dashboard:
OPENAI_API_KEY=sk-...

# Deploy
vercel deploy
```

Update `API_URL` in `extension/src/lib/ai.ts` to your Vercel deployment URL.

## Supported ATS

- **Greenhouse** — boards.greenhouse.io, jobs.greenhouse.io, job-boards.greenhouse.io
- **Lever** — jobs.lever.co

## Features

- Profile setup: name, contact, work history, education, skills, resume text
- Autofill standard fields (name, email, phone, location, LinkedIn, etc.)
- AI-generated answers for open-ended questions (10/day on free tier)
- Review screen with inline editing before submitting
- All data stored locally in `chrome.storage.local`
