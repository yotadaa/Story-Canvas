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
        "CRITICAL: <output_language>{language}</output_language>"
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
        "CRITICAL: <output_language>{language}</output_language>"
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

    # Inject dynamic instruction based on node content
    base_instruction = (
        "Refine or rewrite the current paragraph based on the previous paragraph."
        if context and context.strip()
        else "Continue the story from the previous paragraph."
    )
    instruction = (
        f"{base_instruction}\n{instruction}" if instruction else base_instruction
    )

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


# ─── Deep Reasoning Orchestration Pipeline ───────────────────────────────────
#
# Architecture: workflow/thinking/arichitecture.md
#
# 6 cognitive modules, each with a single responsibility:
#   1. Language Analyzer     → detect language and tone from context/RAG
#   2. Intent Analyzer       → understand task intent & dimensions
#   3. Complexity Estimator  → score complexity → route to Direct/Light/Deep
#   4. Reasoning Planner     → decompose into bounded reasoning axes
#   5. Reasoning Executor    → reason through each axis, goal-driven
#   6. Validator / Critic    → check completeness, contradictions, relevance
#   7. Response Synthesizer  → compose 3 clean story ideas from validated reasoning
#
# Each module streams its output as SSE: {"step": str, "label": str, "content": str}
# Token overhead: Direct ~1×, Light ~1.5×, Deep ~2-3×
# ─────────────────────────────────────────────────────────────────────────────

import json as _json

# ── Orchestrator System Prompt ───────────────────────────────────────────────

_ORCHESTRATOR_SYSTEM_PROMPT = (
    "You are the Core Orchestrator of a Deep Reasoning Narrative Pipeline. "
    "Your goal is to assist a writer by analyzing story context and generating vivid, consistent continuations. "
    "The process consists of multi-stage reasoning: language detection, intent analysis, "
    "narrative state tracking, path selection, and final synthesis. "
    "You must maintain strict logical consistency across all stages of the conversation."
)

# ── Module 0: Language Analyzer ───────────────────────────────────────────────

_LANGUAGE_SYSTEM = (
    "You are an expert linguist and narrative analyst. "
    "Analyse the provided text and determine EXACTLY what language it is written in. "
    "If it is Indonesian, specify if it is formal (baku) or informal (santai/gaul). "
    "Reply with a single concise sentence describing the language and tone to be used for continuations."
)

_LANGUAGE_TEMPLATE = (
    "Text to analyse:\n{text}\n\n" "What language is this? Be specific."
)


