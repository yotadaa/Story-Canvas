import enum
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    ForeignKey,
    Float,
    DateTime,
    Enum,
    JSON,
    Table,
    Boolean,
)
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
from sqlalchemy.sql import func
from .database import Base


node_character_map = Table(
    "node_character_map",
    Base.metadata,
    Column("node_id", Integer, ForeignKey("story_nodes.id")),
    Column("character_id", Integer, ForeignKey("characters.id")),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    password = Column(String)
    theme_config = Column(
        JSON,
        default={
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
        },
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    projects = relationship("Project", back_populates="owner")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String, index=True)
    description = Column(Text, nullable=True)
    default_font_size = Column(Integer, default=14)
    default_font_family = Column(String, default="Inter")
    cover_image = Column(Text, nullable=True)
    theme_config = Column(
        JSON, nullable=True
    )  # Kept for backwards compatibility visually but unused
    last_viewport = Column(JSON, nullable=True)  # {x, y, zoom}
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    owner = relationship("User", back_populates="projects")
    nodes = relationship(
        "StoryNode", back_populates="project", cascade="all, delete-orphan"
    )
    edges = relationship(
        "StoryEdge", back_populates="project", cascade="all, delete-orphan"
    )
    characters = relationship(
        "Character", back_populates="project", cascade="all, delete-orphan"
    )
    locations = relationship(
        "Location", back_populates="project", cascade="all, delete-orphan"
    )
    chapters = relationship(
        "Chapter", back_populates="project", cascade="all, delete-orphan"
    )
    files = relationship(
        "ProjectFile", back_populates="project", cascade="all, delete-orphan"
    )


class Chapter(Base):
    __tablename__ = "chapters"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    title = Column(String, default="Untitled Chapter")
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="chapters")
    nodes = relationship("StoryNode", back_populates="chapter")


class NodeType(str, enum.Enum):
    narration = "narration"
    dialogue = "dialogue"
    action = "action"
    place = "place"
    character = "character"
    emotion = "emotion"
    thought = "thought"
    conflict = "conflict"
    choice = "choice"
    image = "image"


class StoryNode(Base):
    __tablename__ = "story_nodes"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=True)
    type = Column(Enum(NodeType), default=NodeType.narration)
    title = Column(String, nullable=True)
    content = Column(Text, nullable=True)
    pos_x = Column(Float, default=0.0)
    pos_y = Column(Float, default=0.0)
    width = Column(Float, default=280.0)
    height = Column(Float, nullable=True)
    color = Column(String, nullable=True)
    font_size = Column(Integer, nullable=True)
    font_family = Column(String, nullable=True)
    embedding_vector = Column(Vector(1536), nullable=True)
    metadata_json = Column(JSON, nullable=True)  # Tone, POVs, tags
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="nodes")
    chapter = relationship("Chapter", back_populates="nodes")
    characters = relationship(
        "Character", secondary=node_character_map, back_populates="nodes"
    )
    revisions = relationship(
        "Revision", back_populates="node", cascade="all, delete-orphan"
    )
    attachments = relationship(
        "NodeAttachment", back_populates="node", cascade="all, delete-orphan"
    )
    suggestions = relationship(
        "AISuggestion", back_populates="node", cascade="all, delete-orphan"
    )


class StoryEdge(Base):
    __tablename__ = "story_edges"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    from_node_id = Column(Integer, ForeignKey("story_nodes.id"))
    to_node_id = Column(Integer, ForeignKey("story_nodes.id"))
    condition = Column(String, nullable=True)  # for branching logic
    order_index = Column(Integer, default=0)

    project = relationship("Project", back_populates="edges")


class Character(Base):
    __tablename__ = "characters"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, index=True)
    description = Column(Text, nullable=True)
    personality_json = Column(JSON, nullable=True)
    speaking_style = Column(Text, nullable=True)
    color = Column(String, nullable=True)

    project = relationship("Project", back_populates="characters")
    nodes = relationship(
        "StoryNode", secondary=node_character_map, back_populates="characters"
    )


