# Async generation jobs — frontend pointer

Canonical notes live in the backend repo:

`../../../stylegenerateai-backend/instructions/async-generation-jobs/README.md`

Product architecture: `../../../stylegenerateai-backend/docs/ARCHITECTURE.md`

## Frontend files

| File | Role |
|---|---|
| `src/services/api/generation-job.js` | Poll helper |
| `src/services/api/photo-lab.js` | Photo Lab generate/preview |
| `src/services/api/ready-template.js` | Create Your Look / metadata |
| `src/services/api/autogenerate.js` | Autogenerate, 90 min wait |

Deploy frontend together with backend. A `202` without polling, or polling without the matching job API, breaks generation.
