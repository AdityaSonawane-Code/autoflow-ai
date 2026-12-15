import io
import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.services.classifier import classify_text
from app.services.document_parser import extract_document
from app.services.workflow_router import route_message
from app.database.approval_db import (
    initialize_database,
    create_approval,
    get_approvals,
    update_approval
)
from app.database.execution_db import (
    initialize_execution_database,
    create_execution,
    get_executions,
    update_execution_status
)
from app.database.workflow_settings_db import (
    initialize_workflow_settings,
    get_workflow_settings,
    update_workflow_setting
)

app = FastAPI(
    title="AutoFlow AI",
    description="AI-powered workflow automation platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
        allow_origins=[
        "http://localhost:5173",
        "https://autoflow-ai-three-tau.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.on_event("startup")
def startup_event():
    initialize_database()
    initialize_execution_database()
    initialize_workflow_settings()

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".csv", ".xlsx"}
MAX_FILE_SIZE = 10 * 1024 * 1024


class ClassificationRequest(BaseModel):
    message: str = Field(min_length=3, max_length=10000)

class WorkflowSettingRequest(BaseModel):
    enabled: bool


@app.get("/api/workflow-settings")
def list_workflow_settings():
    return {
        "success": True,
        "settings": get_workflow_settings()
    }


@app.put("/api/workflow-settings/{workflow_id}")
def change_workflow_setting(
    workflow_id: str,
    request: WorkflowSettingRequest
):
    try:
        settings = update_workflow_setting(
            workflow_id,
            request.enabled
        )
        return {
            "success": True,
            "settings": settings
        }
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/")
def home():
    return {
        "message": "Welcome to AutoFlow AI",
        "status": "running"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}

@app.post("/api/classify")
def classify(request: ClassificationRequest):
    try:
        settings = get_workflow_settings()

        if not settings.get("analyzer", True):
            raise HTTPException(
                status_code=403,
                detail="Customer Message Analyzer is disabled."
            )

        result = classify_text(request.message)

        return {"success": True, "result": result}

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=502, detail=str(error))


@app.post("/api/route")
def classify_and_route(request: ClassificationRequest):
    try:
        # Check whether the analyzer is enabled
        settings = get_workflow_settings()

        if not settings.get("analyzer", True):
            raise HTTPException(
                status_code=403,
                detail="Customer Message Analyzer is disabled."
            )

        # Step 1: Classify the customer message
        result = classify_text(request.message)

        # Step 2: Select the workflow queue
        routing = route_message(result)

        # Step 3: Save high-priority requests
        approval_id = None

        if routing["requires_approval"]:
            approval_id = create_approval(
                request.message,
                result
            )

        # Step 4: Save execution history
        execution_id = create_execution(
            message=request.message,
            classification=result,
            routing=routing,
            status="Pending Approval" if routing["requires_approval"] else "Completed"
        )

        return {
            "success": True,
            "classification": result,
            "routing": routing,
            "approval_id": approval_id,
            "execution_id": execution_id
        }

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=502, detail=str(error))


@app.post("/api/upload")
async def upload_document(file: UploadFile = File(...)):
    settings = get_workflow_settings()

    if not settings.get("documents", True):
        raise HTTPException(
            status_code=403,
            detail="Document Processor is disabled."
        )

    filename = file.filename or ""
    extension = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Supported formats: PDF, TXT, CSV and XLSX."
        )

    try:
        file_bytes = await file.read(MAX_FILE_SIZE + 1)

        if len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="File size must be 10 MB or less."
            )

        if not file_bytes:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty."
            )

        records = extract_document(filename, file_bytes)

        if not records:
            raise HTTPException(
                status_code=400,
                detail="No readable content found in this file."
            )

        return {
            "success": True,
            "filename": filename,
            "total_records": len(records),
            "records": records[:100]
        }

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Could not process file: {str(error)}"
        )
    finally:
        await file.close()


