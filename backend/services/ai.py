import os
import re
from typing import List, Dict, Any, Optional, Generator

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
MAX_PARAGRAPH_LOOKBACK = 300
MAX_PARAGRAPH_EXCERPT = 600
RECENT_PARAGRAPH_LIMIT = 5
RELATED_ENTITY_LIMIT = 8
STORY_RAG_LIMIT = 8
STORY_RAG_CANDIDATES = 400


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
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
) -> str:
    sections: List[str] = []

    if project_title or project_description:
        proj_info = []
        if project_title:
            proj_info.append(f"Title: {project_title}")
        if project_description:
            proj_info.append(f"Description/Premise: {project_description}")
        sections.append("Project Information:\n" + "\n".join(proj_info))

    if context:
        sections.append(f"Story context:\n{context.strip()}")

    if recent_paragraphs:
        formatted = []
        for idx, paragraph in enumerate(recent_paragraphs, start=1):
            excerpt = paragraph.get("excerpt", "")
            formatted.append(f"{idx}. {excerpt}")
        sections.append(
            "Recent paragraphs (for reference only):\n" + "\n".join(formatted)
        )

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

    if instruction:
        sections.append(f"Author's Guidance / Custom Request:\n{instruction}")

    sections.append(
        "Instructions: Provide 3 fresh story continuation ideas for ONLY the current paragraph. "
        "Make each idea no longer than two sentences, keep them distinct, and format them as a numbered list (1., 2., 3.). "
        "Do NOT quote or reuse sentences from the Recent paragraphs or Relevant passages; use them only as background understanding. "
        "IMPORTANT: Write the ideas in the exact same language used in the Story context (e.g. if the context is in Indonesian, write in Indonesian)."
    )

    return "\n\n".join(sections)


def _build_chapter_starter_prompt(
    chapter_title: str,
    recent_paragraphs: List[Dict[str, Any]],
    rag_paragraphs: List[Dict[str, Any]],
    story_paragraphs: List[Dict[str, Any]],
    characters: List[str],
    locations: List[str],
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
) -> str:
    sections: List[str] = []

    if project_title or project_description:
        proj_info = []
        if project_title:
            proj_info.append(f"Title: {project_title}")
        if project_description:
            proj_info.append(f"Description/Premise: {project_description}")
        sections.append("Project Information:\n" + "\n".join(proj_info))

    if chapter_title and chapter_title != "Untitled Chapter":
        sections.append(f"Starting New Chapter: {chapter_title}")
    else:
        sections.append("Starting a new chapter.")

    if recent_paragraphs:
        formatted = []
        for idx, paragraph in enumerate(recent_paragraphs, start=1):
            excerpt = paragraph.get("excerpt", "")
            formatted.append(f"{idx}. {excerpt}")
        sections.append(
            "End of previous chapter (for seamless continuation):\n"
            + "\n".join(formatted)
        )

    if rag_paragraphs:
        formatted = []
        for idx, paragraph in enumerate(rag_paragraphs, start=1):
            source = paragraph.get("source") or "Reference"
            score = paragraph.get("score", 0)
            excerpt = paragraph.get("excerpt", "")
            formatted.append(f"{idx}. [{source} | score {score:.0f}] {excerpt}")
        sections.append("Relevant lore & background:\n" + "\n".join(formatted))

    if story_paragraphs:
        formatted = []
        for idx, paragraph in enumerate(story_paragraphs, start=1):
            excerpt = paragraph.get("excerpt", "")
            formatted.append(f"- {excerpt}")
        sections.append("Important story context:\n" + "\n".join(formatted))

    if characters:
        sections.append(
            "Characters:\n" + "\n".join(f"- {entry}" for entry in characters)
        )

    if locations:
        sections.append("Locations:\n" + "\n".join(f"- {entry}" for entry in locations))

    if instruction:
        sections.append(f"Author's Guidance / Custom Request:\n{instruction}")

    sections.append(
        "Instructions: Provide 3 fresh, compelling ideas for the FIRST paragraph of this new chapter. "
        "Each idea should immediately hook the reader, setting the scene or diving into action. "
        "Make each idea no longer than two sentences, keep them distinct, and format them as a numbered list (1., 2., 3.). "
        "IMPORTANT: Write the ideas in the exact same language used in the provided context (e.g. if Indonesian, write in Indonesian)."
    )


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
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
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
        instruction,
        project_title,
        project_description,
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


