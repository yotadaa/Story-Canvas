import os
import re
from typing import List, Dict, Any, Optional

from openai import OpenAI

API_KEY = os.getenv("OPENAI_API_KEY") or os.getenv("OPENAI_API")
SUGGEST_MODEL = os.getenv("OPENAI_SUGGEST_MODEL", "gpt-4o-mini")
EMBED_MODEL = os.getenv("OPENAI_EMBED_MODEL", "text-embedding-3-small")
client = OpenAI(api_key=API_KEY) if API_KEY else None

TOKEN_PATTERN = re.compile(r"\b[\w']+\b", re.UNICODE)
FALLBACK_SUGGESTIONS = [
    "Suddenly, a loud crash echoed from the hallway.",
    "He realized he had left the letter on the counter.",
    "A stranger approached them with a stern look.",
]
MAX_PARAGRAPH_LOOKBACK = 200
MAX_PARAGRAPH_EXCERPT = 220
RECENT_PARAGRAPH_LIMIT = 3
RELATED_ENTITY_LIMIT = 4
STORY_RAG_LIMIT = 5
STORY_RAG_CANDIDATES = 200


def _tokenize(text: str) -> List[str]:
    if not text:
        return []
    return TOKEN_PATTERN.findall(text.lower())


def _similarity_score(base_set: set[str], text: str) -> int:
    if not base_set or not text:
        return 0
    words = set(_tokenize(text))
    return sum(1 for word in words if word in base_set)


def _format_excerpt(text: str, limit: int = MAX_PARAGRAPH_EXCERPT) -> str:
    cleaned = " ".join(text.split())
    if len(cleaned) <= limit:
        return cleaned
    truncated = cleaned[:limit].rstrip()
    if " " in truncated:
        truncated = truncated.rsplit(" ", 1)[0]
    return f"{truncated}…"


def _parse_numbered_response(text: str) -> List[str]:
    lines = []
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        match = re.match(r"^\d+[\.\)]\s*(.+)", stripped)
        if match:
            lines.append(match.group(1).strip())
    if not lines:
        fallback = [line.strip() for line in text.splitlines() if line.strip()]
        return fallback[:3]
    return lines[:3]


def _cosine_similarity(a: List[float], b: List[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = sum(x * x for x in a) ** 0.5
    norm_b = sum(y * y for y in b) ** 0.5
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


def _get_embedding(text: str) -> Optional[List[float]]:
    if not client or not text:
        return None
    try:
        response = client.embeddings.create(model=EMBED_MODEL, input=text)
        return response.data[0].embedding
    except Exception as e:
        print(f"Embedding Error: {e}")
        return None


def _get_embeddings(texts: List[str]) -> List[Optional[List[float]]]:
    if not client or not texts:
        return [None for _ in texts]
    try:
        response = client.embeddings.create(model=EMBED_MODEL, input=texts)
        embeddings = [item.embedding for item in response.data]
        if len(embeddings) != len(texts):
            return [None for _ in texts]
        return embeddings
    except Exception as e:
        print(f"Embedding Batch Error: {e}")
        return [None for _ in texts]


def _build_suggestion_prompt(
    context: str,
    recent_paragraphs: List[Dict[str, Any]],
    rag_paragraphs: List[Dict[str, Any]],
    story_paragraphs: List[Dict[str, Any]],
    characters: List[str],
    locations: List[str],
) -> str:
    sections: List[str] = []
    if context:
        sections.append(f"Story context:\n{context.strip()}")

    if recent_paragraphs:
        formatted = []
        for idx, paragraph in enumerate(recent_paragraphs, start=1):
            excerpt = paragraph.get("excerpt", "")
            formatted.append(f"{idx}. {excerpt}")
        sections.append("Recent paragraphs (for reference only):\n" + "\n".join(formatted))

    if rag_paragraphs:
        formatted = []
        for idx, paragraph in enumerate(rag_paragraphs, start=1):
            source = paragraph.get("source") or "Reference"
            score = paragraph.get("score", 0)
            excerpt = paragraph.get("excerpt", "")
            formatted.append(f"{idx}. [{source} | score {score:.0f}] {excerpt}")
        sections.append("Relevant passages:\n" + "\n".join(formatted))

    if story_paragraphs:
        formatted = []
        for idx, paragraph in enumerate(story_paragraphs, start=1):
            score = paragraph.get("score", 0.0)
            excerpt = paragraph.get("excerpt", "")
            formatted.append(f"{idx}. [score {score:.3f}] {excerpt}")
        sections.append("Related story paragraphs:\n" + "\n".join(formatted))

    if characters:
        sections.append(
            "Characters:\n" + "\n".join(f"- {entry}" for entry in characters)
        )

    if locations:
        sections.append("Locations:\n" + "\n".join(f"- {entry}" for entry in locations))

    sections.append(
        "Instructions: Provide 3 fresh story continuation ideas for ONLY the current paragraph. "
        "Make each idea no longer than two sentences, keep them distinct, and format them as a numbered list (1., 2., 3.). "
        "Do NOT quote or reuse sentences from the Recent paragraphs or Relevant passages; use them only as background understanding. "
        "IMPORTANT: Write the ideas in the exact same language used in the Story context (e.g. if the context is in Indonesian, write in Indonesian)."
    )

    return "\n\n".join(sections)


def enhance_text(text: str, context: str = "") -> str:
    if not client:
        return f"✨ [Mock Enhanced]: {text}"

    prompt = f"""You are a creative writing assistant. Enhance the following text. Make it more descriptive, fix any grammar issues, and improve the flow.
{f"Context: {context}" if context else ""}
Text to enhance:
{text}
"""
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=300,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"LLM Error: {e}")
        return f"✨ [Error/Mock] {text}"


def suggest_next(
    context: str,
    recent_paragraphs: Optional[List[Dict[str, Any]]] = None,
    rag_paragraphs: Optional[List[Dict[str, Any]]] = None,
    story_paragraphs: Optional[List[Dict[str, Any]]] = None,
    characters: Optional[List[str]] = None,
    locations: Optional[List[str]] = None,
) -> List[str]:
    if not client:
        return FALLBACK_SUGGESTIONS

    recent_paragraphs = recent_paragraphs or []
    rag_paragraphs = rag_paragraphs or []
    story_paragraphs = story_paragraphs or []
    characters = characters or []
    locations = locations or []

    prompt = _build_suggestion_prompt(
        context,
        recent_paragraphs,
        rag_paragraphs,
        story_paragraphs,
        characters,
        locations,
    )

    try:
        response = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.75,
            max_tokens=220,
        )
        content = response.choices[0].message.content.strip()
        parsed = _parse_numbered_response(content)
        return parsed or [content]
    except Exception as e:
        print(f"LLM Error: {e}")
        return FALLBACK_SUGGESTIONS


