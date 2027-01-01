import logging
import sys


def setup_logging(level: str = "INFO") -> None:
    """配置全局日志格式；后续接入 traceId 时在这里统一扩展。"""
    logging.basicConfig(
        level=getattr(logging, level.upper(), logging.INFO),
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        stream=sys.stdout,
        force=True,
    )