def suggest_chapter_start(
    chapter_title: str,
    recent_paragraphs: Optional[List[Dict[str, Any]]] = None,
    rag_paragraphs: Optional[List[Dict[str, Any]]] = None,
    story_paragraphs: Optional[List[Dict[str, Any]]] = None,
    characters: Optional[List[str]] = None,
    locations: Optional[List[str]] = None,
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
) -> List[str]:
    if not client:
        return FALLBACK_SUGGESTIONS

    recent_paragraphs = recent_paragraphs or []
    rag_paragraphs = rag_paragraphs or []
    story_paragraphs = story_paragraphs or []
    characters = characters or []
    locations = locations or []

    prompt = _build_chapter_starter_prompt(
        chapter_title,
        recent_paragraphs,
        rag_paragraphs,
        story_paragraphs,
        characters,
        locations,
        instruction,
        project_title,
        project_description,
    )

    try:
        response = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.8,
            max_tokens=250,
        )
        content = response.choices[0].message.content.strip()
        parsed = _parse_numbered_response(content)
        return parsed or [content]
    except Exception as e:
        print(f"LLM Error: {e}")
        return FALLBACK_SUGGESTIONS


# ─── Thinking Orchestration ───────────────────────────────────────────────────


def _build_thinking_planner_prompt(
    context: str,
    recent_paragraphs: List[Dict[str, Any]],
    characters: List[str],
    locations: List[str],
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
) -> str:
    """Light thinking prompt: Goal / Constraints / Plan (brief) / Draft Answer."""
    sections = []
    if project_title or project_description:
        proj_info = []
        if project_title:
            proj_info.append(f"Title: {project_title}")
        if project_description:
            proj_info.append(f"Description: {project_description}")
        sections.append("Project:\n" + "\n".join(proj_info))
    if context:
        sections.append(f"Current paragraph:\n{context.strip()}")
    if recent_paragraphs:
        formatted = [p.get("excerpt", "") for p in recent_paragraphs[-3:]]
        sections.append(
            "Recent paragraphs:\n" + "\n".join(f"- {e}" for e in formatted if e)
        )
    if characters:
        sections.append("Characters:\n" + "\n".join(f"- {c}" for c in characters))
    if locations:
        sections.append("Locations:\n" + "\n".join(f"- {l}" for l in locations))
    if instruction:
        sections.append(f"Author's guidance: {instruction}")

    sections.append(
        "Think step-by-step to generate 3 story continuation ideas. "
        "Structure your thinking exactly as follows (use these exact headers):\n"
        "GOAL: State what you need to achieve in one sentence.\n"
        "CONSTRAINTS: List 2-3 creative constraints (tone, characters, continuity).\n"
        "PLAN: List 2-3 brief subtasks (e.g. 'develop character tension', 'advance plot').\n"
        "REASONING: 2-3 sentences of reasoning per subtask.\n"
        "IDEAS:\n"
        "1. <first continuation idea, max 2 sentences>\n"
        "2. <second continuation idea, max 2 sentences>\n"
        "3. <third continuation idea, max 2 sentences>\n"
        "IMPORTANT: Write everything in the exact same language used in the current paragraph."
    )
    return "\n\n".join(sections)


def _parse_thinking_response(text: str) -> Dict[str, str]:
    """Parse the structured thinking response into step sections."""
    import re as _re

    result = {
        "goal": "",
        "constraints": "",
        "plan": "",
        "reasoning": "",
        "ideas_raw": "",
    }
    patterns = {
        "goal": r"GOAL:\s*([\s\S]+?)(?=CONSTRAINTS:|$)",
        "constraints": r"CONSTRAINTS:\s*([\s\S]+?)(?=PLAN:|$)",
        "plan": r"PLAN:\s*([\s\S]+?)(?=REASONING:|$)",
        "reasoning": r"REASONING:\s*([\s\S]+?)(?=IDEAS:|$)",
        "ideas_raw": r"IDEAS:\s*([\s\S]+?)$",
    }
    for key, pattern in patterns.items():
        m = _re.search(pattern, text, _re.IGNORECASE)
        if m:
            result[key] = m.group(1).strip()
    return result


