from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/internal", tags=["internal"])


class HealthResponse(BaseModel):
    status: str
    milvus: str
    pg: str
    model: str


@router.get("/health", response_model=HealthResponse, summary="Agent 健康检查")
async def health() -> HealthResponse:
    # M1 只验证服务本身可启动；Milvus / PostgreSQL / LLM 连通性在 M3 接入后改为真实探测
    return HealthResponse(
        status="ok",
        milvus="not_configured",
        pg="not_configured",
        model="not_configured",
    )
