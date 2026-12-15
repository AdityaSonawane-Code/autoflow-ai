
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "workflow_settings.db"

DEFAULT_SETTINGS = {
    "analyzer": True,
    "documents": True,
    "bulk": True
}


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_workflow_settings():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS workflow_settings (
                workflow_id TEXT PRIMARY KEY,
                enabled INTEGER NOT NULL
            )
        """)

        for workflow_id, enabled in DEFAULT_SETTINGS.items():
            connection.execute("""
                INSERT OR IGNORE INTO workflow_settings
                (workflow_id, enabled)
                VALUES (?, ?)
            """, (workflow_id, int(enabled)))


def get_workflow_settings():
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT workflow_id, enabled FROM workflow_settings"
        ).fetchall()

        return {
            row["workflow_id"]: bool(row["enabled"])
            for row in rows
        }


def update_workflow_setting(workflow_id, enabled):
    if workflow_id not in DEFAULT_SETTINGS:
        raise ValueError("Invalid workflow ID")

    with get_connection() as connection:
        connection.execute("""
            UPDATE workflow_settings
            SET enabled = ?
            WHERE workflow_id = ?
        """, (int(enabled), workflow_id))

    return get_workflow_settings()