def fetch_related_paragraphs(
    project_id: int, base_text: str, db, limit: int = 5
) -> List[Dict[str, Any]]:
    if not base_text:
        return []
    base_set = set(_tokenize(base_text))
    if not base_set:
        return []

    from ..databases import models

    rows = (
        db.query(models.FileParagraph, models.ProjectFile)
        .join(models.ProjectFile, models.FileParagraph.file)
        .filter(
            models.ProjectFile.project_id == project_id,
            models.FileParagraph.paragraph_text.isnot(None),
        )
        .order_by(models.FileParagraph.created_at.desc())
        .limit(MAX_PARAGRAPH_LOOKBACK)
    ).all()

    scored = []
    for paragraph, project_file in rows:
        score = _similarity_score(base_set, paragraph.paragraph_text)
        if score <= 0:
            continue
        scored.append(
            {
                "paragraph_id": paragraph.id,
                "source": project_file.name,
                "excerpt": _format_excerpt(paragraph.paragraph_text),
                "score": float(score),
            }
        )

    scored.sort(key=lambda item: item["score"], reverse=True)
    return scored[:limit]


def fetch_related_story_paragraphs(
    node_id: int, db, limit: int = STORY_RAG_LIMIT
) -> List[Dict[str, Any]]:
    from ..databases import models

    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        return []

    base_text = node.content or node.title or ""
    if not base_text:
        return []

    chapters = (
        db.query(models.Chapter)
        .filter(models.Chapter.project_id == node.project_id)
        .all()
    )
    chapter_order = {c.id: c.order_index for c in chapters}
    current_order = chapter_order.get(node.chapter_id, 0)

    eligible_chapter_ids = [
        c.id for c in chapters if c.order_index <= current_order
    ]

    query = db.query(models.StoryNode).filter(
        models.StoryNode.project_id == node.project_id,
        models.StoryNode.id != node_id,
    )
    if eligible_chapter_ids:
        query = query.filter(models.StoryNode.chapter_id.in_(eligible_chapter_ids))

    candidates = (
        query.order_by(models.StoryNode.created_at.desc())
        .limit(STORY_RAG_CANDIDATES)
        .all()
    )

    chapter_nodes_map = {}
    if eligible_chapter_ids:
        for chap_id in eligible_chapter_ids:
            chap_nodes = (
                db.query(models.StoryNode)
                .filter(models.StoryNode.chapter_id == chap_id)
                .order_by(models.StoryNode.pos_y.asc(), models.StoryNode.created_at.asc())
                .all()
            )
            chapter_nodes_map[chap_id] = chap_nodes

    base_emb = list(node.embedding_vector) if node.embedding_vector is not None else _get_embedding(base_text)
    if base_emb and node.embedding_vector is None:
        node.embedding_vector = base_emb
        db.add(node)
    base_set = set(_tokenize(base_text))
    missing_items = []
    missing_texts = []
    for item in candidates:
        text = item.content or item.title or ""
        if not text:
            continue
        if item.embedding_vector is None and base_emb is not None:
            missing_items.append(item)
            missing_texts.append(text)

    if missing_items:
        batch_embeddings = _get_embeddings(missing_texts)
        for item, emb in zip(missing_items, batch_embeddings):
            if emb:
                item.embedding_vector = emb
                db.add(item)

    scored = []
    for item in candidates:
        text = item.content or item.title or ""
        if not text:
            continue
        if base_emb is not None and item.embedding_vector is not None:
            score = _cosine_similarity(base_emb, list(item.embedding_vector))
        else:
            score = float(_similarity_score(base_set, text))
        if score <= 0:
            continue
        chap_id = item.chapter_id
        chap_nodes = chapter_nodes_map.get(chap_id, [])
        paragraph_index = (chap_nodes.index(item) + 1) if item in chap_nodes else None
        chapter = next((c for c in chapters if c.id == chap_id), None)
        scored.append(
            {
                "node_id": item.id,
                "excerpt": _format_excerpt(text),
                "score": float(score),
                "chapter_title": chapter.title if chapter else "Untitled Chapter",
                "chapter_order": chapter.order_index if chapter else 0,
                "paragraph_index": paragraph_index,
            }
        )

    if missing_items or (node.embedding_vector is None and base_emb is not None):
        db.commit()

    scored.sort(key=lambda item: item["score"], reverse=True)
    return scored[:limit]


