
from app.services.classifier import classify_text

message = """
My payment was deducted twice, but my order is still not confirmed.
Please resolve this issue urgently.
"""

try:
    result = classify_text(message)

    print("\n========== AUTOFLOW AI RESULT ==========")

    for key, value in result.items():
        print(f"\n{key.replace('_', ' ').title()}:")
        print(value)

except Exception as error:
    print("Classification failed:", error)

