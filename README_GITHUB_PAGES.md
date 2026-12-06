# CHADSCAN — Telegram Mini App

This is a static Vite app. Face landmark detection runs in the browser. Photos are not uploaded to a backend.

## Deployment
GitHub Actions builds and publishes the static site to GitHub Pages on pushes to main. Expected URL:
https://falkosana112-ops.github.io/chadscan-mini-app/

Set this HTTPS URL as the Telegram Mini App URL in BotFather after the deployment succeeds.

## Limitations
- MediaPipe WASM assets are copied from the pinned npm package during build.
- The FaceLandmarker model is downloaded at runtime from Google Cloud Storage; the first scan requires network access to that host.
- No bot token, database, or photo upload API is used.
- A successful GitHub Actions build and a real device scan are still required before calling this production-ready.