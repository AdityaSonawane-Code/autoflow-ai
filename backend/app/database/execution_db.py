
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "execution.db"


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_execution_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS executions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                message TEXT NOT NULL,
                category TEXT,
                priority TEXT,
                sentiment TEXT,
                summary TEXT,
                recommended_action TEXT,
                route TEXT,
                status TEXT NOT NULL,
                error TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)


def create_execution(message, classification=None, routing=None,
                     status="Completed", error=None):

    classification = classification or {}
    routing = routing or {}

    with get_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO executions (
                message, category, priority, sentiment,
                summary, recommended_action, route, status, error
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            message,
            classification.get("category"),
            classification.get("priority"),
            classification.get("sentiment"),
            classification.get("summary"),
            classification.get("recommended_action"),
            routing.get("route"),
            status,
            error
        ))

        return cursor.lastrowid


def get_executions():
    with get_connection() as connection:
        rows = connection.execute("""
            SELECT * FROM executions
            ORDER BY id DESC
        """).fetchall()

        return [dict(row) for row in rows]
def update_execution_status(message, status):
    with get_connection() as connection:
        cursor = connection.execute("""
            UPDATE executions
            SET status = ?
            WHERE message = ?
            AND status = 'Pending Approval'
        """, (status, message))

        return cursor.rowcount > 0