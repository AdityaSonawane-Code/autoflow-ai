
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "approvals.db"


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS approvals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                message TEXT NOT NULL,
                category TEXT NOT NULL,
                priority TEXT NOT NULL,
                sentiment TEXT NOT NULL,
                summary TEXT NOT NULL,
                recommended_action TEXT NOT NULL,
                suggested_reply TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                reviewed_at TIMESTAMP
            )
        """)


def create_approval(message, classification):
    with get_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO approvals (
                message, category, priority, sentiment,
                summary, recommended_action, suggested_reply
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            message,
            classification["category"],
            classification["priority"],
            classification["sentiment"],
            classification["summary"],
            classification["recommended_action"],
            classification["suggested_reply"]
        ))

        return cursor.lastrowid


def get_approvals():
    with get_connection() as connection:
        rows = connection.execute("""
            SELECT * FROM approvals
            ORDER BY id DESC
        """).fetchall()

        return [dict(row) for row in rows]


def update_approval(approval_id, status):
    with get_connection() as connection:
        cursor = connection.execute("""
            UPDATE approvals
            SET status = ?, reviewed_at = CURRENT_TIMESTAMP
            WHERE id = ? AND status = 'Pending'
        """, (status, approval_id))

        return cursor.rowcount > 0
