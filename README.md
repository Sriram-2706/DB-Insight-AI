# DB Insight AI

DB Insight turns natural-language questions into SQLite queries using Gemini, while keeping the uploaded database in the browser. The browser sends only the question and inspected schema metadata to the API. It never sends database files or row contents. Generated SQL is checked by the API against the supplied schema, checked again by SQLite in query-only mode, and then run locally in `sql.js`.

The project keeps the React/Vite app in `frontend/` and adds a FastAPI service in `backend/`. The existing `backend/llm_engine.py`, `backend/database_inspector.py`, and `backend/venv/` are preserved experimental work; the new API does not depend on the Ollama experiment.

## Repository structure

```text
DB-Insight-AI/
├── backend/
│   ├── main.py                  # FastAPI, Gemini generation, schema/SQL validation
│   ├── requirements.txt
│   ├── tests/                   # Validator, API, and optional Gemini tests
│   └── llm_engine.py            # Preserved experiment
├── frontend/
│   ├── src/                     # React app, sql.js, and query presentation
│   ├── package.json
│   └── vite.config.ts            # Local /api proxy
├── .env.example
├── requirements.txt             # Root Vercel Python dependencies
├── pyproject.toml               # FastAPI entrypoint and frontend build command
├── vercel.json                  # FastAPI runtime and function duration
└── README.md
```

## Local development (PowerShell)

Create a root `.env` by copying `.env.example` and set `GEMINI_API_KEY` to a key from Google AI Studio. `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`.

In one terminal:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
uvicorn backend.main:app --reload --port 8000
```

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Vite proxies `/api` to FastAPI on `127.0.0.1:8000`. For a health check, open `http://127.0.0.1:8000/api/health`.

## Vercel deployment

The repository root is a single FastAPI Vercel project. Vercel runs the frontend build command from `pyproject.toml`; FastAPI serves the generated SPA and Vercel promotes its static files to the CDN. The API remains on the same origin under `/api/*`. This avoids the separate Vercel Services feature.

| Setting | Value |
| --- | --- |
| Root Directory | Repository root (`.`) |
| Framework Preset | FastAPI |
| Build Command | `cd frontend && npm ci && npm run build` (configured in `pyproject.toml`) |
| Python entrypoint | `backend.main:app` (configured in `pyproject.toml`) |
| Python dependencies | Root `requirements.txt`, which includes `backend/requirements.txt` |
| Frontend output | `frontend/dist`, attached to FastAPI and served through Vercel's CDN |
| Function duration | 60 seconds (configured in `vercel.json`; subject to plan limits) |
| Environment variables | `GEMINI_API_KEY` (required), `GEMINI_MODEL` (optional; defaults to `gemini-3.5-flash-lite`) |

In Vercel, import the Git repository with Root Directory `.` and Framework Preset `FastAPI`; leave the Output Directory unset. The frontend calls `/api/*` on the current origin, and Vite keeps its local development proxy to FastAPI. FastAPI routes take precedence over its SPA fallback, so API calls are not rewritten to `index.html`.

## SQL and data boundaries

The browser sends schema names, types, primary-key/nullability metadata, and discovered foreign keys with the user's question. Large schemas are rejected with an explicit size message instead of silently truncating tables. The API uses structured Gemini output, accepts only one SQLite `SELECT` or `WITH ... SELECT`, checks table and column references, rejects mutating and file/extension operations, and adds a 200-row cap. In the browser, SQLite compiles the query against the uploaded database, `PRAGMA query_only` is enabled, and a second outer limit caps results. Unsupported or ambiguous requests return a clarification instead of SQL.

The entry screen offers **Gemini** and **Local Ollama** modes. For local mode, run Ollama on the same machine as FastAPI, pull the model name entered in the selector (default `qwen3:4b`), and optionally set `OLLAMA_HOST` in `.env`. The FastAPI service calls Ollama; the browser still sends only schema metadata and the question. This mode is for local development: a Vercel-hosted FastAPI service cannot connect to Ollama running on your computer.

The model may infer relationships from key names when no foreign key is declared, but it cannot confirm business meaning. The app does not send sample or uploaded rows for AI reasoning, so row-value-dependent interpretation (such as inferring undocumented codes) is intentionally limited. Gemini API keys belong only in the backend environment; never place them in frontend variables.

## Checks

Run Python validator/API tests with `python -m unittest discover -s backend/tests`. The Gemini integration test runs only when `GEMINI_API_KEY` is present; otherwise it is reported as skipped. Frontend checks: `cd frontend; npm ci; npm run build`.