@app.post("/api/batch-classify")
async def batch_classify(file: UploadFile = File(...)):
    settings = get_workflow_settings()

    if not settings.get("bulk", True):
        raise HTTPException(
            status_code=403,
            detail="Bulk Classification is disabled."
        )

    filename = (file.filename or "").lower()

    if not filename.endswith((".csv", ".xlsx")):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV or XLSX file."
        )

    try:
        file_bytes = await file.read(10 * 1024 * 1024 + 1)

        if len(file_bytes) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="File size must be 10 MB or less."
            )

        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(file_bytes))
        else:
            df = pd.read_excel(io.BytesIO(file_bytes))

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="The spreadsheet contains no records."
            )

        # Identify the customer message column
        possible_columns = [
            "message",
            "customer_message",
            "text",
            "feedback",
            "description"
        ]

        column_lookup = {
            str(column).strip().lower(): column
            for column in df.columns
        }

        message_column = next(
            (
                column_lookup[name]
                for name in possible_columns
                if name in column_lookup
            ),
            None
        )

        if message_column is None:
            raise HTTPException(
                status_code=400,
                detail="No message column found. Use a column named message, customer_message, text, feedback or description."
            )

        messages = (
            df[message_column]
            .dropna()
            .astype(str)
            .str.strip()
        )

        messages = messages[messages.str.len() >= 3]

        if len(messages) == 0:
            raise HTTPException(
                status_code=400,
                detail="No valid customer messages found."
            )

        if len(messages) > 20:
            raise HTTPException(
                status_code=400,
                detail="For this MVP, upload a maximum of 20 messages per batch."
            )

        results = []

        for index, message in messages.items():
            try:
                result = classify_text(message)

                results.append({
                    "row": int(index) + 2,
                    "message": message,
                    "success": True,
                    "result": result
                })

            except Exception as error:
                results.append({
                    "row": int(index) + 2,
                    "message": message,
                    "success": False,
                    "error": str(error)
                })

        return {
            "success": True,
            "total_messages": len(results),
            "successful": sum(r["success"] for r in results),
            "failed": sum(not r["success"] for r in results),
            "results": results
        }

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Could not process spreadsheet: {str(error)}"
        )
    finally:
        await file.close()

@app.get("/api/approvals")
def list_approvals():
    try:
        approvals = get_approvals()

        return {
            "success": True,
            "total": len(approvals),
            "approvals": approvals
        }

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/approvals/{approval_id}/approve")
def approve_approval(approval_id: int):
    approvals = get_approvals()
    approval = next(
        (item for item in approvals if item["id"] == approval_id),
        None
    )

    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")

    if update_approval(approval_id, "Approved"):
        update_execution_status(approval["message"], "Approved")
        return {"success": True, "message": "Approval completed"}

    raise HTTPException(
        status_code=400,
        detail="Approval already reviewed"
    )


@app.post("/api/approvals/{approval_id}/reject")
def reject_approval(approval_id: int):
    approvals = get_approvals()
    approval = next(
        (item for item in approvals if item["id"] == approval_id),
        None
    )

    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")

    if update_approval(approval_id, "Rejected"):
        update_execution_status(approval["message"], "Rejected")
        return {"success": True, "message": "Approval rejected"}

    raise HTTPException(
        status_code=400,
        detail="Approval already reviewed"
    )
@app.get("/api/executions")
def list_executions():
    try:
        executions = get_executions()

        return {
            "success": True,
            "total": len(executions),
            "executions": executions
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
@app.get("/api/analytics")
def get_analytics():
    try:
        executions = get_executions()

        total = len(executions)

        status_counts = {
            "Completed": 0,
            "Pending Approval": 0,
            "Approved": 0,
            "Rejected": 0
        }

        priority_counts = {
            "High": 0,
            "Medium": 0,
            "Low": 0
        }

        category_counts = {}
        sentiment_counts = {}

        for item in executions:
            status = item.get("status")
            priority = item.get("priority")
            category = item.get("category")
            sentiment = item.get("sentiment")

            if status in status_counts:
                status_counts[status] += 1

            if priority in priority_counts:
                priority_counts[priority] += 1

            if category:
                category_counts[category] = category_counts.get(category, 0) + 1

            if sentiment:
                sentiment_counts[sentiment] = sentiment_counts.get(sentiment, 0) + 1

        return {
            "success": True,
            "total_executions": total,
            "status_distribution": status_counts,
            "priority_distribution": priority_counts,
            "category_distribution": category_counts,
            "sentiment_distribution": sentiment_counts
        }

    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))