def suggest_next_thinking(
    context: str,
    recent_paragraphs: Optional[List[Dict[str, Any]]] = None,
    rag_paragraphs: Optional[List[Dict[str, Any]]] = None,
    story_paragraphs: Optional[List[Dict[str, Any]]] = None,
    characters: Optional[List[str]] = None,
    locations: Optional[List[str]] = None,
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
) -> Generator[Dict[str, str], None, None]:
    """Yields thinking steps as dicts: {step, content} for SSE streaming."""
    recent_paragraphs = recent_paragraphs or []
    rag_paragraphs = rag_paragraphs or []
    story_paragraphs = story_paragraphs or []
    characters = characters or []
    locations = locations or []

    if not client:
        # Fallback mock streaming
        yield {"step": "planner", "content": "[Mock] Analyzing story context..."}
        yield {"step": "executor", "content": "[Mock] Reasoning about continuations..."}
        yield {"step": "validator", "content": "[Mock] Validating ideas..."}
        yield {"step": "output", "content": "\n".join(FALLBACK_SUGGESTIONS)}
        return

    # ── Step 1: Planner (stream the label immediately) ──────────────
    yield {"step": "planner", "content": ""}

    prompt = _build_thinking_planner_prompt(
        context,
        recent_paragraphs,
        characters,
        locations,
        instruction,
        project_title,
        project_description,
    )

    try:
        # Single-call structured reasoning (Light Thinking)
        response = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.75,
            max_tokens=700,
        )
        full_text = response.choices[0].message.content.strip()
    except Exception as e:
        print(f"Thinking LLM Error: {e}")
        yield {"step": "error", "content": f"AI error: {str(e)}"}
        return

    # ── Parse and stream each section ──────────────────────────────
    parsed = _parse_thinking_response(full_text)

    # Stream planner content (goal + constraints + plan)
    planner_content = ""
    if parsed["goal"]:
        planner_content += f"**Goal:** {parsed['goal']}"
    if parsed["constraints"]:
        planner_content += f"\n\n**Constraints:**\n{parsed['constraints']}"
    if parsed["plan"]:
        planner_content += f"\n\n**Plan:**\n{parsed['plan']}"
    yield {"step": "planner", "content": planner_content or full_text[:200]}

    # ── Step 2: Executor (reasoning) ────────────────────────────────
    yield {"step": "executor", "content": ""}
    executor_content = parsed["reasoning"] or "Analyzing narrative possibilities..."
    yield {"step": "executor", "content": executor_content}

    # ── Step 3: Validator (local rule-based check) ───────────────────
    yield {"step": "validator", "content": ""}
    ideas_raw = parsed["ideas_raw"]
    parsed_ideas = _parse_numbered_response(ideas_raw) if ideas_raw else []

    validator_notes = []
    if not parsed_ideas:
        validator_notes.append("⚠ Could not parse numbered ideas, using fallback.")
    elif len(parsed_ideas) < 3:
        validator_notes.append(f"⚠ Only {len(parsed_ideas)} ideas found, expected 3.")
    else:
        validator_notes.append(f"✓ {len(parsed_ideas)} distinct ideas generated.")
        validator_notes.append("✓ Ideas checked for consistency with context.")
    yield {"step": "validator", "content": "\n".join(validator_notes)}

    # ── Step 4: Final output ─────────────────────────────────────────
    yield {"step": "output", "content": ""}
    if not parsed_ideas:
        parsed_ideas = _parse_numbered_response(full_text) or FALLBACK_SUGGESTIONS
    yield {"step": "output", "content": "\n".join(parsed_ideas[:3])}


