# Health Hub

Private dashboard for training, health data and food photos. Next.js on Vercel, data in a private Vercel Blob store.

## Environment variables (Vercel, Settings, Environment Variables)
- BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN: added automatically when you connect a Blob store (Storage tab, create Blob, Private access, connect to this project)
- PASSWORD: your login password for the site
- ANTHROPIC_API_KEY: from console.anthropic.com, for food photo estimates
- INGEST_TOKEN: any long random string; the same value goes in Health Auto Export's Authorization header as `Bearer <token>`
- ANTHROPIC_MODEL (optional): defaults to claude-sonnet-5-5

The /setup page shows which are set and walks through Health Auto Export.

## History and day review

- Health data is stored one file per calendar year (`y/2025.json`), so the History page reads ten years in about ten requests.
- Setup has a "Load your history" upload. It reads a Health Auto Export JSON file in the browser, keeps the summary fields, and sends one year per request. Loading the same file twice does not double count.
- `/history` shows long-range trends and a calendar. `/day/2025-09-06` reviews one day against the 30 days before it.
- "Explain this day" sends that day's numbers to the Claude API and saves the answer under `ai/`.
- For local development without Vercel Blob, set `HUB_LOCAL_DIR` to a folder outside the repo. It is ignored in production builds.
