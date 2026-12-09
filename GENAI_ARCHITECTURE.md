# 🧠 DataForge AI — Generative AI System Architecture & Engineering Blueprint

This document details the **Generative AI (GenAI)** system design, prompt engineering strategies, in-context schema grounding, and multi-layer output guardrails implemented within **DataForge AI**.

---

## 🏛️ High-Level GenAI Architecture

DataForge AI integrates cloud-based Large Language Models (**Google Gemini 1.5 Flash**, **OpenAI GPT-4o-mini**) with a local **deterministic semantic NLP engine** to deliver zero-latency, cost-optimized, and secure Text-to-SQL and autonomous business intelligence.

```mermaid
flowchart TD
    User([User Prompt: 'Show top 10 products by revenue']) --> Ingestion[Copilot / AI Query Gateway]
    
    subgraph Context_Grounding [1. In-Context Schema Grounding]
        Ingestion --> SchemaInspect[Schema Inspector & Metadata Profiler]
        DB[(Local SQLite Warehouse)] -->|Tables, Column Types, Sample Records| SchemaInspect
        SchemaInspect --> PromptBuilder[System Prompt & Context Assembler]
    end

    subgraph LLM_Orchestration [2. Hybrid LLM Orchestrator]
        PromptBuilder --> Router{API Key Configured?}
        Router -->|Gemini Key Present| Gemini[Google Gemini 1.5 Flash]
        Router -->|OpenAI Key Present| OpenAI[OpenAI GPT API]
        Router -->|Offline / No Keys| Fallback[Local Semantic NLP Engine]
        
        Gemini --> JSONParser[Structured JSON Extractor]
        OpenAI --> JSONParser
        Fallback --> JSONParser
    end

    subgraph Safety_Guardrails [3. 5-Layer SQL Output Guardrail]
        JSONParser --> ASTGate[1. AST Parser: Single Statement Enforcement]
        ASTGate --> Blocklist[2. DDL/DML Blocklist: DROP, DELETE, ALTER, EXEC]
        Blocklist --> TableShield[3. System Shield: Block users & internal tables]
        TableShield --> LimitClamp[4. Query Bounding: Clamp LIMIT <= 500]
        LimitClamp --> ReadOnlyDB[5. Read-Only SQLite Runner]
    end

    subgraph UI_Delivery [4. Intelligence Delivery]
        ReadOnlyDB --> ResultTable[Tabular Data & Charts]
        ReadOnlyDB --> NarrativeGen[Autonomous Executive Briefing & PPTX]
        ResultTable --> Frontend([React 19 Interactive Studio])
        NarrativeGen --> Frontend
    end
```

---

## 🔬 Core GenAI Engineering Pillars

### 1. In-Context Schema Grounding (RAG-Style Prompt Conditioning)
*Implementation: [`backend/app/services/ai_query.py`](backend/app/services/ai_query.py)*

Rather than passing raw, unconstrained prompts to the LLM, DataForge AI dynamically builds an in-context grounding payload directly from live warehouse metadata:

1. **Schema Context Extraction**: Identifies active table names, column names, relational foreign keys, and inferred SQLite data types (`INTEGER`, `REAL`, `TEXT`, `DATETIME`).
2. **Sample Value Injection**: Samples 2 representative values per column (e.g., `cuisine (TEXT [e.g. Italian, Mexican])`) to inform the model of exact string casing, category labels, and token formats without polluting the context window.
3. **Column Semantic Partitioning**: Separates categorical dimensions from additive metrics (e.g., `amount`, `sales`, `revenue`, `price`, `qty`) so the model avoids aggregating identifiers (`customer_id`).

#### Grounding Template Sent to the LLM:
```text
You are an analytical SQL engineer. Given the SQLite schema below, convert the user's prompt into a single read-only SQLite SELECT query.

Schema:
Table 'orders' (10,480 rows):
  Columns: order_id (INTEGER), customer_id (INTEGER), amount (REAL [e.g. 149.5, 29.99]), status (TEXT [e.g. Completed, Pending])

User Request: "Show monthly revenue for completed orders"

Output ONLY valid JSON in this exact format:
{"sql": "SELECT ...", "explanation": "Brief 1-sentence explanation"}
```

