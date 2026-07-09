"""应用场景 API"""

from fastapi import APIRouter, HTTPException
from backend.services import applications_service as aps

router = APIRouter(prefix="/api/applications", tags=["applications"])


@router.get("/{node_id}")
def api_get(node_id: int):
    content = aps.get_application(node_id)
    if content is None:
        raise HTTPException(status_code=404)
    return {"nodeId": node_id, "content": content}
