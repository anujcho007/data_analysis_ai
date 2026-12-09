import json
import re
import time
from typing import List, Dict, Any, Optional, Tuple
import pandas as pd
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session
from app.core.database import engine
from app.models.dataset import DatasetMetadata
from app.config import UPLOAD_DIR
from app.services.sql_security import open_readonly_connection, restrict_to_tables

def find_primary_key_candidate(schema_info: List[Dict[str, Any]]) -> Optional[str]:
    """Find the best primary key candidate (100% unique, 0 nulls)."""
    unique_cols = [c["name"] for c in schema_info if c.get("is_unique") and c.get("null_count", 0) == 0]
    if not unique_cols:
        return None
    # Prefer columns ending with _id, id, _key, _code
    for col in unique_cols:
        col_lower = col.lower()
        if col_lower.endswith('_id') or col_lower in ['id', 'key', 'code', 'pk']:
            return col
    return unique_cols[0]

def classify_table_dynamically(df: pd.DataFrame, table_name: str, has_outgoing_foreign_keys: bool = False, is_referenced_by_others: bool = False) -> str:
    """
    Dynamically infers Fact vs Dimension role:
    - Dimension Table: Referenced as parent/lookup by other tables, or low/medium cardinality with descriptive columns.
    - Fact Table: References multiple dimension keys, or metric-dense (price, amount, quantity, cost), or child table.
    """
    if is_referenced_by_others and not has_outgoing_foreign_keys:
        return "dimension"
    if has_outgoing_foreign_keys:
        return "fact"

    cols = [str(c).lower() for c in df.columns]
    num_numeric = sum(1 for c in df.columns if hasattr(df[c], 'dtype') and pd.api.types.is_numeric_dtype(df[c]))
    num_cols = len(df.columns)

    fact_keywords = ['amount', 'price', 'total', 'sales', 'revenue', 'quantity', 'cost', 'profit', 'transaction', 'order', 'rating', 'score', 'qty']
    has_fact_metrics = any(any(kw in c for kw in fact_keywords) for c in cols)
    id_cols = [c for c in cols if c.endswith('_id') or c.endswith('_key') or c == 'id']

    if (has_fact_metrics and len(id_cols) >= 1) or (num_cols >= 3 and (num_numeric / num_cols) >= 0.5 and len(df) > 100):
        return "fact"
    return "dimension"

