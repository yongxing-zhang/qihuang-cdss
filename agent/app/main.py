from fastapi import FastAPI
import uvicorn
import uvicorn

from app.api.routes.health import router as health_router
from app.core.config import get_settings
from app.core.logging import setup_logging

settings = get_settings()
setup_logging(settings.log_level)

app = FastAPI(
    title="岐黄智诊 Agent Service",
    description="中医临床决策支持系统 Python Agent 内部服务",
    version=settings.app_version,
)

app.include_router(health_router)


@app.get("/", include_in_schema=False)
async def root() -> dict[str, str]:
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "health": "/internal/health",
    }


if __name__ == "__main__":
    # 直接运行本文件时启动 Uvicorn，监听 8000 端口
    uvicorn.run(app, host="127.0.0.1", port=8000)
