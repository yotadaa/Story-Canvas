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
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    projects = relationship("Project", back_populates="owner")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String, index=True)
    description = Column(Text, nullable=True)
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
    files = relationship(
        "ProjectFile", back_populates="project", cascade="all, delete-orphan"
    )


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


class StoryNode(Base):
    __tablename__ = "story_nodes"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    type = Column(Enum(NodeType), default=NodeType.narration)
    title = Column(String, nullable=True)
    content = Column(Text, nullable=True)
    pos_x = Column(Float, default=0.0)
    pos_y = Column(Float, default=0.0)
    color = Column(String, nullable=True)
    metadata_json = Column(JSON, nullable=True)  # Tone, POVs, tags
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", back_populates="nodes")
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

    project = relationship("Project", back_populates="characters")
    nodes = relationship(
        "StoryNode", secondary=node_character_map, back_populates="characters"
    )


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
    embedding_vector = Column(JSON, nullable=True)  # JSON for vector in MVP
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
