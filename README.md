<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b159a78c-9a4e-4280-b5ec-e03d7045c1bd

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Production security setup

Before deploying, configure these server-side secrets in the hosting provider's secret manager:

- `ADMIN_USERNAME`
- `ADMIN_PASSCODE` (use a long, unique password)
- `ADMIN_SESSION_SECRET` (use a random value of at least 32 characters)
- `GEMINI_API_KEY` (only if the AI Coach is enabled)

The production server refuses to start without `ADMIN_SESSION_SECRET`, blocks the first-run admin claim flow, verifies bearer sessions on every admin route, limits public form and AI requests, and adds baseline security headers. Never put these values in frontend code or commit them to Git.
