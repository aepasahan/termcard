# og.termcard.dev

The link-preview images of Termcard cards (1200×630, and 800×800 for WhatsApp), served from Cloudflare.
termcard.dev draws them at `/api/og`; this worker fetches and serves them, so preview services such as
X fetch them from Cloudflare. Deployed with the "Deploy remote MCP" workflow.