class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, index=True)
    climate = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    importance = Column(Text, nullable=True)
    color = Column(String, nullable=True)

    project = relationship("Project", back_populates="locations")


class Revision(Base):
    __tablename__ = "revisions"

    id = Column(Integer, primary_key=True, index=True)
    node_id = Column(Integer, ForeignKey("story_nodes.id"))
    content = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    node = relationship("StoryNode", back_populates="revisions")


class FileProcessedStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    done = "done"
    error = "error"


class ProjectFile(Base):
    __tablename__ = "project_files"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, index=True)
    type = Column(String)
    raw_path = Column(String)
    converted_text = Column(Text, nullable=True)
    processed_status = Column(
        Enum(FileProcessedStatus), default=FileProcessedStatus.pending
    )
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="files")
    attachments = relationship(
        "NodeAttachment", back_populates="file", cascade="all, delete-orphan"
    )
    paragraphs = relationship(
        "FileParagraph", back_populates="file", cascade="all, delete-orphan"
    )


class FileParagraph(Base):
    __tablename__ = "file_paragraphs"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(Integer, ForeignKey("project_files.id"))
    paragraph_index = Column(Integer, default=0)
    paragraph_text = Column(Text)
    token_count = Column(Integer, default=0)
    embedding_vector = Column(Vector(1536), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    file = relationship("ProjectFile", back_populates="paragraphs")


class NodeAttachment(Base):
    __tablename__ = "node_attachments"

    id = Column(Integer, primary_key=True, index=True)
    node_id = Column(Integer, ForeignKey("story_nodes.id"))
    file_id = Column(Integer, ForeignKey("project_files.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    node = relationship("StoryNode", back_populates="attachments")
    file = relationship("ProjectFile", back_populates="attachments")


class AISuggestionMode(str, enum.Enum):
    current = "current"
    next = "next"


class AISuggestion(Base):
    __tablename__ = "ai_suggestions"

    id = Column(Integer, primary_key=True, index=True)
    node_id = Column(Integer, ForeignKey("story_nodes.id"))
    mode = Column(Enum(AISuggestionMode), default=AISuggestionMode.next)
    prompt = Column(Text, nullable=True)
    rag_paragraph_ids = Column(JSON, nullable=True)
    result = Column(Text, nullable=True)
    accepted = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    node = relationship("StoryNode", back_populates="suggestions")


# ── Graph RAG Incremental Tables ────────────────────────────────────────────────


class StoryEntity(Base):
    __tablename__ = "story_entities"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), index=True)
    name = Column(String, index=True)
    type = Column(String)  # 'character', 'location', 'event', 'object', 'theme'
    description = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    project = relationship("Project", backref="entities")


class StoryRelation(Base):
    __tablename__ = "story_relations"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), index=True)
    subject_id = Column(Integer, ForeignKey("story_entities.id"))
    verb = Column(String, index=True)
    object_id = Column(Integer, ForeignKey("story_entities.id"))

    # Optional metadata: timestamp/chapter context, unresolved flag, sentiment
    metadata_json = Column(JSON, nullable=True)
    source_node_id = Column(Integer, ForeignKey("story_nodes.id"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    subject = relationship(
        "StoryEntity", foreign_keys=[subject_id], backref="subject_relations"
    )
    target_object = relationship(
        "StoryEntity", foreign_keys=[object_id], backref="object_relations"
    )


class CommunitySummary(Base):
    __tablename__ = "community_summaries"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), index=True)
    level = Column(
        Integer, default=0
    )  # 0: scene cluster, 1: chapter, 2: global lore arc
    summary_text = Column(Text)

    # Subgraph identifiers, list of entity IDs inside this community
    entity_ids = Column(JSON, nullable=True)

    embedding_vector = Column(Vector(1536), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    project = relationship("Project", backref="communities")