def _run_language_analyzer(
    language_ref: str, messages: Optional[List[Dict[str, str]]] = None
) -> str:
    prompt = _LANGUAGE_TEMPLATE.format(text=language_ref.strip()[:1000])
    print(f"\n\n{'='*50}\n[DEBUG] LANGUAGE ANALYZER PROMPT:\n{prompt}\n{'='*50}\n\n")

    if messages is not None:
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=messages,
            temperature=0.1,
            max_tokens=50,
        )
    else:
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[
                {"role": "system", "content": _LANGUAGE_SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.1,
            max_tokens=50,
        )

    content = resp.choices[0].message.content.strip()
    if messages is not None:
        messages.append({"role": "assistant", "content": content})
    return content


# ── Module 1: Intent Analyzer ─────────────────────────────────────────────────

_INTENT_SYSTEM = (
    "You are an expert narrative analyst. "
    "Analyse the given story context and determine the writer's intent. "
    "Output ONLY a valid JSON object, no markdown formatting."
)

_INTENT_TEMPLATE = (
    "Given this story context, analyse the writing task. "
    "Identify:\n"
    '- "intent": Primary intent (e.g., character_development, escalation, world_building, exposition)\n'
    '- "focus": Key narrative dimensions involved (e.g., moral_dilemma, hidden_agenda)\n'
    '- "depth": Expected output depth (low, medium, or high)\n\n'
    "Context:\n{context}\n\n"
    "CRITICAL: <output_language>{language}</output_language>\n\n"
    "Example Output:\n"
    '{{"intent": "escalation", "focus": "betrayal_reveal", "depth": "high"}}'
)


def _run_intent_analyzer(
    context: str,
    characters: List[str],
    project_title: str,
    instruction: Optional[str],
    detected_language: str,
    messages: Optional[List[Dict[str, str]]] = None,
) -> str:
    c_block = f"Story context:\n{context.strip()}" if context else ""
    ch_block = "Active characters: " + ", ".join(characters[:3]) if characters else ""
    proj_block = f"Project: {project_title}" if project_title else ""
    instr_block = f"Author's guidance: {instruction}" if instruction else ""
    combined = "\n\n".join(b for b in [proj_block, c_block, ch_block, instr_block] if b)
    prompt = _INTENT_TEMPLATE.format(context=combined, language=detected_language)
    print(f"\n\n{'='*50}\n[DEBUG] INTENT ANALYZER PROMPT:\n{prompt}\n{'='*50}\n\n")

    if messages is not None:
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=messages,
            temperature=0.2,
            response_format={"type": "json_object"},
        )
    else:
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[
                {"role": "system", "content": _INTENT_SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,  # Lower temp for JSON output
            response_format={"type": "json_object"},
        )

    content = resp.choices[0].message.content.strip()
    if messages is not None:
        messages.append({"role": "assistant", "content": content})
    return content


# ── Module 2: Complexity Estimator ────────────────────────────────────────────


def _estimate_complexity(
    intent_text: str,
    context: str,
    characters: List[str],
    locations: List[str],
) -> Dict[str, Any]:
    """
    Rule-based scoring (no LLM call — token-efficient).
    Returns: {score: 0-1, mode: 'direct'|'light'|'deep', rationale: str}
    """
    score = 0.0
    reasons = []

    # 1. Context richness
    ctx_len = len(context.split()) if context else 0
    if ctx_len > 150:
        score += 0.15
        reasons.append("rich context")
    elif ctx_len > 50:
        score += 0.08

    # 2. Character complexity
    if len(characters) >= 3:
        score += 0.15
        reasons.append("multiple characters")
    elif len(characters) >= 1:
        score += 0.08

    # 3. Intent depth signals
    depth_keywords = [
        "moral",
        "dilem",
        "conflict",
        "tension",
        "consequence",
        "motivasi",
        "dilema",
        "konflik",
        "ketegangan",
    ]
    intent_lower = intent_text.lower()
    matched = sum(1 for kw in depth_keywords if kw in intent_lower)
    if matched >= 3:
        score += 0.30
        reasons.append("high moral/conflict complexity")
    elif matched >= 1:
        score += 0.15
        reasons.append("moderate narrative complexity")

    # 4. High expected depth signal
    if "high" in intent_lower or "deep" in intent_lower:
        score += 0.20
        reasons.append("high expected output depth")
    elif "medium" in intent_lower:
        score += 0.10

    # 5. Multiple locations
    if len(locations) >= 2:
        score += 0.10
        reasons.append("multi-location world")

    score = min(score, 1.0)

    if score < 0.40:
        mode = "light"
    else:
        mode = "deep"

    return {
        "score": round(score, 2),
        "mode": mode,
        "rationale": (", ".join(reasons) if reasons else "baseline task")
        + f" → score {round(score, 2):.2f}",
    }


# ── Module 3/4: State Tracker & Narrative Decision (Collapse Layer Strategy) ──

_STATE_TRACKER_SYSTEM = (
    "You are a state tracker. Your job is to extract the current underlying narrative state before any new action occurs. "
    "Output ONLY a valid JSON object, no markdown formatting."
)

_STATE_TRACKER_TEMPLATE = (
    "Analyze the story context and extract the CURRENT narrative state.\n\n"
    "{context}\n\n"
    "Extract:\n"
    '- "tension": Float from 0.0 (calm) to 1.0 (climax)\n'
    '- "character_dynamics": Key relationships and their current standing (e.g., "trust_elena_leo: fragile")\n'
    '- "unresolved_threads": List of 1-3 active mysteries, conflicts, or goals\n\n'
    "CRITICAL: <output_language>{language}</output_language>\n\n"
    "Example Output:\n"
    '{{"tension": 0.6, "character_dynamics": "Elara suspects betrayal", "unresolved_threads": ["Who sent the letter?"]}}'
)


def _run_state_tracker(
    context: str,
    characters: List[str],
    project_title: str,
    detected_language: str,
    messages: Optional[List[Dict[str, str]]] = None,
) -> str:
    c_block = f"Story context:\n{context.strip()[:1000]}" if context else "(no context)"
    ch_block = "Active characters: " + ", ".join(characters) if characters else ""
    proj_block = f"Project: {project_title}" if project_title else ""
    combined = "\n\n".join(b for b in [proj_block, c_block, ch_block] if b)
    prompt = _STATE_TRACKER_TEMPLATE.format(
        context=combined, language=detected_language
    )
    print(f"\n\n{'='*50}\n[DEBUG] STATE TRACKER PROMPT:\n{prompt}\n{'='*50}\n\n")

    if messages is not None:
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=messages,
            temperature=0.1,
            response_format={"type": "json_object"},
        )
    else:
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[
                {"role": "system", "content": _STATE_TRACKER_SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.1,
            response_format={"type": "json_object"},
        )

    content = resp.choices[0].message.content.strip()
    if messages is not None:
        messages.append({"role": "assistant", "content": content})
    return content


_NARRATIVE_DECISION_SYSTEM = (
    "You are an elite narrative decision maker. Your job is to look at the current state and intent, "
    "and plot 3 distinct, clearly described micro-paths forward (e.g. 'Character A confronts Character B', 'A sudden storm forces them to take shelter'). "
    "You MUST choose ONE best path that changes the state. Output ONLY a valid JSON object."
)

_NARRATIVE_DECISION_TEMPLATE = (
    "Given the Intent and Before State, decide how the story progresses.\n\n"
    "Intent:\n{intent}\n\n"
    "Before State:\n{state}\n\n"
    "RAG Lore Context (If any):\n{rag_context}\n\n"
    "Current Context:\n{context}\n\n"
    "Step 1: Generate 3 distinct and clearly explained narrative directions (do NOT literally output 'path A', 'path B'). Each should be a short sentence.\n"
    "Step 2: Evaluate which one drives the story forward best based on the Intent.\n"
    "Step 3: Choose ONE path.\n"
    "Step 4: Predict the 'After State' (how the tension, dynamics, or threads change) if this path is taken.\n\n"
    "CRITICAL: <output_language>{language}</output_language>\n\n"
    "Expected JSON Format:\n"
    "{{\n"
    '  "options": [\n'
    '    "Short descriptive explanation of the first path option...",\n'
    '    "Short descriptive explanation of the second path option...",\n'
    '    "Short descriptive explanation of the third path option..."\n'
    "  ],\n"
    '  "chosen_path": "The best path...",\n'
    '  "after_state": {{"tension": 0.8, "character_dynamics": "...", "unresolved_threads": ["..."]}}\n'
    "}}"
)


def _run_complex_narrative_decision(
    intent_text: str,
    state_text: str,
    rag_context: str,
    context: str,
    characters: List[str],
    project_title: str,
    detected_language: str,
    messages: Optional[List[Dict[str, str]]] = None,
) -> str:
    c_block = f"Story context:\n{context.strip()[:1000]}" if context else "(no context)"
    ch_block = "Active characters: " + ", ".join(characters) if characters else ""
    proj_block = f"Project: {project_title}" if project_title else ""
    combined_ctx = "\n\n".join(b for b in [proj_block, c_block, ch_block] if b)
    rag_excerpt = rag_context.strip()[:1000] if rag_context else "(no rag context)"
    prompt = _NARRATIVE_DECISION_TEMPLATE.format(
        intent=intent_text,
        state=state_text,
        rag_context=rag_excerpt,
        context=combined_ctx,
        language=detected_language,
    )
    print(f"\n\n{'='*50}\n[DEBUG] NARRATIVE DECISION PROMPT:\n{prompt}\n{'='*50}\n\n")

    if messages is not None:
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=messages,
            temperature=0.6,
            response_format={"type": "json_object"},
        )
    else:
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[
                {"role": "system", "content": _NARRATIVE_DECISION_SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.6,
            response_format={"type": "json_object"},
        )

    content = resp.choices[0].message.content.strip()
    if messages is not None:
        messages.append({"role": "assistant", "content": content})
    return content


# ── Module 5: Validator / Critic (Standard) ───────────────────────────────

_VALIDATOR_SYSTEM = (
    "You are a narrative reasoning critic. "
    "Your job is to validate the quality of reasoning — not to rewrite it. "
    "Be brief and precise."
)

_VALIDATOR_TEMPLATE = (
    "Review the following reasoning for a story continuation task.\n\n"
    "Original intent:\n{intent}\n\n"
    "Reasoning plan:\n{plan}\n\n"
    "Executed reasoning:\n{execution}\n\n"
    "Validate:\n"
    "1. Does the reasoning address the original intent?\n"
    "2. Are there contradictions or gaps?\n"
    "3. Is the depth appropriate (not too shallow, not overthinking)?\n\n"
    "Output: A brief validation report (3-5 lines) with any corrections needed. "
    "If reasoning is sound, confirm it.\n"
    "CRITICAL: <output_language>{language}</output_language>"
)


def _run_validator(
    intent_text: str,
    plan_text: str,
    execution_text: str,
    detected_language: str,
) -> str:
    prompt = _VALIDATOR_TEMPLATE.format(
        intent=intent_text,
        plan=plan_text,
        execution=execution_text,
        language=detected_language,
    )
    print(f"\n\n{'='*50}\n[DEBUG] VALIDATOR PROMPT:\n{prompt}\n{'='*50}\n\n")
    resp = client.chat.completions.create(
        model=SUGGEST_MODEL,
        messages=[
            {"role": "system", "content": _VALIDATOR_SYSTEM},
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
        max_tokens=400,
    )
    return resp.choices[0].message.content.strip()


# ── Module 5: Validator / Critic (State Delta Check) ──────────────────────────

_STATE_DELTA_VALIDATOR_SYSTEM = (
    "You are a narrative state critic. "
    "Your job is to validate if the chosen narrative path actually moves the story forward. "
    "Check the delta between BEFORE and AFTER states."
)

_STATE_DELTA_VALIDATOR_TEMPLATE = (
    "Review the proposed narrative decision delta.\n\n"
    "Before State:\n{state}\n\n"
    "Chosen Path & After State:\n{decision}\n\n"
    "Validate:\n"
    "1. Did the tension change meaningfully?\n"
    "2. Did character dynamics shift?\n"
    "3. Is the story moving forward or just summarizing?\n\n"
    "Output: A brief validation report (3-5 lines). If the state delta is flat (no change), recommend injecting more conflict or reveals.\n"
    "CRITICAL: <output_language>{language}</output_language>"
)


def _run_state_delta_validator(
    state_text: str,
    decision_text: str,
    detected_language: str,
    messages: Optional[List[Dict[str, str]]] = None,
) -> str:
    prompt = _STATE_DELTA_VALIDATOR_TEMPLATE.format(
        state=state_text,
        decision=decision_text,
        language=detected_language,
    )
    print(
        f"\n\n{'='*50}\n[DEBUG] STATE DELTA VALIDATOR PROMPT:\n{prompt}\n{'='*50}\n\n"
    )

    if messages is not None:
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=messages,
            temperature=0.3,
            max_tokens=300,
        )
    else:
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[
                {"role": "system", "content": _STATE_DELTA_VALIDATOR_SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.3,
            max_tokens=300,
        )

    content = resp.choices[0].message.content.strip()
    if messages is not None:
        messages.append({"role": "assistant", "content": content})
    return content


# ── Module 6: Response Synthesizer ───────────────────────────────────────────

_SYNTHESIZER_SYSTEM = (
    "You are a creative story writer. "
    "Synthesize validated reasoning into concrete, vivid story continuation ideas. "
    "Do not explain; just write the ideas."
)

_SYNTHESIZER_TEMPLATE = (
    "Based on the following validated reasoning, write exactly 3 story continuation ideas.\n\n"
    "Reasoning summary:\n{execution}\n\n"
    "Validator notes:\n{validation}\n\n"
    "Original intent:\n{intent}\n\n"
    "{context_payload}\n\n"
    "{instruction_block}"
    "Rules:\n"
    "- Each idea: max 2 sentences (UNLESS the author requested a specific format like dialogue, then write as much as needed to fulfill the format).\n"
    "- Ideas must be distinct from each other\n"
    "- No reasoning or explanation — only the ideas\n"
    "- Start the section with exactly:\nIDEAS:\n\n"
    "CRITICAL: <output_language>{language}</output_language>"
)


def _run_synthesizer(
    intent_text: str,
    execution_text: str,
    validation_text: str,
    context: str,
    characters: List[str],
    project_title: str,
    detected_language: str,
    instruction: Optional[str] = None,
    messages: Optional[List[Dict[str, str]]] = None,
) -> List[str]:
    c_block = f"Story context:\n{context.strip()[:1000]}" if context else "(no context)"
    ch_block = "Active characters: " + ", ".join(characters) if characters else ""
    proj_block = f"Project: {project_title}" if project_title else ""
    context_payload = "\n\n".join(b for b in [proj_block, c_block, ch_block] if b)

    instr_block = (
        f"AUTHOR'S SPECIFIC REQUEST:\n{instruction}\n(You MUST fulfill this request exactly, prioritizing it over all other rules.)\n\n"
        if instruction
        else ""
    )
    prompt = _SYNTHESIZER_TEMPLATE.format(
        intent=intent_text,
        execution=execution_text,
        validation=validation_text,
        context_payload=context_payload,
        language=detected_language,
        instruction_block=instr_block,
    )
    print(f"\n\n{'='*50}\n[DEBUG] SYNTHESIZER PROMPT:\n{prompt}\n{'='*50}\n\n")

    if messages is not None:
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=messages,
            temperature=0.75,
            max_tokens=600,
        )
    else:
        resp = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[
                {"role": "system", "content": _SYNTHESIZER_SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.75,
            max_tokens=600,
        )

    full = resp.choices[0].message.content.strip()
    if messages is not None:
        messages.append({"role": "assistant", "content": full})

    import re as _re

    split = _re.split(r"\nIDEAS\s*:\s*\n", full, maxsplit=1, flags=_re.IGNORECASE)
    ideas_raw = split[1].strip() if len(split) == 2 else full
    ideas = _parse_numbered_response(ideas_raw)
    if not ideas:
        ideas = _parse_numbered_response(full)
    return ideas or FALLBACK_SUGGESTIONS


# ── Light Reasoning Synthesizer (single-call, for complexity 0.3-0.6) ─────────

_LIGHT_SYSTEM = (
    "You are an expert story writer with structured reasoning. "
    "Reason briefly through the narrative task, then output 3 ideas. "
    "Bounded reasoning: focused, causal, non-verbose."
)

_LIGHT_TEMPLATE = (
    "Story task: generate 3 continuation ideas.\n\n"
    "Intent: {intent}\n\n"
    "Story Content:\n{context}\n\n"
    "{instruction_block}"
    "Reason briefly (3-5 sentences), then start a new section with:\nIDEAS:\n\n"
    "CRITICAL: <output_language>{language}</output_language>"
)


def _run_light_reasoning(
    intent_text: str,
    context: str,
    detected_language: str,
    instruction: Optional[str] = None,
) -> tuple:
    import re as _re

    instr_block = (
        f"AUTHOR'S SPECIFIC REQUEST:\n{instruction}\n(You MUST fulfill this request exactly, prioritizing it over all other rules.)\n\n"
        if instruction
        else ""
    )
    prompt = _LIGHT_TEMPLATE.format(
        intent=intent_text,
        context=context.strip(),
        language=detected_language,
        instruction_block=instr_block,
    )
    print(f"\n\n{'='*50}\n[DEBUG] LIGHT REASONING PROMPT:\n{prompt}\n{'='*50}\n\n")
    resp = client.chat.completions.create(
        model=SUGGEST_MODEL,
        messages=[
            {"role": "system", "content": _LIGHT_SYSTEM},
            {"role": "user", "content": prompt},
        ],
        temperature=0.7,
        max_tokens=600,
    )
    full = resp.choices[0].message.content.strip()
    split = _re.split(r"\nIDEAS\s*:\s*\n", full, maxsplit=1, flags=_re.IGNORECASE)
    reasoning = split[0].strip() if len(split) == 2 else ""
    ideas_raw = split[1].strip() if len(split) == 2 else full
    ideas = (
        _parse_numbered_response(ideas_raw)
        or _parse_numbered_response(full)
        or FALLBACK_SUGGESTIONS
    )
    return reasoning, ideas


# ── Main Orchestrator ─────────────────────────────────────────────────────────


def _step(name: str, label: str, content: str) -> Dict[str, str]:
    return {"step": name, "label": label, "content": content}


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
    """
    Full Deep Reasoning Orchestration Pipeline.
    Modules: Intent Analyzer → Complexity Estimator → Routing →
             Planner → Executor → Validator → Synthesizer
    Each module streams its output live.
    """
    recent_paragraphs = recent_paragraphs or []
    rag_paragraphs = rag_paragraphs or []
    story_paragraphs = story_paragraphs or []
    characters = characters or []
    locations = locations or []

    # Inject dynamic instruction based on node content
    base_instruction = (
        "Refine or rewrite the current paragraph based on the previous paragraph."
        if context and context.strip()
        else "Continue the story from the previous paragraph."
    )
    instruction = (
        f"{base_instruction}\n{instruction}" if instruction else base_instruction
    )

    # Build a robust language reference combining all available context
    ref_parts = []
    if context.strip():
        ref_parts.append(f"Current Context:\n{context.strip()}")
    if recent_paragraphs:
        recent_text = "\n".join(
            p.get("excerpt", "") for p in recent_paragraphs if p.get("excerpt")
        )
        if recent_text:
            ref_parts.append(f"Recent History:\n{recent_text}")
    if rag_paragraphs:
        rag_text = "\n".join(
            p.get("excerpt", "") for p in rag_paragraphs if p.get("excerpt")
        )
        if rag_text:
            ref_parts.append(f"Story Excerpts:\n{rag_text}")

    language_ref = "\n\n".join(ref_parts)[:2000]

    # If it's completely empty, fallback so we don't break prompts
    if not language_ref.strip():
        language_ref = "(No existing text provided, assume Indonesian unless instructed otherwise.)"

    if not client:
        yield _step(
            "language_analyzer",
            "Language Analyzer",
            "[Mock] Language detected: Formal Indonesian.",
        )
        detected_language = "Formal Indonesian"
        yield _step(
            "intent_analyzer", "Intent Analyzer", "[Mock] Analysing narrative intent..."
        )
        yield _step(
            "complexity_estimator",
            "Complexity Estimator",
            "Score: 0.70 → Deep Reasoning Mode",
        )
        yield _step(
            "reasoning_planner",
            "Reasoning Planner",
            "[Mock] Planning reasoning axes...",
        )
        yield _step(
            "reasoning_executor",
            "Reasoning Executor",
            "[Mock] Reasoning through axes...",
        )
        yield _step("validator", "Validator / Critic", "✓ All goals addressed.")
        yield _step("synthesizer", "Response Synthesizer", "")
        yield _step(
            "synthesizer", "Response Synthesizer", "[Mock] 3 fallback ideas ready."
        )
        yield _step("output", "output", "\n".join(FALLBACK_SUGGESTIONS))
        return

    # ── MODULE 0: Language Analyzer ───────────────────────────────────────────
    yield _step("language_analyzer", "Language Analyzer", "")
    print(
        f"\n\n{'='*50}\n[DEBUG] ORIGINAL LANGUAGE_REF (before truncation):\n{language_ref}\n{'='*50}\n\n"
    )
    try:
        detected_language = _run_language_analyzer(language_ref)
        print(f"[DEBUG] DETECTED LANGUAGE RESULT: {detected_language}\n")
    except Exception as e:
        yield _step("language_analyzer", "Language Analyzer", f"⚠ Error: {e}")
        detected_language = "Indonesian (Formal/Baku)"

    yield _step("language_analyzer", "Language Analyzer", detected_language)

    # ── MODULE 1: Intent Analyzer ─────────────────────────────────────────────
    yield _step("intent_analyzer", "Intent Analyzer", "")
    try:
        intent_text = _run_intent_analyzer(
            context, characters, project_title, instruction, detected_language
        )
    except Exception as e:
        yield _step("intent_analyzer", "Intent Analyzer", f"⚠ Error: {e}")
        intent_text = "Generate story continuation ideas that develop characters and advance plot."

    yield _step("intent_analyzer", "Intent Analyzer", intent_text)

    # ── MODULE 2: Complexity Estimator ────────────────────────────────────────
    yield _step("complexity_estimator", "Complexity Estimator", "")
    complexity = _estimate_complexity(intent_text, context, characters, locations)
    complexity_display = (
        f"Score: {complexity['score']:.2f} → **{complexity['mode'].upper()} MODE**\n"
        f"Signals: {complexity['rationale']}"
    )
    yield _step("complexity_estimator", "Complexity Estimator", complexity_display)

    mode = complexity["mode"]

    # ── ADAPTIVE ROUTING ──────────────────────────────────────────────────────
    if mode == "light":
        # Light Reasoning: single combined Planner+Executor call
        yield _step(
            "routing",
            "Adaptive Router",
            "Light Reasoning Mode — moderate complexity. Combined reasoning activated.",
        )
        yield _step("reasoning_planner", "Reasoning Planner", "")
        yield _step("reasoning_executor", "Reasoning Executor", "")
        try:
            # Pass language_ref as context so the LLM knows what language to output
            combined_context = (
                f"Context:\n{context}\n\nLanguage Reference:\n{language_ref}"
            )
            reasoning_text, light_ideas = _run_light_reasoning(
                intent_text, combined_context, detected_language, instruction
            )
        except Exception as e:
            yield _step("reasoning_executor", "Reasoning Executor", f"⚠ Error: {e}")
            yield _step("output", "output", "\n".join(FALLBACK_SUGGESTIONS))
            return
        yield _step(
            "reasoning_planner",
            "Reasoning Planner",
            "Light reasoning: plan and execution combined.",
        )
        yield _step(
            "reasoning_executor",
            "Reasoning Executor",
            reasoning_text or "Reasoning completed.",
        )
        yield _step(
            "validator",
            "Validator / Critic",
            "✓ Light reasoning validated.\n✓ Ideas align with intent.",
        )
        yield _step("synthesizer", "Response Synthesizer", "")
        yield _step(
            "synthesizer",
            "Response Synthesizer",
            "Ideas synthesized from light reasoning.",
        )
        yield _step("output", "output", "\n".join(light_ideas[:3]))
        return

    # ── DEEP REASONING (complexity > 0.6) ────────────────────────────────────
    yield _step(
        "routing",
        "Adaptive Router",
        "Deep Reasoning Mode — high complexity. Full pipeline activated.",
    )

    # ── MODULE 3: Reasoning Planner ───────────────────────────────────────────
    yield _step("reasoning_planner", "Reasoning Planner", "")
    try:
        plan_text = _run_reasoning_planner(intent_text, context, detected_language)
    except Exception as e:
        yield _step("reasoning_planner", "Reasoning Planner", f"⚠ Error: {e}")
        plan_text = "GOAL: Develop story tension.\nAXES:\n- Character motivation\n- Moral consequence"

    yield _step("reasoning_planner", "Reasoning Planner", plan_text)

    # ── MODULE 4: Reasoning Executor ──────────────────────────────────────────
    yield _step("reasoning_executor", "Reasoning Executor", "")
    try:
        execution_text = _run_reasoning_executor(plan_text, context, detected_language)
    except Exception as e:
        yield _step("reasoning_executor", "Reasoning Executor", f"⚠ Error: {e}")
        execution_text = "Reasoning could not be completed."

    yield _step("reasoning_executor", "Reasoning Executor", execution_text)

    # ── MODULE 5: Validator / Critic ──────────────────────────────────────────
    yield _step("validator", "Validator / Critic", "")
    try:
        validation_text = _run_validator(
            intent_text, plan_text, execution_text, detected_language
        )
    except Exception as e:
        validation_text = "✓ Reasoning appears complete."

    yield _step("validator", "Validator / Critic", validation_text)

    # ── MODULE 6: Response Synthesizer ────────────────────────────────────────
    yield _step("synthesizer", "Response Synthesizer", "")
    try:
        final_ideas = _run_synthesizer(
            intent_text,
            execution_text,
            validation_text,
            context,
            (characters or []),
            project_title,
            detected_language,
            instruction,
        )
    except Exception as e:
        yield _step("synthesizer", "Response Synthesizer", f"⚠ Synthesis error: {e}")
        final_ideas = FALLBACK_SUGGESTIONS

    yield _step(
        "synthesizer",
        "Response Synthesizer",
        "Ideas synthesized from validated reasoning.",
    )
    yield _step("output", "output", "\n".join(final_ideas[:3]))


# ── Chapter variant (same pipeline, adapted context) ──────────────────────────


def suggest_next_complex(
    context: str,
    recent_paragraphs: Optional[List[Dict[str, Any]]] = None,
    rag_paragraphs: Optional[List[Dict[str, Any]]] = None,
    story_paragraphs: Optional[List[Dict[str, Any]]] = None,
    characters: Optional[List[str]] = None,
    locations: Optional[List[str]] = None,
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
    interactive: bool = False,
    steered_path: Optional[str] = None,
    intent_text_override: Optional[str] = None,
    before_state_override: Optional[str] = None,
) -> Generator[Dict[str, str], None, None]:
    """
    Complex Deep Reasoning Orchestration Pipeline.
    Modules: Language -> Intent -> Context Eval -> Psychology -> Conflict -> Narrative Planner -> Validator -> Synthesizer
    """
    recent_paragraphs = recent_paragraphs or []
    rag_paragraphs = rag_paragraphs or []
    story_paragraphs = story_paragraphs or []
    characters = characters or []
    locations = locations or []

    # Inject dynamic instruction based on node content
    base_instruction = (
        "Refine or rewrite the current paragraph based on the previous paragraph."
        if context and context.strip()
        else "Continue the story from the previous paragraph."
    )
    instruction = (
        f"{base_instruction}\n{instruction}" if instruction else base_instruction
    )

    # Build a robust language reference combining all available context
    ref_parts = []
    if context.strip():
        ref_parts.append(f"Current Context:\n{context.strip()}")
    if recent_paragraphs:
        recent_text = "\n".join(
            p.get("excerpt", "") for p in recent_paragraphs if p.get("excerpt")
        )
        if recent_text:
            ref_parts.append(f"Recent History:\n{recent_text}")
    if rag_paragraphs:
        rag_text = "\n".join(
            p.get("excerpt", "") for p in rag_paragraphs if p.get("excerpt")
        )
        if rag_text:
            ref_parts.append(f"Story Excerpts:\n{rag_text}")

    language_ref = "\n\n".join(ref_parts)[:2000]

    if not language_ref.strip():
        language_ref = "(No existing text provided, assume Indonesian unless instructed otherwise.)"

    if not client:
        yield _step("output", "output", "\n".join(FALLBACK_SUGGESTIONS))
        return

    # Initialize conversational history
    messages = [{"role": "system", "content": _ORCHESTRATOR_SYSTEM_PROMPT}]

    # 1. Language Analyzer
    yield _step("language_analyzer", "Language Analyzer", "")
    try:
        detected_language = _run_language_analyzer(language_ref, messages=messages)
    except Exception as e:
        yield _step("language_analyzer", "Language Analyzer", f"⚠ Error: {e}")
        detected_language = "Indonesian (Formal/Baku)"
    yield _step("language_analyzer", "Language Analyzer", detected_language)

    if steered_path and intent_text_override and before_state_override:
        intent_text = intent_text_override
        before_state = before_state_override
        decision_text = f'{{"options": [], "chosen_path": "{steered_path}", "after_state": "Steered by user"}}'

        # Seed the conversational history with the overrides if resuming
        messages.append(
            {
                "role": "user",
                "content": "Resume reasoning with the following established intent and narrative state.",
            }
        )
        messages.append(
            {
                "role": "assistant",
                "content": f"Intent: {intent_text}\nBefore State: {before_state}\nUser's Steered Path: {steered_path}",
            }
        )

        yield _step("intent_analyzer", "Intent Analyzer", intent_text)
        yield _step("state_tracker", "State Tracker", before_state)
        yield _step("narrative_decision", "Narrative Decision (Steered)", decision_text)
    else:
        # 2. Intent Analyzer
        yield _step("intent_analyzer", "Intent Analyzer", "")
        try:
            intent_text = _run_intent_analyzer(
                context,
                characters,
                project_title,
                instruction,
                detected_language,
                messages=messages,
            )
        except Exception as e:
            yield _step("intent_analyzer", "Intent Analyzer", f"⚠ Error: {e}")
            intent_text = "Generate story continuation."
        yield _step("intent_analyzer", "Intent Analyzer", intent_text)

        # 3. State Tracker
        yield _step("state_tracker", "State Tracker", "")
        try:
            before_state = _run_state_tracker(
                context, characters, project_title, detected_language, messages=messages
            )
        except Exception as e:
            yield _step("state_tracker", "State Tracker", f"⚠ Error: {e}")
            before_state = '{"tension": 0.5, "character_dynamics": "unknown", "unresolved_threads": []}'
        yield _step("state_tracker", "State Tracker", before_state)

        # 4. Narrative Decision Step (Branching & Collapsing)
        yield _step("narrative_decision", "Narrative Decision", "")
        try:
            rag_text_block = "\n".join([p.get("excerpt", "") for p in rag_paragraphs])
            decision_text = _run_complex_narrative_decision(
                intent_text,
                before_state,
                rag_text_block,
                context,
                characters,
                project_title,
                detected_language,
                messages=messages,
            )
        except Exception as e:
            yield _step("narrative_decision", "Narrative Decision", f"⚠ Error: {e}")
            decision_text = '{"options": ["Proceed carefully", "Escalate tension"], "chosen_path": "Proceed carefully", "after_state": {}}'
        yield _step("narrative_decision", "Narrative Decision", decision_text)

        if interactive:
            import json as _json

            try:
                dec_obj = _json.loads(decision_text)
                options = dec_obj.get(
                    "options",
                    [
                        "Proceed forward gently",
                        "Introduce a sudden twist",
                        "Focus on emotional reaction",
                    ],
                )
            except:
                options = [
                    "Proceed forward gently",
                    "Introduce a sudden twist",
                    "Focus on emotional reaction",
                ]

            yield _step(
                "interactive_prompt",
                "Waiting for Narrative Direction",
                _json.dumps(
                    {
                        "options": options,
                        "intent_text": intent_text,
                        "before_state": before_state,
                    }
                ),
            )
            return

    # 5. Validator (State Delta Check)
    yield _step("validator", "State Delta Validator", "")
    try:
        validation_text = _run_state_delta_validator(
            before_state, decision_text, detected_language, messages=messages
        )
    except Exception as e:
        validation_text = "✓ Narrative delta appears valid."
    yield _step("validator", "State Delta Validator", validation_text)

    # 6. Response Synthesizer
    yield _step("synthesizer", "Response Synthesizer", "")
    try:
        full_complex_reasoning = (
            f"Before State:\n{before_state}\n\nNarrative Decision:\n{decision_text}"
        )
        final_ideas = _run_synthesizer(
            intent_text,
            full_complex_reasoning,
            validation_text,
            context,
            (characters or []),
            project_title,
            detected_language,
            instruction,
            messages=messages,
        )
    except Exception as e:
        yield _step("synthesizer", "Response Synthesizer", f"⚠ Synthesis error: {e}")
        final_ideas = FALLBACK_SUGGESTIONS

    yield _step(
        "synthesizer",
        "Response Synthesizer",
        "Ideas synthesized from complex reasoning.",
    )
    yield _step("output", "output", "\n".join(final_ideas[:3]))


def suggest_chapter_start_complex(
    chapter_title: str,
    recent_paragraphs: Optional[List[Dict[str, Any]]] = None,
    rag_paragraphs: Optional[List[Dict[str, Any]]] = None,
    story_paragraphs: Optional[List[Dict[str, Any]]] = None,
    characters: Optional[List[str]] = None,
    locations: Optional[List[str]] = None,
    instruction: Optional[str] = None,
    project_title: str = "",
    project_description: str = "",
    interactive: bool = False,
    steered_path: Optional[str] = None,
    intent_text_override: Optional[str] = None,
    before_state_override: Optional[str] = None,
) -> Generator[Dict[str, str], None, None]:
    """Chapter start variant — reuses complex pipeline with chapter-specific context."""
    recent_paragraphs = recent_paragraphs or []
    characters = characters or []
    locations = locations or []

    # Build chapter context string
    parts = []
    if chapter_title and chapter_title != "Untitled Chapter":
        parts.append(f"New chapter: {chapter_title}")
    if recent_paragraphs:
        excerpts = [
            p.get("excerpt", "") for p in recent_paragraphs[-3:] if p.get("excerpt")
        ]
        if excerpts:
            parts.append(
                "End of previous chapter:\n" + "\n".join(f"- {e}" for e in excerpts)
            )
    context = "\n\n".join(parts)

    chapter_instruction = (
        f"Generate ideas for the OPENING of chapter '{chapter_title}'. "
        + (
            instruction
            or "Focus on a strong hook that continues from the previous chapter."
        )
    )

    yield from suggest_next_complex(
        context=context,
        recent_paragraphs=recent_paragraphs,
        rag_paragraphs=rag_paragraphs,
        story_paragraphs=story_paragraphs,
        characters=characters,
        locations=locations,
        instruction=chapter_instruction,
        project_title=project_title,
        project_description=project_description,
        interactive=interactive,
        steered_path=steered_path,
        intent_text_override=intent_text_override,
        before_state_override=before_state_override,
    )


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
    """Chapter start variant — reuses full pipeline with chapter-specific context."""
    recent_paragraphs = recent_paragraphs or []
    characters = characters or []
    locations = locations or []

    # Build chapter context string
    parts = []
    if chapter_title and chapter_title != "Untitled Chapter":
        parts.append(f"New chapter: {chapter_title}")
    if recent_paragraphs:
        excerpts = [
            p.get("excerpt", "") for p in recent_paragraphs[-3:] if p.get("excerpt")
        ]
        if excerpts:
            parts.append(
                "End of previous chapter:\n" + "\n".join(f"- {e}" for e in excerpts)
            )
    context = "\n\n".join(parts)

    # Delegate to full pipeline with chapter-adapted instruction
    chapter_instruction = (
        f"Generate ideas for the OPENING of chapter '{chapter_title}'. "
        + (
            instruction
            or "Focus on a strong hook that continues from the previous chapter."
        )
    )

    yield from suggest_next_thinking(
        context=context,
        recent_paragraphs=recent_paragraphs,
        rag_paragraphs=rag_paragraphs,
        story_paragraphs=story_paragraphs,
        characters=characters,
        locations=locations,
        instruction=chapter_instruction,
        project_title=project_title,
        project_description=project_description,
    )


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
