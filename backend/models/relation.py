"""跨章节关联关系的 Pydantic 模型"""

from datetime import datetime
from enum import Enum
from pydantic import BaseModel, Field


class RelationType(str, Enum):
    """关联类型"""
    PREREQUISITE = "prerequisite"  # 前置知识
    RELATED = "related"            # 相关知识点
    COMPARE = "compare"            # 对比
    EXTENDS = "extends"            # 扩展


class CrossRelation(BaseModel):
    """跨章节关联"""
    id: str = ""
    sourceId: int
    targetId: int
    label: str = ""
    type: RelationType = RelationType.RELATED
    createdAt: str = Field(default_factory=lambda: datetime.now().isoformat())


class CrossRelationResponse(CrossRelation):
    """带名称的关联响应"""
    sourceLabel: str = ""
    targetLabel: str = ""