def save_dataframe_to_warehouse(
    db: Session,
    table_name: str,
    original_filename: str,
    df: pd.DataFrame,
    cleaning_summary: Dict[str, Any],
    schema_info: List[Dict[str, Any]]
) -> DatasetMetadata:
    """
    Saves cleaned DataFrame dynamically into SQLite database with bulk optimizations,
    indexes primary/foreign key candidates, and updates metadata table.
    """
    import sqlite3
    from app.config import DB_PATH
    from app.core.database import engine

    # Ensure any open transaction is committed and pool disposed before running DDL
    if db:
        try:
            db.commit()
        except Exception:
            pass
    engine.dispose()

    # Never overwrite a table owned by another workspace (may return a suffixed name)
    from app.core.workspace import claim_table_name
    sanitized_tbl = claim_table_name(re.sub(r'[^a-zA-Z0-9_]', '', table_name), db)
    table_name = sanitized_tbl
    with sqlite3.connect(DB_PATH.as_posix(), timeout=60) as raw_conn:
        raw_conn.execute("PRAGMA busy_timeout = 60000")
        raw_conn.execute("PRAGMA journal_mode = WAL")
        raw_conn.execute("PRAGMA synchronous = NORMAL")
        raw_conn.execute("PRAGMA cache_size = -128000")
        raw_conn.execute("PRAGMA temp_store = MEMORY")

        # Direct fast C-level table creation and insertion (avoids SQLAlchemy transaction locking)
        df.to_sql(sanitized_tbl, con=raw_conn, if_exists="replace", index=False, chunksize=50000)

        # Automatically index candidate keys and temporal columns
        try:
            temporal_suffixes = ('_date', '_time', '_at', 'timestamp', 'date', 'datetime', 'order_date', 'created_at')
            for col_info in schema_info:
                col_name = col_info.get("name", "")
                col_l = col_name.lower()
                is_pk = col_info.get("is_unique", False) and col_info.get("null_count", 0) == 0
                is_key_suffix = col_l.endswith(('_id', '_key', '_code')) or col_l in ['id', 'pk']
                is_temporal = any(col_l.endswith(sfx) or col_l == sfx for sfx in temporal_suffixes)
                if is_pk or is_key_suffix or is_temporal:
                    sanitized_col = re.sub(r'[^a-zA-Z0-9_]', '', col_name)
                    idx_name = f"idx_{sanitized_tbl}_{sanitized_col}"
                    raw_conn.execute(f'CREATE INDEX IF NOT EXISTS "{idx_name}" ON "{sanitized_tbl}" ("{sanitized_col}")')
        except Exception:
            pass

        raw_conn.commit()

    # Initial classification
    table_type = classify_table_dynamically(df, table_name)

    # Upsert metadata
    metadata = db.query(DatasetMetadata).filter(DatasetMetadata.table_name == table_name).first()
    if not metadata:
        metadata = DatasetMetadata(
            table_name=table_name,
            original_filename=original_filename,
            row_count=len(df),
            column_count=len(df.columns),
            table_type=table_type,
            schema_json=json.dumps(schema_info),
            cleaning_summary_json=json.dumps(cleaning_summary)
        )
        db.add(metadata)
    else:
        metadata.original_filename = original_filename
        metadata.row_count = len(df)
        metadata.column_count = len(df.columns)
        metadata.table_type = table_type
        metadata.schema_json = json.dumps(schema_info)
        metadata.cleaning_summary_json = json.dumps(cleaning_summary)

    db.commit()
    invalidate_star_schema_cache()
    db.refresh(metadata)
    return metadata

def normalize_key_name(col: str) -> str:
    """Normalize a key column name for fuzzy matching (e.g. food_id -> f_id, restaurant_id -> r_id)."""
    col_clean = col.lower().strip()
    # Normalize common abbreviations
    col_clean = re.sub(r'^food_id$', 'f_id', col_clean)
    col_clean = re.sub(r'^restaurant_id$', 'r_id', col_clean)
    col_clean = re.sub(r'^customer_id$', 'c_id', col_clean)
    col_clean = re.sub(r'^order_id$', 'o_id', col_clean)
    return col_clean

def check_value_intersection(conn, table1: str, col1: str, table2: str, col2: str) -> bool:
    """Safely verify that values in table1.col1 actually exist in table2.col2."""
    sanitized1 = re.sub(r'[^a-zA-Z0-9_]', '', table1)
    sanitized2 = re.sub(r'[^a-zA-Z0-9_]', '', table2)
    sanitized_col1 = re.sub(r'[^a-zA-Z0-9_]', '', col1)
    sanitized_col2 = re.sub(r'[^a-zA-Z0-9_]', '', col2)

    try:
        # Fast query without DISTINCT avoids scanning millions of rows on large tables
        sample_query = f'SELECT "{sanitized_col1}" FROM "{sanitized1}" WHERE "{sanitized_col1}" IS NOT NULL LIMIT 20'
        raw_samples = [row[0] for row in conn.execute(text(sample_query)).fetchall() if row[0] is not None]
        if not raw_samples:
            return False
        # Deduplicate small sample in Python memory (instant)
        samples = list(dict.fromkeys(raw_samples))[:5]
        placeholders = ','.join([f":s{i}" for i in range(len(samples))])
        params = {f"s{i}": s for i, s in enumerate(samples)}
        check_query = f'SELECT 1 FROM "{sanitized2}" WHERE "{sanitized_col2}" IN ({placeholders}) LIMIT 1'
        res = conn.execute(text(check_query), params).scalar()
        return res is not None
    except Exception:
        return False