---

### 2. 5-Layer LLM Output Safety Guardrail
*Implementation: [`backend/app/services/sql_security.py`](backend/app/services/sql_security.py)*

Generative models are non-deterministic and susceptible to prompt injection, hallucinations, and inadvertent data modification. DataForge AI enforces a rigorous **5-Layer Defense-in-Depth Gatekeeper** before any generated SQL is permitted to execute:

| Layer | Security Mechanism | Threat Mitigated |
| :---: | :--- | :--- |
| **1** | **Strict Single-Statement Enforcement** | Semicolon-delimited stacked query injection (e.g., `SELECT 1; DROP TABLE users;`) |
| **2** | **Destructive DDL/DML Blocklist** | Blocks `DROP`, `DELETE`, `UPDATE`, `INSERT`, `ALTER`, `TRUNCATE`, `ATTACH`, `DETACH`, `PRAGMA`, `EXEC`, `VACUUM` |
| **3** | **Internal Table Shielding** | Restricts queries against internal application state (`users`, `sqlite_master`, `alert_rules`, `workspaces`, `database_connections`) |
| **4** | **Automatic Limit Clamping** | Parses the query AST; automatically injects or clamps `LIMIT 500` (max 1000) to prevent memory exhaustion and DoS attacks |
| **5** | **Read-Only SQLite Connection** | The execution engine opens SQLite with read-only transaction flags, guaranteeing immutability at the OS kernel level |

---

### 3. Dual-Engine Hybrid Fallback Strategy
*Implementation: [`backend/app/services/ai_query.py`](backend/app/services/ai_query.py)*

Production applications cannot fail if external LLM APIs experience rate limits, billing outages, or network partitions:

* **Primary Route**: Queries Google Gemini (`gemini-1.5-flash`) or OpenAI (`gpt-4o-mini`) when keys are detected in the environment.
* **Secondary Route (Deterministic Fallback)**: Automatically falls back to an offline rule-based Semantic NLP Parser that uses AST keyword pattern matching, fuzzy entity resolution, and statistical metric mapping.
* **Result**: Routine queries (`"top 10 products by sales"`, `"orders by status"`, `"average order value"`) execute in **< 5ms with zero token cost** and zero failure rate.

---

### 4. Autonomous Executive Dashboard & Narrative Briefing
*Implementation: [`backend/app/services/ai_dashboard.py`](backend/app/services/ai_dashboard.py) & [`backend/app/services/deck_exporter.py`](backend/app/services/deck_exporter.py)*

DataForge AI moves beyond static chart rendering to synthesize comprehensive executive briefings:

1. **Mathematical Profiling**: Autonomously analyzes tables to compute primary KPIs, temporal velocity, category concentrations, and statistical distribution percentiles.
2. **Generative Executive Synthesis**: Formulates natural language strategic summaries, identifying performance anomalies and recommended business actions.
3. **Offline Interactive HTML & PPTX Export**: Outputs native standalone HTML dashboards with embedded SVG visualizations and automated PowerPoint (`.pptx`) decks for executive distribution.

---

### 5. Context-Aware AI Copilot Drawer
*Implementation: [`frontend/src/components/CopilotDrawer.jsx`](frontend/src/components/CopilotDrawer.jsx) & [`backend/app/services/copilot_engine.py`](backend/app/services/copilot_engine.py)*

* **Active Table Memory**: Tracks user context across views (e.g., if the user switches to `orders`, the copilot automatically grounds queries in `orders` schema).
* **Suggested Queries**: Dynamically surfaces relevant prompt chips based on data distributions ([`prompt_generator.py`](backend/app/services/prompt_generator.py)).
* **Multi-Turn Context**: Maintains conversational flow for drill-down questions (e.g., *"Filter that by last quarter"*).

---

## 📈 Quality & Reliability Verification

* **Unit & Integration Test Suite**: 53 automated tests in [Pytest](backend/tests/) verifying:
  * LLM prompt schema extraction and query structuring.
  * 100% rejection rate for destructive SQL keywords and stacked queries.
  * Internal table shielding against security evasion attempts.
  * Semantic fallback accuracy for aggregations, rankings, and group-by clauses.
