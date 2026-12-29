# Frontend docs pointer

Canonical project knowledge lives in the backend sibling:

`../stylegenerateai-backend/docs/`

Open both repos. Start at `ONBOARDING.md`.

Do not copy the backend docs into this repo. If the sibling folder is missing, stop and say so.

## Frontend-only notes

- App Router pages under `src/app/`. No `middleware.js`. `src/proxy.js` sets a geo country cookie.
- Shared generate UI: `src/components/shared/ai-image-workspace/`.
- Job polling: `src/services/api/generation-job.js`.
- Quote copy: `src/config/generation-pricing.library.json`. Keep it aligned with the backend library. This frontend file currently lacks `products.animate_video`.
- User-facing Export size: Standard / Premium / Print. Local uncommitted `EXPORT_PHOTO_QUALITY_IDS` hides `draft`. Committed `main` still lists Draft.
- `Photo.jsx` skips Next optimization for remote, blob, and data URLs.
- Next API routes: `/api/translate`, `/api/moderate-image`, `/api/contact`, `/api/exchange-rates`.
- This repo has no GitHub deploy workflow. Production CORS hosts include `aistylegenerator.com` and Vercel aliases; exact Vercel settings are not recorded here.

Job-contract notes: `instructions/async-generation-jobs/README.md` points at the backend instruction folder.
