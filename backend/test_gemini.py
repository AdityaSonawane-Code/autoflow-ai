
from app.services.gemini import ask_gemini

try:
    result = ask_gemini("Reply with exactly: AutoFlow AI connected successfully!")
    print("\nGemini Response:")
    print(result)
except Exception as error:
    print("\nGemini connection failed:")
    print(error)