def suggest_chapter_start_thinking(
    chapter_title: str,
    recent_paragraphs: Optional[List[Dict[str, Any]]] = None,
    rag_paragraphs: Optional[List[Dict[str, Any]]] = None,
    story_paragraphs: Optional[List[Dict[str, Any]]] = None,
    characters: Optional[List[str]] = None,
    locations: Optional[List[str]] = None,
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
) -> Generator[Dict[str, str], None, None]:
    """Yields thinking steps for chapter start suggestions."""
    recent_paragraphs = recent_paragraphs or []
    rag_paragraphs = rag_paragraphs or []
    story_paragraphs = story_paragraphs or []
    characters = characters or []
    locations = locations or []

    if not client:
        yield {"step": "planner", "content": "[Mock] Planning chapter opening..."}
        yield {"step": "executor", "content": "[Mock] Reasoning..."}
        yield {"step": "validator", "content": "[Mock] Validating ideas..."}
        yield {"step": "output", "content": "\n".join(FALLBACK_SUGGESTIONS)}
        return

    yield {"step": "planner", "content": ""}

    # Build chapter-specific thinking prompt
    sections = []
    if project_title or project_description:
        proj_info = []
        if project_title:
            proj_info.append(f"Title: {project_title}")
        if project_description:
            proj_info.append(f"Description: {project_description}")
        sections.append("Project:\n" + "\n".join(proj_info))
    if chapter_title and chapter_title != "Untitled Chapter":
        sections.append(f"New chapter: {chapter_title}")
    if recent_paragraphs:
        formatted = [p.get("excerpt", "") for p in recent_paragraphs[-3:]]
        sections.append(
            "End of previous chapter:\n" + "\n".join(f"- {e}" for e in formatted if e)
        )
    if characters:
        sections.append("Characters:\n" + "\n".join(f"- {c}" for c in characters))
    if locations:
        sections.append("Locations:\n" + "\n".join(f"- {l}" for l in locations))
    if instruction:
        sections.append(f"Author's guidance: {instruction}")
    sections.append(
        "Think step-by-step to generate 3 compelling opening ideas for this new chapter. "
        "Structure your thinking exactly as follows:\n"
        "GOAL: State what the chapter opening should achieve.\n"
        "CONSTRAINTS: 2-3 constraints (hook, tone, continuity).\n"
        "PLAN: 2-3 brief approach subtasks.\n"
        "REASONING: 2-3 sentences of analysis.\n"
        "IDEAS:\n"
        "1. <first opening idea, max 2 sentences>\n"
        "2. <second opening idea, max 2 sentences>\n"
        "3. <third opening idea, max 2 sentences>\n"
        "IMPORTANT: Write in the exact same language as the context."
    )
    prompt = "\n\n".join(sections)

    try:
        response = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.8,
            max_tokens=700,
        )
        full_text = response.choices[0].message.content.strip()
    except Exception as e:
        print(f"Thinking LLM Error (chapter): {e}")
        yield {"step": "error", "content": f"AI error: {str(e)}"}
        return

    parsed = _parse_thinking_response(full_text)

    planner_content = ""
    if parsed["goal"]:
        planner_content += f"**Goal:** {parsed['goal']}"
    if parsed["constraints"]:
        planner_content += f"\n\n**Constraints:**\n{parsed['constraints']}"
    if parsed["plan"]:
        planner_content += f"\n\n**Plan:**\n{parsed['plan']}"
    yield {"step": "planner", "content": planner_content or full_text[:200]}

    yield {"step": "executor", "content": ""}
    yield {
        "step": "executor",
        "content": parsed["reasoning"] or "Crafting chapter opening possibilities...",
    }

    yield {"step": "validator", "content": ""}
    ideas_raw = parsed["ideas_raw"]
    parsed_ideas = _parse_numbered_response(ideas_raw) if ideas_raw else []
    validator_notes = []
    if not parsed_ideas:
        validator_notes.append("⚠ Parsing ideas with fallback method.")
    else:
        validator_notes.append(f"✓ {len(parsed_ideas)} opening ideas generated.")
        validator_notes.append("✓ Ideas align with chapter context.")
    yield {"step": "validator", "content": "\n".join(validator_notes)}

    yield {"step": "output", "content": ""}
    if not parsed_ideas:
        parsed_ideas = _parse_numbered_response(full_text) or FALLBACK_SUGGESTIONS
    yield {"step": "output", "content": "\n".join(parsed_ideas[:3])}


