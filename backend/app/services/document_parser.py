
import io
import pandas as pd
from pypdf import PdfReader


def extract_document(file_name: str, file_bytes: bytes) -> list:
    name = file_name.lower()

    if name.endswith(".txt"):
        text = file_bytes.decode("utf-8-sig", errors="replace")
        return [line.strip() for line in text.splitlines() if line.strip()]

    if name.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(file_bytes))
        return df.fillna("").astype(str).to_dict(orient="records")

    if name.endswith(".xlsx"):
        df = pd.read_excel(io.BytesIO(file_bytes))
        return df.fillna("").astype(str).to_dict(orient="records")

    if name.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(file_bytes))
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
        return [line.strip() for line in text.splitlines() if line.strip()]

    raise ValueError("Unsupported file format. Use PDF, TXT, CSV or XLSX.")