# Per-workspace cache: {workspace_id: (timestamp, relationships)}
_STAR_SCHEMA_CACHE: Dict[Any, Tuple[float, List[Dict[str, Any]]]] = {}


def invalidate_star_schema_cache():
    """Invalidate the in-memory Star Schema relationships cache (all workspaces)."""
    _STAR_SCHEMA_CACHE.clear()


def detect_star_schema_relationships(db: Session, force_refresh: bool = False) -> List[Dict[str, Any]]:
    """
    Dynamically analyzes all tables stored in the database to discover Star Schema relationships.
    Uses high-speed in-memory caching and optimized structural heuristics to avoid
    costly full-table scans on datasets with millions of rows.
    """
    from app.core.workspace import current_workspace_id
    cache_key = current_workspace_id(db)
    now = time.time()
    cached = _STAR_SCHEMA_CACHE.get(cache_key)
    if not force_refresh and cached is not None and (now - cached[0] < 600):
        return cached[1]

    db.commit()
    datasets = db.query(DatasetMetadata).all()
    if len(datasets) < 2:
        return []

    tables_info = {}
    for d in datasets:
        try:
            cols = json.loads(d.schema_json)
        except Exception:
            cols = []
        tables_info[d.table_name] = {
            "metadata_id": d.id,
            "table_name": d.table_name,
            "columns": cols,
            "col_names": [c["name"].lower() for c in cols],
            "row_count": d.row_count,
            "primary_key": find_primary_key_candidate(cols)
        }

    relationships = []
    table_names = list(tables_info.keys())
    seen_pairs = set()

    for i in range(len(table_names)):
        t1 = table_names[i]
        cols1 = tables_info[t1]["col_names"]
        t1_rows = tables_info[t1]["row_count"]

        for j in range(len(table_names)):
            if i == j:
                continue
            t2 = table_names[j]
            cols2 = tables_info[t2]["col_names"]
            t2_rows = tables_info[t2]["row_count"]
            pk2 = tables_info[t2]["primary_key"]

            # Strategy 1: Shared column name (e.g. f_id == f_id, r_id == r_id, customer_id == customer_id)
            common_cols = [c for c in cols1 if c in cols2]
            for col in common_cols:
                if col in ['name', 'status', 'type', 'description', 'created_at', 'updated_at', 'item', 'category', 'col_']:
                    continue

                is_key_like = (
                    col.endswith('_id') or col.endswith('_key') or col.endswith('_code') 
                    or col in ['id', 'f_id', 'r_id', 'm_id', 'u_id', 'o_id', 'c_id', 'p_id']
                    or col == pk2
                )

                if is_key_like:
                    pair_key = (t1, t2, col)
                    if pair_key in seen_pairs:
                        continue
                    seen_pairs.add(pair_key)

                    col_info_2 = next((c for c in tables_info[t2]["columns"] if c["name"].lower() == col), {})
                    is_unique_in_2 = col_info_2.get("is_unique", False) or (col == pk2)
                    r1 = t1_rows or 0
                    r2 = t2_rows or 0

                    if is_unique_in_2 or r1 >= r2:
                        relationships.append({
                            "source_table": t1,
                            "source_column": col,
                            "target_table": t2,
                            "target_column": col,
                            "relationship_type": "many-to-one"
                        })

            # Strategy 2: Entity matching (e.g. t1 has r_id or restaurant_id, and t2 is 'restaurant' with 'id')
            for col in cols1:
                is_key = (
                    col.endswith('_id') or col.endswith('_key') 
                    or col in ['f_id', 'r_id', 'm_id', 'u_id', 'o_id', 'c_id', 'p_id']
                )
                if not is_key:
                    continue

                target_col = pk2 or ('id' if 'id' in cols2 else None)
                if not target_col or col == target_col:
                    continue

                col_stem = col.replace('_id', '').replace('_key', '')
                matches_entity = (
                    col_stem == t2 
                    or (col == "r_id" and t2 == "restaurant")
                    or (col == "f_id" and t2 == "food")
                    or (col == "m_id" and t2 == "menu")
                    or (col == "o_id" and t2 == "orders")
                    or (col == "u_id" and t2 in ("users", "data_users"))
                    or (col == "c_id" and t2 in ("customer", "customers"))
                    or (len(col_stem) > 2 and col_stem in t2)
                    or (len(t2) > 2 and t2 in col_stem)
                )
                if matches_entity:
                    pair_key = (t1, t2, f"{col}->{target_col}")
                    if pair_key in seen_pairs:
                        continue
                    seen_pairs.add(pair_key)

                    relationships.append({
                        "source_table": t1,
                        "source_column": col,
                        "target_table": t2,
                        "target_column": target_col,
                        "relationship_type": "many-to-one"
                    })

    # Deduplicate relationships
    unique_rels = []
    seen = set()
    for rel in relationships:
        key = (rel["source_table"], rel["source_column"], rel["target_table"], rel["target_column"])
        if key not in seen:
            seen.add(key)
            unique_rels.append(rel)

    _STAR_SCHEMA_CACHE[cache_key] = (time.time(), unique_rels)
    return unique_rels

