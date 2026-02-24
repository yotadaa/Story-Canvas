import os
from openai import OpenAI
from typing import List

# Initialize OpenAI. It will use OPENAI_API_KEY from environment or default to 'dummy_key'
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY", "dummy_key"))


def enhance_text(text: str, context: str = "") -> str:
    # If no key is provided, we return a mock to not break the app for users without a key
    if client.api_key == "dummy_key":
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


def suggest_next(context: str) -> List[str]:
    if client.api_key == "dummy_key":
        return [
            "Suddenly, a loud crash echoed from the hallway.",
            "He realized he had left the letter on the counter.",
            "A stranger approached them with a stern look.",
        ]

    prompt = f"""You are a creative writing assistant. Based on the story context provided, suggest 3 distinct, interesting options for what could happen next in the story. Keep each option under 2 sentences.

Context:
{context}

Format your response exactly as a numbered list (1., 2., 3.)."""
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.8,
            max_tokens=200,
        )
        content = response.choices[0].message.content.strip()
        # Parse numbered list
        options = []
        for line in content.split("\n"):
            line = line.strip()
            if line and line[0].isdigit() and (line[1] == "." or line[1] == ")"):
                options.append(line[2:].strip())

        # Fallback if parsing fails
        if not options:
            options = [content]

        return options[:3]
    except Exception as e:
        print(f"LLM Error: {e}")
        return [
            "Suddenly, a loud crash echoed from the hallway.",
            "He realized he had left the letter on the counter.",
            "A stranger approached them with a stern look.",
        ]


def build_story_context(node_id: int, db) -> str:
    from ..databases.models import StoryNode, StoryEdge

    # Simple algorithm: Trace backwards from the current node to its ancestors up to 5 levels
    path_texts = []
    current_node_id = node_id

    for _ in range(5):
        node = db.query(StoryNode).filter(StoryNode.id == current_node_id).first()
        if not node:
            break

        text = node.content or node.title or ""
        if text:
            path_texts.insert(0, text)

        # Find exactly one incoming edge to follow backward
        edge = (
            db.query(StoryEdge).filter(StoryEdge.to_node_id == current_node_id).first()
        )
        if not edge:
            break

        current_node_id = edge.from_node_id

    return "\n\n".join(path_texts)
