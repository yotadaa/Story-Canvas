import json
import logging
from typing import List, Dict, Any, Optional
from openai import OpenAI
import os
from .ai import SUGGEST_MODEL

client = (
    OpenAI(api_key=os.getenv("OPENAI_API_KEY")) if os.getenv("OPENAI_API_KEY") else None
)

logger = logging.getLogger(__name__)

# System prompt optimized for SVO (Subject-Verb-Object) Narrative Graph Extraction
_GRAPH_EXTRACTOR_SYSTEM = """You are a master Narrative Knowledge Graph extractor.
Your job is to read a piece of story text and extract ALL meaningful entities and the causal, emotional, or temporal relationships between them.

# 1. ENTITIES
Identify the key entities in the text.
Types must be exactly one of: "character", "location", "event", "object", "theme".
    
# 2. RELATIONS (SVO Triplets)
Format relations strictly as Subject-Verb-Object triplets.
- The Subject and Object MUST match the exact 'name' of an extracted entity.
- The Verb must be a concise relationship or action (e.g., "betrays", "loves", "occurs_in", "discovers", "causes", "foreshadows").
- Metadata: You must infer:
    - emotional_valence: Float from -1.0 (severe negative/conflict) to 1.0 (highly positive/resolution).
    - unresolved_flag: Boolean (true if this creates an open plot thread, a mystery, or an ongoing tension).
    - context: A brief 1-sentence reason or context for the relation.

# OUTPUT FORMAT
You must respond with ONLY a raw JSON object (no markdown formatting, no comments).
{
  "entities": [
    {"name": "Elara", "type": "character", "description": "The ambitious princess"},
    {"name": "The Betrayal", "type": "event", "description": "A coup against the king"}
  ],
  "relations": [
    {
      "subject": "Elara",
      "verb": "causes",
      "object": "The Betrayal",
      "metadata": {
        "emotional_valence": -0.8,
        "unresolved_flag": true,
        "context": "Elara desires the throne for herself."
      }
    }
  ]
}
"""


def extract_svo_triplets(text: str) -> Optional[Dict[str, Any]]:
    """
    Takes a snippet of narrative text (e.g., a StoryNode paragraph) and
    extracts Graph RAG Entities and Relations using the LLM.
    Returns a dict with 'entities' and 'relations', or None if it fails.
    """
    if not client or not text or len(text.strip()) < 10:
        return None

    prompt = f"Extract graph entities and relations from the following text:\n\n{text}"

    try:
        response = client.chat.completions.create(
            model=SUGGEST_MODEL,
            messages=[
                {"role": "system", "content": _GRAPH_EXTRACTOR_SYSTEM},
                {"role": "user", "content": prompt},
            ],
            temperature=0.1,  # Low temp for structured extraction
            response_format={"type": "json_object"},
        )
        content = response.choices[0].message.content.strip()
        parsed_data = json.loads(content)
        return parsed_data
    except Exception as e:
        logger.error(f"Graph Extraction LLM Error: {e}")
        return None