def generate_dynamic_sample_queries(db: Session, table_name: Optional[str] = None) -> List[Dict[str, str]]:
    """Generates analytical SQL sample queries tailored dynamically to the current warehouse schema or specified table."""
    from app.services.prompt_generator import generate_suggested_queries_for_table

    datasets = db.query(DatasetMetadata).all()
    if not datasets:
        return []

    # If specific table requested
    if table_name:
        for d in datasets:
            if d.table_name.lower() == table_name.lower():
                try:
                    schema_info = json.loads(d.schema_json) if d.schema_json else []
                except Exception:
                    schema_info = []
                return generate_suggested_queries_for_table(
                    d.table_name,
                    schema_info,
                    row_count=d.row_count,
                    limit=6
                )

    # Default to first table with rich column queries
    target_d = datasets[0]
    try:
        schema_info = json.loads(target_d.schema_json) if target_d.schema_json else []
    except Exception:
        schema_info = []

    queries = generate_suggested_queries_for_table(
        target_d.table_name,
        schema_info,
        row_count=target_d.row_count,
        limit=4
    )

    # Join queries for detected relationships
    relationships = detect_star_schema_relationships(db)
    for rel in relationships[:2]:
        src = rel["source_table"]
        tgt = rel["target_table"]
        src_col = rel["source_column"]
        tgt_col = rel["target_column"]

        queries.append({
            "label": f"Join {src} -> {tgt}",
            "query": f'SELECT\n  s.*,\n  t.*\nFROM "{src}" s\nJOIN "{tgt}" t ON s."{src_col}" = t."{tgt_col}"\nLIMIT 20;'
        })

    return queries

def get_table_data_preview(table_name: str, limit: int = 50, offset: int = 0, search: Optional[str] = None) -> Dict[str, Any]:
    """Fetch sample rows and columns from a warehouse table safely."""
    sanitized = re.sub(r'[^a-zA-Z0-9_]', '', table_name)
    with engine.connect() as conn:
        count_res = conn.execute(text(f'SELECT COUNT(*) FROM "{sanitized}"'))
        total_rows = count_res.scalar() or 0

        query = f'SELECT * FROM "{sanitized}" LIMIT {limit} OFFSET {offset}'
        df = pd.read_sql(text(query), conn)
        df = df.where(pd.notnull(df), None)

        return {
            "table_name": sanitized,
            "total_rows": total_rows,
            "columns": list(df.columns),
            "rows": df.to_dict(orient="records")
        }

