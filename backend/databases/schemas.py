from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any, List


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    theme_config: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    name: Optional[str] = None
    theme_config: Optional[Dict[str, Any]] = None


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


class ProjectCreate(BaseModel):
    title: str
    description: Optional[str] = None
    default_font_size: Optional[int] = 14
    default_font_family: Optional[str] = "Inter"
    cover_image: Optional[str] = None
    theme_config: Optional[Dict[str, Any]] = {
        "template": "light",
        "accent_color": "#2563eb",
        "card_color": "#ffffff",
        "sidebar_color": "#ffffff",
        "bg_gradient_start": "#FAFAFA",
        "bg_gradient_end": "#F4F6F8",
        "text_primary": "#1f2937",
        "text_secondary": "#6b7280",
        "glassmorphism": True,
        "blur_amount": 10,
        "card_opacity": 0.6,
        "sidebar_opacity": 0.6,
        "grid_enabled": True,
        "grid_opacity": 0.4,
        "grid_size": 24,
        "grid_color": "#cbd5e1",
        "panel_radius": 20,
        "node_radius": 20,
        "border_alpha": 0.2,
        "shadow_strength": 0.08,
    }
    last_viewport: Optional[Dict[str, Any]] = None


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    default_font_size: Optional[int] = None
    default_font_family: Optional[str] = None
    cover_image: Optional[str] = None
    theme_config: Optional[Dict[str, Any]] = None
    last_viewport: Optional[Dict[str, Any]] = None


class ProjectResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    default_font_size: Optional[int] = 14
    default_font_family: Optional[str] = "Inter"
    cover_image: Optional[str] = None
    theme_config: Optional[Dict[str, Any]] = None
    last_viewport: Optional[Dict[str, Any]] = None
    user_id: int

    class Config:
        from_attributes = True


from .models import NodeType
from typing import Dict, Any


class StoryNodeCreate(BaseModel):
    project_id: int
    chapter_id: Optional[int] = None
    type: NodeType = NodeType.narration
    title: Optional[str] = None
    content: Optional[str] = None
    pos_x: float = 0.0
    pos_y: float = 0.0
    width: float = 280.0
    height: Optional[float] = None
    color: Optional[str] = None
    font_size: Optional[int] = None
    font_family: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None


class StoryNodeUpdate(BaseModel):
    chapter_id: Optional[int] = None
    type: Optional[NodeType] = None
    title: Optional[str] = None
    content: Optional[str] = None
    pos_x: Optional[float] = None
    pos_y: Optional[float] = None
    width: Optional[float] = None
    height: Optional[float] = None
    color: Optional[str] = None
    font_size: Optional[int] = None
    font_family: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None


class StoryNodeResponse(BaseModel):
    id: int
    project_id: int
    chapter_id: Optional[int]
    type: NodeType
    title: Optional[str]
    content: Optional[str]
    pos_x: float
    pos_y: float
    width: float
    height: Optional[float] = None
    color: Optional[str] = None
    font_size: Optional[int] = 14
    font_family: Optional[str] = "Inter"
    metadata_json: Optional[Dict[str, Any]]

    class Config:
        from_attributes = True


class ChapterCreate(BaseModel):
    project_id: int
    title: str = "Untitled Chapter"
    order_index: int = 0


class ChapterUpdate(BaseModel):
    title: Optional[str] = None
    order_index: Optional[int] = None


class ChapterResponse(BaseModel):
    id: int
    project_id: int
    title: str
    order_index: int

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


class CharacterCreate(BaseModel):
    project_id: int
    name: str
    description: Optional[str] = None
    personality_json: Optional[Dict[str, Any]] = None
    speaking_style: Optional[str] = None
    color: Optional[str] = None


class CharacterUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    personality_json: Optional[Dict[str, Any]] = None
    speaking_style: Optional[str] = None
    color: Optional[str] = None


class CharacterResponse(BaseModel):
    id: int
    project_id: int
    name: str
    description: Optional[str] = None
    personality_json: Optional[Dict[str, Any]] = None
    speaking_style: Optional[str] = None
    color: Optional[str] = None

    class Config:
        from_attributes = True


class LocationCreate(BaseModel):
    project_id: int
    name: str
    climate: Optional[str] = None
    description: Optional[str] = None
    importance: Optional[str] = None
    color: Optional[str] = None


class LocationUpdate(BaseModel):
    name: Optional[str] = None
    climate: Optional[str] = None
    description: Optional[str] = None
    importance: Optional[str] = None
    color: Optional[str] = None


class LocationResponse(BaseModel):
    id: int
    project_id: int
    name: str
    climate: Optional[str] = None
    description: Optional[str] = None
    importance: Optional[str] = None
    color: Optional[str] = None

    class Config:
        from_attributes = True


class ProjectFileResponse(BaseModel):
    id: int
    project_id: int
    name: str
    type: str
    raw_path: str
    processed_status: str
    created_at: Any

    class Config:
        from_attributes = True


class FileParagraphResponse(BaseModel):
    id: int
    file_id: int
    paragraph_index: int
    paragraph_text: str
    token_count: int
    created_at: Any

    class Config:
        from_attributes = True


class RAGParagraphPreview(BaseModel):
    paragraph_id: int
    source: Optional[str] = None
    excerpt: str
    score: float

    class Config:
        from_attributes = True


class RecentParagraphPreview(BaseModel):
    node_id: int
    excerpt: str
    chapter_title: Optional[str] = None
    chapter_order: Optional[int] = None
    paragraph_index: Optional[int] = None

    class Config:
        from_attributes = True


class StoryParagraphPreview(BaseModel):
    node_id: int
    excerpt: str
    score: float
    chapter_title: Optional[str] = None
    chapter_order: Optional[int] = None
    paragraph_index: Optional[int] = None

    class Config:
        from_attributes = True


class AIEnhanceResponse(BaseModel):
    original: str
    enhanced: str


class AISuggestRequest(BaseModel):
    instruction: Optional[str] = None
    mode: Optional[str] = "fast"
    interactive: Optional[bool] = False


class AISuggestContinueRequest(BaseModel):
    instruction: Optional[str] = None
    steered_path: str
    intent_text: str
    before_state: str
    mode: Optional[str] = "fast"


class AISuggestResponse(BaseModel):
    options: List[str]
    rag_context: Optional[List[RAGParagraphPreview]] = None
    story_context: Optional[List[StoryParagraphPreview]] = None
    recent_paragraphs: Optional[List[RecentParagraphPreview]] = None
    related_characters: Optional[List[str]] = None
    related_locations: Optional[List[str]] = None


class OnboardingQAPair(BaseModel):
    question: str
    answer: str


class OnboardingRequest(BaseModel):
    previous_qa: List[OnboardingQAPair] = []


class OnboardingQuestionResponse(BaseModel):
    question: str
    options: List[str]


class OnboardingCharacterSchema(BaseModel):
    name: str
    role: str
    description: str
    personality: str
    goals: str


class OnboardingSummaryResponse(BaseModel):
    title: str
    description: str
    characters: List[OnboardingCharacterSchema]


class ChapterImportRequest(BaseModel):
    text: str


class DetectedEntity(BaseModel):
    name: str
    description: str
    is_new: bool
    similar_to: Optional[Dict[str, Any]] = None  # {id, name, match_type}


class ChapterImportResponse(BaseModel):
    nodes_created: int
    characters: List[DetectedEntity]
    locations: List[DetectedEntity]
