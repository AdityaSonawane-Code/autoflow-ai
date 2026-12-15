
def route_message(classification: dict) -> dict:
    priority = classification.get("priority", "").strip().lower()

    if priority == "high":
        return {
            "queue": "Human Approval Queue",
            "route": "human_review",
            "requires_approval": True
        }

    elif priority == "medium":
        return {
            "queue": "Standard Processing Queue",
            "route": "standard",
            "requires_approval": False
        }

    elif priority == "low":
        return {
            "queue": "Low-Priority Queue",
            "route": "low_priority",
            "requires_approval": False
        }

    else:
        return {
            "queue": "Human Approval Queue",
            "route": "human_review",
            "requires_approval": True
        }