def run_sql_query(query: str, allowed_tables: Optional[set] = None) -> Dict[str, Any]:
    """Execute analytical SQL query on the warehouse (read-only; optionally limited to `allowed_tables`)."""
    clean_query = query.strip()
    if not clean_query.upper().startswith("SELECT") and not clean_query.upper().startswith("WITH"):
        raise ValueError("Only SELECT or WITH analytical queries are permitted.")

    start_time = time.time()
    # Read-only connection: the SQLite engine itself refuses writes (guardrail layer 5)
    conn = open_readonly_connection()
    try:
        if allowed_tables is not None:
            restrict_to_tables(conn, allowed_tables)
        df = pd.read_sql(clean_query, conn)
        df = df.where(pd.notnull(df), None)

        # Make column names unique for joins with identical column names
        cols = list(df.columns)
        seen = {}
        unique_cols = []
        for c in cols:
            if c in seen:
                seen[c] += 1
                unique_cols.append(f"{c}_{seen[c]}")
            else:
                seen[c] = 0
                unique_cols.append(c)
        df.columns = unique_cols

        exec_time = round((time.time() - start_time) * 1000, 2)
        return {
            "columns": unique_cols,
            "rows": df.to_dict(orient="records"),
            "row_count": len(df),
            "execution_time_ms": exec_time
        }
    finally:
        conn.close()

def drop_all_warehouse_tables(db: Session = None):
    """
    Drops warehouse tables and their DatasetMetadata.
    - With an active workspace (normal API requests): only that workspace's tables.
    - Without a workspace context (system maintenance): every non-system table.
    Uses a direct autocommit connection to avoid SQLite transaction lock conflicts.
    """
    import sqlite3
    from app.config import DB_PATH
    from app.core.database import engine, SessionLocal
    from app.core.workspace import current_workspace_id
    reserved = {
        "users", "dataset_metadata", "sqlite_sequence", "sqlite_master", "sqlite_temp_master",
        "alert_rules", "alert_history", "workspaces", "workspace_members", "database_connections"
    }

    own_session = db is None
    session = db or SessionLocal()
    try:
        try:
            session.commit()
        except Exception:
            session.rollback()

        workspace_scoped = current_workspace_id(session) is not None
        # Auto-scoped to the active workspace by the ORM hook
        scoped_tables = [name for (name,) in session.query(DatasetMetadata.table_name).all()]

        # Force release any pooled SQLAlchemy connections before raw DDL execution
        engine.dispose()

        try:
            with sqlite3.connect(DB_PATH.as_posix(), timeout=60, isolation_level=None) as raw_conn:
                raw_conn.execute("PRAGMA busy_timeout = 60000")
                raw_conn.execute("PRAGMA foreign_keys = OFF")
                cursor = raw_conn.cursor()
                if workspace_scoped:
                    candidates = scoped_tables
                else:
                    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
                    candidates = [row[0] for row in cursor.fetchall()]
                for tbl in candidates:
                    clean_tbl = re.sub(r'[^a-zA-Z0-9_]', '', tbl)
                    if clean_tbl and clean_tbl.lower() not in reserved:
                        try:
                            cursor.execute(f'DROP TABLE IF EXISTS "{clean_tbl}"')
                        except Exception:
                            pass
                cursor.close()
        except Exception:
            pass

        try:
            session.query(DatasetMetadata).delete(synchronize_session=False)
            session.commit()
        except Exception:
            session.rollback()
    finally:
        if own_session:
            session.close()
    invalidate_star_schema_cache()


def prune_orphaned_dataset_metadata() -> List[str]:
    """
    Remove DatasetMetadata rows whose physical warehouse table no longer exists
    (e.g. left behind when a past cleanup dropped tables but failed to clear metadata).
    Such rows show up in the UI but every preview/query on them fails.
    Runs across all workspaces (startup maintenance). Returns the pruned table names.
    """
    from app.core.database import SessionLocal

    with engine.connect() as conn:
        physical = {
            row[0] for row in conn.execute(text("SELECT name FROM sqlite_master WHERE type='table'")).fetchall()
        }

    pruned: List[str] = []
    with SessionLocal() as s:
        for meta in s.query(DatasetMetadata).all():
            if meta.table_name not in physical:
                pruned.append(meta.table_name)
                s.delete(meta)
        if pruned:
            s.commit()
            invalidate_star_schema_cache()
    return pruned
