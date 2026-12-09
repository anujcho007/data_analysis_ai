# DataForge AI

**Upload messy CSVs or connect a REST API → get a clean star-schema warehouse, an AI-generated BI dashboard, and a guarded natural-language-to-SQL copilot.**

[![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![GenAI](https://img.shields.io/badge/GenAI-Gemini%20%7C%20OpenAI-8E75B2)](GENAI_ARCHITECTURE.md)
[![Tests](https://img.shields.io/badge/Tests-159%20passed-success?logo=pytest&logoColor=white)](backend/tests)

🔗 **Live demo:** _coming soon_ · 👤 **Author:** [Anuj Chourasiya](https://portfolio-ruddy-chi-avbav48su3.vercel.app/)

<!-- Add a screenshot or GIF here — it is the first thing recruiters look at:
![DataForge AI demo](docs/demo.gif) -->

> 📖 **Deep dive:** prompt engineering, in-context schema grounding and the LLM guardrails are explained in the [**GenAI System Architecture Blueprint**](GENAI_ARCHITECTURE.md).

---

## Why I built this

Business teams often get data as messy CSV exports or API feeds, and they wait days for an engineer to clean it, model it and write SQL. DataForge AI does that loop end-to-end in minutes, and lets non-technical users ask questions in plain English **without letting an LLM run a dangerous query**.

---

## ✨ Key features

### 1. GenAI copilot & Text-to-SQL engine
- **Schema grounding.** Each prompt includes the live table names, column types and 2 sample values per column, so the model uses real column names and category labels instead of guessing.
- **Hybrid engine with an offline fallback** (`backend/app/services/ai_query.py`):
  1. **Google Gemini** if `GEMINI_API_KEY` is set
  2. **OpenAI `gpt-4o-mini`** if `OPENAI_API_KEY` is set
  3. Otherwise a **built-in rule-based NLP engine**, so the app works **fully offline with no API cost**
- **Copilot drawer** with multi-turn memory ("filter that by last quarter"), active-table awareness and suggested prompts.

### 2. 5-layer safety guardrail for LLM-generated SQL
Every generated query is checked before it runs (`backend/app/services/sql_security.py`):

| Layer | Check | Threat stopped |
|:---:|---|---|
| 1 | Single statement only | Stacked injections such as `SELECT 1; DROP TABLE users;` |
| 2 | Destructive keyword blocklist | `DROP`, `DELETE`, `UPDATE`, `INSERT`, `ALTER`, `TRUNCATE`, `ATTACH`, `PRAGMA`, `EXEC` |
| 3 | Internal table shielding | Reading app tables such as `users`, `sqlite_master`, `workspaces` |
| 4 | Automatic `LIMIT` clamping (500 by default, 1,000 max) | Huge result sets that exhaust memory |
| 5 | Read-only database connection | Any data change that slips past layers 1–4 |

### 3. Streaming ingestion & data cleaning
- **Chunked streaming** with Pandas and PyArrow. In my local benchmark, 10M rows (~1.3 GB CSV) loaded in under 15 seconds at roughly 60 MB of RAM.
- **REST API ingestion.** Pulls from any HTTP endpoint (Bearer token, `X-API-Key` or custom headers) and flattens nested JSON into relational tables.
- **Automatic deduplication** and **configurable null imputation**: median, mean or zero for numeric columns; mode or `'Unknown'` for categorical ones.
- **Schema normalization.** `snake_case` headers, dirty tokens (`N/A`, `-`) converted to nulls, and standardized dates.

### 4. Automatic star-schema warehouse
- Classifies each table as a **fact** or a **dimension** based on column cardinality and metrics.
- Infers foreign keys (for example `orders.customer_id → customers.customer_id`).
- Stores everything in a local SQLite analytical warehouse.

### 5. BI analytics & AI executive briefing
- **AI executive dashboard.** Profiles tables, extracts KPIs and time trends, and writes a briefing with business recommendations. You can steer it with a prompt, for example *"Focus on revenue trends and top customers"*.
- **Exports:** a standalone interactive **HTML** report (SVG charts, works offline), a **PowerPoint** deck (`python-pptx`), and a print-ready PDF.
- **Predictive & customer intelligence:** scikit-learn regression and classification, **RFM segmentation** and **cohort retention heatmaps**.
- A **Custom Chart Studio** for manual charts and leaderboards.

### 6. Authentication, roles & workspaces
- PBKDF2 password hashing and JWT authentication.
- **Admin** and **Analyst** roles. Only admins can manage users.
- Team and workspace isolation.

---

## 🏗️ Architecture

```text
 CSV upload / REST API
          │
          ▼
┌─────────────────────┐    ┌──────────────────────┐    ┌──────────────────────┐
│  Ingestion & Clean  │──▶│  Star-Schema Builder │──▶│  SQLite Warehouse    │
│  (Pandas, chunked)  │    │  fact/dim + FK detect│    │  (analytics store)   │
└─────────────────────┘    └──────────────────────┘    └──────────┬───────────┘
                                                                  │
               ┌──────────────────────────────────────────────────┤
               ▼                                                  ▼
┌──────────────────────────────┐                   ┌──────────────────────────┐
│ NL → SQL (Gemini / OpenAI /  │──▶ 5-layer SQL ──▶│  BI Dashboard & Reports  │
│ offline rule engine)         │    guardrail      │  (React, HTML, PPTX)     │
└──────────────────────────────┘                   └──────────────────────────┘
```

A detailed flow diagram is in [GENAI_ARCHITECTURE.md](GENAI_ARCHITECTURE.md).

**Tech stack:** Python · FastAPI · Pandas · PyArrow · NumPy · SQLAlchemy · SQLite · scikit-learn · python-pptx · React 19 (Vite) · Gemini / OpenAI APIs · pytest

---

## 🚀 Getting started

### Prerequisites
- Python 3.11+ (developed on 3.13)
- Node.js 18+
- *(Optional)* a Gemini or OpenAI API key. Without one, the offline rule engine is used.

### 1. Clone
```bash
git clone https://github.com/anujcho007/data_analysis_ai.git
cd data_analysis_ai
```

### 2. Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    |    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Optional: enable an LLM
# Windows PowerShell:  $env:GEMINI_API_KEY="your-key"
# macOS/Linux:         export GEMINI_API_KEY="your-key"

uvicorn app.main:app --reload --port 8000
```
> Using [uv](https://docs.astral.sh/uv/)? Run `uv run uvicorn app.main:app --port 8000` instead.

- API: http://127.0.0.1:8000
- Swagger docs: http://127.0.0.1:8000/docs

### 3. Frontend (React + Vite)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

### Demo logins (local use only)
| Role | Username | Password | Access |
|---|---|---|---|
| 👑 Admin | `admin` | `admin123` | Everything, including user management |
| 📊 Analyst | `analyst_jane` | `analyst123` | Analytics, Schema Explorer & Copilot |

> ⚠️ Demo accounts are seeded **only in development mode** (the default). For a public deployment set
> `DATAFORGE_ENV=production`, a `SECRET_KEY` of 32+ characters and an `ADMIN_PASSWORD` of 12+ characters (see `backend/.env.example`):
> the server then refuses to start without a key and never creates the demo accounts.
> In development, a random signing key is generated once into `backend/storage/.secret_key` (gitignored).

**Security model**
- Every API route except login/register requires a signed bearer token; resetting a workspace's warehouse is admin-only.
- **Workspace isolation:** the UI sends `X-Workspace-Id`; the server checks membership and scopes tables, queries, alerts and
  connectors to that workspace. Free-form SQL runs on a read-only connection with a SQLite authorizer that only allows reading
  the workspace's own tables. The *Default Workspace* is shared by all users; other workspaces are members-only (global admins see all).
- **SSRF protection:** REST ingestion and alert webhooks may only reach public IPs (redirects and the connected peer are re-checked),
  TLS is always verified and responses are size-capped. Set `ALLOW_PRIVATE_NETWORK_FETCH=true` only for local development.
- Saved database-connector passwords are encrypted at rest (Fernet, key derived from `SECRET_KEY`).

---

## 🧪 Try it & run the tests

### Sample data
`sample_data/` contains deliberately messy e-commerce files:

| File | Type | Problems included |
|---|---|---|
| `orders.csv` | Fact | duplicates, missing prices and quantities |
| `customers.csv` | Dimension | duplicates, unformatted names |
| `products.csv` | Dimension | missing prices, null categories |

1. Log in, then open **Upload & Clean** and drop in all three files.
2. Check the cleaning report and the detected star schema in **Schema Explorer**.
3. Ask the copilot: *"top 5 customers by total spend"*.
4. Try *"drop table orders"* and watch the guardrail block it.

### Test suite
The backend has a pytest suite covering auth security, the SQL guardrail, data cleaning and imputation, prompt generation, and the customer and campaign intelligence modules.

```bash
cd backend
pytest -v
```
```text
159 passed
```

---

## 📁 Project structure

```text
data_analysis_ai/
├── GENAI_ARCHITECTURE.md            # GenAI design, prompt grounding & guardrail specs
├── backend/
│   ├── app/
│   │   ├── core/                    # SQLite sessions, PBKDF2 hashing & JWT
│   │   ├── models/                  # SQLAlchemy & Pydantic models
│   │   ├── routers/                 # FastAPI route modules
│   │   ├── services/
│   │   │   ├── ai_query.py              # NL → SQL (Gemini / OpenAI / offline)
│   │   │   ├── copilot_engine.py        # multi-turn copilot
│   │   │   ├── ai_dashboard.py          # AI executive briefing
│   │   │   ├── sql_security.py          # 5-layer SQL guardrail
│   │   │   ├── cleaner.py               # chunked streaming cleaner
│   │   │   ├── schema_builder.py        # star-schema detection
│   │   │   ├── predictive_engine.py     # scikit-learn models
│   │   │   └── customer_intelligence.py # RFM & cohort analysis
│   │   └── main.py                  # FastAPI app
│   ├── tests/                       # pytest suite
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── components/              # CopilotDrawer, Navbar, studio widgets
│       ├── views/                   # Dashboard, Analytics, Predictive Studio, …
│       └── App.jsx                  # lazy-loaded React 19 app
└── sample_data/                     # messy sample datasets
```

---

## 🛣️ Roadmap
- [ ] Public live demo (frontend on Vercel, backend on Render)
- [ ] Connectors for PostgreSQL, Amazon Redshift and Snowflake
- [ ] Docker Compose for one-command setup
- [ ] Support for newer Gemini and OpenAI models through a single config setting

---

## 👤 About me

**Anuj Chourasiya** is a Data Engineer with 3+ years of experience in Redshift, Snowflake, PySpark and Airflow, now building GenAI data tools.

🌐 [Portfolio](https://portfolio-ruddy-chi-avbav48su3.vercel.app/) · 💻 [GitHub](https://github.com/anujcho007)

Open to freelance and contract work in data engineering and GenAI / Text-to-SQL.