def fetch_recent_paragraphs(node_id: int, db, limit: int = RECENT_PARAGRAPH_LIMIT) -> List[Dict[str, Any]]:
    from ..databases import models

    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        return []

    query = db.query(models.StoryNode).filter(models.StoryNode.project_id == node.project_id)
    if node.chapter_id:
        query = query.filter(models.StoryNode.chapter_id == node.chapter_id)

    nodes = (
        query.order_by(models.StoryNode.pos_y.asc(), models.StoryNode.created_at.asc())
        .all()
    )
    if not nodes:
        return []

    idx = next((i for i, item in enumerate(nodes) if item.id == node_id), None)
    if idx is None:
        return []

    recent_nodes = nodes[max(0, idx - limit):idx]
    chapter = db.query(models.Chapter).filter(models.Chapter.id == node.chapter_id).first()
    chapter_title = chapter.title if chapter else "Untitled Chapter"
    chapter_order = chapter.order_index if chapter else 0
    return [
        {
            "node_id": item.id,
            "excerpt": _format_excerpt(item.content or item.title or ""),
            "chapter_title": chapter_title,
            "chapter_order": chapter_order,
            "paragraph_index": (nodes.index(item) + 1) if item in nodes else None,
        }
        for item in recent_nodes
        if item.content or item.title
    ]


def gather_characters_summary(
    project_id: int,
    db,
    base_text: str = "",
    node_id: Optional[int] = None,
    limit: int = RELATED_ENTITY_LIMIT,
) -> List[str]:
    from ..databases import models

    characters = db.query(models.Character).filter(models.Character.project_id == project_id).all()
    node_character_ids = set()
    if node_id is not None:
        node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
        if node:
            node_character_ids.update([c.id for c in node.characters])
            if isinstance(node.metadata_json, dict):
                meta_char = node.metadata_json.get("character")
                if meta_char:
                    node_character_ids.add(int(meta_char))

    base_set = set(_tokenize(base_text))
    scored = []
    for char in characters:
        name_tokens = set(_tokenize(char.name))
        score = _similarity_score(base_set, char.name)
        if char.id in node_character_ids:
            score += 3
        if name_tokens & base_set:
            score += 1
        if score <= 0:
            continue
        scored.append((score, char))

    scored.sort(key=lambda item: item[0], reverse=True)
    selected = [char for _, char in scored[:limit]]

    summaries = []
    for char in selected:
        description = char.description or ""
        metadata = (
            char.personality_json if isinstance(char.personality_json, dict) else {}
        )
        extras = []
        if metadata.get("role"):
            extras.append(f"role: {metadata.get('role')}")
        if metadata.get("goals"):
            extras.append(f"goals: {metadata.get('goals')}")
        if metadata.get("relation"):
            extras.append(f"relation: {metadata.get('relation')}")

        extra_content = f" ({', '.join(extras)})" if extras else ""
        label = description or metadata.get("personality") or "No description yet."
        summaries.append(f"{char.name} — {label}{extra_content}")

    return summaries


def gather_locations_summary(
    project_id: int,
    db,
    base_text: str = "",
    limit: int = RELATED_ENTITY_LIMIT,
) -> List[str]:
    from ..databases import models

    locations = db.query(models.Location).filter(models.Location.project_id == project_id).all()
    base_set = set(_tokenize(base_text))
    scored = []
    for place in locations:
        score = _similarity_score(base_set, place.name)
        if score <= 0:
            continue
        scored.append((score, place))
    scored.sort(key=lambda item: item[0], reverse=True)
    selected = [place for _, place in scored[:limit]]

    summaries = []
    for place in selected:
        descriptor = (
            place.description or place.importance or place.climate or "No details yet."
        )
        summaries.append(f"{place.name} — {descriptor}")
    return summaries


def build_story_context(node_id: int, db) -> str:
    from ..databases.models import StoryNode

    # "scope suggestion hanya untuk 1 paragraf, jadi konten paragraf lain jangan muncul"
    node = db.query(StoryNode).filter(StoryNode.id == node_id).first()
    if not node:
        return ""

    return node.content or node.title or ""