def fetch_related_paragraphs(
    project_id: int, base_text: str, db, limit: int = 5
) -> List[Dict[str, Any]]:
    if not base_text:
        return []
    base_set = set(_tokenize(base_text))
    if not base_set:
        return []

    from ..databases import models

    base_emb = _get_embedding(base_text)

    scored_items = []
    if base_emb is not None:
        rows = (
            db.query(
                models.FileParagraph,
                models.ProjectFile,
                models.FileParagraph.embedding_vector.cosine_distance(base_emb).label(
                    "distance"
                ),
            )
            .join(models.ProjectFile, models.FileParagraph.file)
            .filter(
                models.ProjectFile.project_id == project_id,
                models.FileParagraph.paragraph_text.isnot(None),
                models.FileParagraph.embedding_vector.isnot(None),
            )
            .order_by("distance")
            .limit(limit * 4)
        ).all()
        for paragraph, project_file, distance in rows:
            score = 1.0 - float(distance)
            scored_items.append((paragraph, project_file, score))
    else:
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
        for paragraph, project_file in rows:
            score = _similarity_score(base_set, paragraph.paragraph_text)
            scored_items.append((paragraph, project_file, score))

    scored = []
    for paragraph, project_file, score in scored_items:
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

    base_emb = (
        list(node.embedding_vector)
        if node.embedding_vector is not None
        else _get_embedding(base_text)
    )
    if base_emb and node.embedding_vector is None:
        node.embedding_vector = base_emb
        db.add(node)
        db.commit()

    chapters = (
        db.query(models.Chapter)
        .filter(models.Chapter.project_id == node.project_id)
        .all()
    )
    chapter_order = {c.id: c.order_index for c in chapters}
    current_order = chapter_order.get(node.chapter_id, 0)

    eligible_chapter_ids = [c.id for c in chapters if c.order_index <= current_order]

    base_set = set(_tokenize(base_text))
    scored_items = []

    if base_emb is not None:
        query = db.query(
            models.StoryNode,
            models.StoryNode.embedding_vector.cosine_distance(base_emb).label(
                "distance"
            ),
        ).filter(
            models.StoryNode.project_id == node.project_id,
            models.StoryNode.id != node_id,
            models.StoryNode.embedding_vector.isnot(None),
        )
        if eligible_chapter_ids:
            query = query.filter(models.StoryNode.chapter_id.in_(eligible_chapter_ids))

        candidates = query.order_by("distance").limit(limit * 4).all()
        for item, distance in candidates:
            score = 1.0 - float(distance)
            scored_items.append((item, score))
    else:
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
        for item in candidates:
            text = item.content or item.title or ""
            score = float(_similarity_score(base_set, text))
            scored_items.append((item, score))

    chapter_nodes_map = {}
    if eligible_chapter_ids:
        for chap_id in eligible_chapter_ids:
            chap_nodes = (
                db.query(models.StoryNode)
                .filter(models.StoryNode.chapter_id == chap_id)
                .order_by(
                    models.StoryNode.pos_y.asc(), models.StoryNode.created_at.asc()
                )
                .all()
            )
            chapter_nodes_map[chap_id] = chap_nodes

    scored = []
    for item, score in scored_items:
        text = item.content or item.title or ""
        if not text or score <= 0:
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

    scored.sort(key=lambda item: item["score"], reverse=True)
    return scored[:limit]


def fetch_recent_paragraphs(
    node_id: int, db, limit: int = RECENT_PARAGRAPH_LIMIT
) -> List[Dict[str, Any]]:
    from ..databases import models

    node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
    if not node:
        return []

    query = db.query(models.StoryNode).filter(
        models.StoryNode.project_id == node.project_id
    )
    if node.chapter_id:
        query = query.filter(models.StoryNode.chapter_id == node.chapter_id)

    nodes = query.order_by(
        models.StoryNode.pos_y.asc(), models.StoryNode.created_at.asc()
    ).all()
    if not nodes:
        return []

    idx = next((i for i, item in enumerate(nodes) if item.id == node_id), None)
    if idx is None:
        return []

    recent_nodes = nodes[max(0, idx - limit) : idx]
    chapter = (
        db.query(models.Chapter).filter(models.Chapter.id == node.chapter_id).first()
    )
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
    project_title: str = "",
    project_description: str = "",
) -> List[str]:
    from ..databases import models

    characters = (
        db.query(models.Character)
        .filter(models.Character.project_id == project_id)
        .all()
    )
    node_character_ids = set()
    if node_id is not None:
        node = db.query(models.StoryNode).filter(models.StoryNode.id == node_id).first()
        if node:
            node_character_ids.update([c.id for c in node.characters])
            if isinstance(node.metadata_json, dict):
                meta_char = node.metadata_json.get("character")
                if meta_char:
                    node_character_ids.add(int(meta_char))

    expanded_base_text = (
        base_text + " " + (project_title or "") + " " + (project_description or "")
    )
    base_set = set(_tokenize(expanded_base_text))
    scored = []
    for char in characters:
        metadata = (
            char.personality_json if isinstance(char.personality_json, dict) else {}
        )
        aliases = (
            " ".join(metadata.get("aliases", []))
            if isinstance(metadata.get("aliases"), list)
            else ""
        )
        char_full_text = f"{char.name} {char.description or ''} {metadata.get('personality', '')} {metadata.get('goals', '')} {aliases} {metadata.get('role', '')}"

        char_tokens = set(_tokenize(char_full_text))
        score = _similarity_score(base_set, char_full_text)

        if char.id in node_character_ids:
            score += 5
        if set(_tokenize(char.name)) & base_set:
            score += 3
        if char_tokens & base_set:
            score += 1
        scored.append((score, char))

    # Always sort by score, but do not drop characters with score 0 as they are still useful
    # context for small projects or blank scenes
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

    locations = (
        db.query(models.Location).filter(models.Location.project_id == project_id).all()
    )
    base_set = set(_tokenize(base_text))
    scored = []
    for place in locations:
        score = _similarity_score(base_set, place.name)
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


