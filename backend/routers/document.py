"""文档解析 API"""

from fastapi import APIRouter, UploadFile, File
from backend.services.document_service import analyze_document

router = APIRouter(prefix="/api", tags=["document"])


@router.post("/analyze-document")
async def api_analyze_document(file: UploadFile = File(...)):
    """上传文档，AI 分析其中涉及的知识点"""
    content = await file.read()
    result = await analyze_document(content, file.filename)
    return result
