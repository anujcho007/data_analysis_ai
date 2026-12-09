import re
import sqlite3
from typing import Tuple, Set, Dict, Any, List, Optional

from app.config import DB_PATH


def open_readonly_connection(timeout: float = 30.0) -> sqlite3.Connection:
    """
    Layer 5: open the warehouse through SQLite's read-only URI mode, so the engine itself
    rejects any write even if a statement slipped past the textual checks.
    """
    return sqlite3.connect(f"file:{DB_PATH.as_posix()}?mode=ro", uri=True, timeout=timeout)


_ALWAYS_ALLOWED_ACTIONS = {
    sqlite3.SQLITE_SELECT,
    sqlite3.SQLITE_FUNCTION,
    getattr(sqlite3, "SQLITE_RECURSIVE", 33),
}


def restrict_to_tables(conn: sqlite3.Connection, allowed_tables: Set[str]) -> None:
    """
    Engine-level tenant isolation: install a SQLite authorizer so the statement may only
    READ the given tables (CTEs/subqueries are resolved to their real tables by SQLite,
    and COUNT(*) still reports a read). Every non-read action (PRAGMA, ATTACH, writes...) is denied.
    """
    allowed = {t.lower() for t in allowed_tables}

    def authorizer(action, arg1, arg2, db_name, trigger):
        if action in _ALWAYS_ALLOWED_ACTIONS:
            return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_READ and arg1 and arg1.lower() in allowed:
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY

    conn.set_authorizer(authorizer)


def execute_readonly_query(
    sql: str,
    max_rows: Optional[int] = None,
    allowed_tables: Optional[Set[str]] = None,
) -> Tuple[List[str], List[Dict[str, Any]]]:
    """
    Run an already-validated SELECT on a read-only connection. Returns (columns, rows).
    When `allowed_tables` is given (the active workspace's tables), reads of any other table fail.
    """
    conn = open_readonly_connection()
    try:
        if allowed_tables is not None:
            restrict_to_tables(conn, allowed_tables)
        conn.row_factory = sqlite3.Row
        try:
            cursor = conn.execute(sql)
        except sqlite3.DatabaseError as e:
            msg = str(e).lower()
            if "prohibited" in msg or "not authorized" in msg:
                raise ValueError(
                    "Security Violation: the query references a table outside the active workspace "
                    "or performs a disallowed operation."
                ) from e
            raise
        raw_rows = cursor.fetchmany(max_rows) if max_rows else cursor.fetchall()
        columns = [desc[0] for desc in cursor.description] if cursor.description else []
        return columns, [dict(r) for r in raw_rows]
    finally:
        conn.close()

FORBIDDEN_KEYWORDS = {
    "DROP", "DELETE", "UPDATE", "INSERT", "ALTER", "CREATE", 
    "REPLACE", "TRUNCATE", "ATTACH", "DETACH", "PRAGMA", 
    "EXEC", "VACUUM", "GRANT", "REVOKE", "INTO", "MERGE"
}

RESERVED_INTERNAL_TABLES = {
    "users", "dataset_metadata", "sqlite_master", 
    "sqlite_sequence", "sqlite_temp_master",
    "database_connections", "alert_rules", "alert_history",
    "workspaces", "workspace_members"
}

def validate_and_sanitize_sql(sql: str, allowed_tables: Set[str] = None) -> Tuple[bool, str, str, Dict[str, Any]]:
    """
    Multi-Layered Security Gatekeeper for AI-Generated and User-Supplied SQL:
    1. Single Statement Enforcement (blocks multi-statement injection)
    2. Read-Only Verification (must start with SELECT or WITH)
    3. Destructive Keyword Blacklist (DROP, DELETE, UPDATE, etc.)
    4. Internal System Table Cloaking (blocks users, sqlite_master)
    5. DoS Prevention (injects safe LIMIT 500 if missing)
    
    Returns: (is_safe, sanitized_sql, error_message, security_metadata)
    """
    clean_sql = sql.strip().rstrip(";")
    
    security_metadata = {
        "read_only": False,
        "single_statement": False,
        "limit_enforced": False,
        "forbidden_tokens_found": [],
        "system_tables_accessed": []
    }

    # 1. Enforce single statement
    if ";" in clean_sql:
        return False, "", "Security Violation: Multiple SQL statements are strictly forbidden.", security_metadata

    security_metadata["single_statement"] = True

    # 2. Enforce SELECT / WITH only
    upper_sql = clean_sql.upper()
    if not (upper_sql.startswith("SELECT") or upper_sql.startswith("WITH")):
        return False, "", "Security Violation: Only read-only SELECT or WITH queries are permitted.", security_metadata

    security_metadata["read_only"] = True

    # 3. Check for destructive keywords using word boundary regex
    tokens = set(re.findall(r'\b[A-Z]+\b', upper_sql))
    forbidden_found = tokens.intersection(FORBIDDEN_KEYWORDS)
    if forbidden_found:
        security_metadata["forbidden_tokens_found"] = list(forbidden_found)
        return False, "", f"Security Violation: Destructive SQL keyword detected: {', '.join(forbidden_found)}.", security_metadata

    # 4. Check internal table access
    accessed_internal = []
    for reserved in RESERVED_INTERNAL_TABLES:
        if re.search(rf'\b{reserved}\b', clean_sql, re.IGNORECASE):
            accessed_internal.append(reserved)

    if accessed_internal:
        security_metadata["system_tables_accessed"] = accessed_internal
        return False, "", f"Security Violation: Access to internal system table '{', '.join(accessed_internal)}' is blocked.", security_metadata

    # 5. Enforce safe LIMIT to prevent memory exhaustion
    limit_match = re.search(r'\bLIMIT\s+(\d+)\b', upper_sql)
    if not limit_match:
        clean_sql = f"{clean_sql} LIMIT 500"
        security_metadata["limit_enforced"] = True
    else:
        limit_val = int(limit_match.group(1))
        if limit_val > 1000:
            clean_sql = re.sub(r'\bLIMIT\s+\d+\b', 'LIMIT 1000', clean_sql, flags=re.IGNORECASE)
            security_metadata["limit_enforced"] = True

    return True, clean_sql, "", security_metadata
