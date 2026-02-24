from pydantic import BaseModel, EmailStr
from typing import Optional


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


class ProjectCreate(BaseModel):
    title: str
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    user_id: int

    class Config:
        from_attributes = True


from .models import NodeType
from typing import Dict, Any


class StoryNodeCreate(BaseModel):
    project_id: int
    type: NodeType = NodeType.narration
    title: Optional[str] = None
    content: Optional[str] = None
    pos_x: float = 0.0
    pos_y: float = 0.0
    color: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None


class StoryNodeUpdate(BaseModel):
    type: Optional[NodeType] = None
    title: Optional[str] = None
    content: Optional[str] = None
    pos_x: Optional[float] = None
    pos_y: Optional[float] = None
    color: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None


class StoryNodeResponse(BaseModel):
    id: int
    project_id: int
    type: NodeType
    title: Optional[str]
    content: Optional[str]
    pos_x: float
    pos_y: float
    color: Optional[str]
    metadata_json: Optional[Dict[str, Any]]

    class Config:
        from_attributes = True


class StoryEdgeCreate(BaseModel):
    project_id: int
    from_node_id: int
    to_node_id: int
    condition: Optional[str] = None
    order_index: int = 0


class StoryEdgeUpdate(BaseModel):
    condition: Optional[str] = None
    order_index: Optional[int] = None


class StoryEdgeResponse(BaseModel):
    id: int
    project_id: int
    from_node_id: int
    to_node_id: int
    condition: Optional[str]
    order_index: int

    class Config:
        from_attributes = True
