# Health Hub

Private dashboard for training, health data and food photos. Next.js on Vercel, data in a private Vercel Blob store.

## Environment variables (Vercel, Settings, Environment Variables)
- BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN: added automatically when you connect a Blob store (Storage tab, create Blob, Private access, connect to this project)
- PASSWORD: your login password for the site
- ANTHROPIC_API_KEY: from console.anthropic.com, for food photo estimates
- INGEST_TOKEN: any long random string; the same value goes in Health Auto Export's Authorization header as `Bearer <token>`
- ANTHROPIC_MODEL (optional): defaults to claude-sonnet-5-5

The /setup page shows which are set and walks through Health Auto Export.
