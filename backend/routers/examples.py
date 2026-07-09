"""例题 API"""

from fastapi import APIRouter, HTTPException
from backend.services import examples_service as exs

router = APIRouter(prefix="/api/examples", tags=["examples"])

@router.get("/{node_id}")
def api_get(node_id: int):
    e = exs.get_example(node_id)
    if e is None:
        raise HTTPException(status_code=404)
    return {"nodeId": node_id, **e}