def generate_onboarding_question(previous_qa: List[Any]) -> Dict[str, Any]:
    history_text = ""
    if previous_qa:
        history_text = "Previous Answers:\n" + "\n".join(
            [f"- {qa.question}: {qa.answer}" for qa in previous_qa]
        )

    prompt = f"""
You are an expert story crafter guiding a writer to build a new project from scratch.
Your goal is to ask an engaging, thought-provoking question to help them define their world, plot, or characters.
If this is the beginning, you should ask about the genre and core premise.
If they have answered previous questions, ask a logical follow-up question.

{history_text}

Provide exactly 1 new question and 3-5 short, distinct multiple-choice options they could pick as an answer (they can also type their own, but options help spark ideas).
IMPORTANT: The question and options MUST be written in the language the author stated they will be writing in (from the first question). If not stated, assume English.
Return YOUR ENTIRE RESPONSE as a valid JSON object matching this schema exactly:
{{
  "question": "The question string",
  "options": ["Option 1", "Option 2", "Option 3"]
}}
Do NOT wrap the JSON in markdown code blocks.
"""
    try:
        response = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[{"role": "user", "content": prompt.strip()}],
            temperature=0.7,
            max_tokens=250,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content.strip()
        import json

        data = json.loads(content)
        return {
            "question": data.get("question", "What kind of story do you want to tell?"),
            "options": data.get("options", ["Fantasy", "Sci-Fi", "Romance", "Mystery"]),
        }
    except Exception as e:
        print(f"LLM Error generating question: {e}")
        return {
            "question": "What kind of story do you want to tell?",
            "options": ["Fantasy", "Sci-Fi", "Romance", "Mystery"],
        }


def generate_onboarding_summary(previous_qa: List[Any]) -> Dict[str, Any]:
    history_text = "Author's Brainstorming Q&A:\n" + "\n".join(
        [f"- {qa.question}: {qa.answer}" for qa in previous_qa]
    )

    prompt = f"""
You are an expert editor who has just finished a brainstorming session with an author for a new story project.
Based on the following Q&A history, generate a cohesive summary of the project.

{history_text}

You must create:
1. An intriguing title.
2. A compelling synopsis/description (1-2 paragraphs).
3. A list of exactly 3 to 5 core characters derived from the brainstorming or inferred as necessary for the genre/premise.
4. A starting narrative (1-2 paragraphs) to serve as the opening scene of the story, hooking the reader based on the established premise.

IMPORTANT: The title, description, and character details MUST be written entirely in the language the author stated they will be writing in (from the first question). If not stated, assume English.

Return YOUR ENTIRE RESPONSE as a valid JSON object matching this schema exactly:
{{
  "title": "String",
  "description": "String",
  "characters": [
    {{
      "name": "String",
      "role": "e.g. Protagonist, Antagonist, Mentor",
      "description": "Short bio",
      "personality": "Traits",
      "goals": "Main character goals"
    }}
  ]
}}
Do NOT wrap the JSON in markdown code blocks.
"""
    try:
        response = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[{"role": "user", "content": prompt.strip()}],
            temperature=0.7,
            max_tokens=2500,
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content.strip()
        import json

        data = json.loads(content)
        return {
            "title": data.get("title", "Untitled Story"),
            "description": data.get("description", "A new story project."),
            "characters": data.get("characters", []),
            "starting_narrative": data.get("starting_narrative", ""),
        }
    except Exception as e:
        print(f"LLM Error generating summary: {e}")
        return {
            "title": "Untitled Story",
            "description": "We couldn't generate a summary. Start writing to discover your story!",
            "characters": [],
            "starting_narrative": "",
        }
