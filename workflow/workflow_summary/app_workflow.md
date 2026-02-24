# Application Workflow Summary

## Core concept & workflow
- The writing experience is built around modular "bubbles" (narration, dialogue, action, character, setting, emotion, decision/choice, etc.) that are connected into a directed graph instead of linear text, letting writers focus on one idea at a time while gradually assembling the story flow.
- Support linear flows, explicit branching, and multiple outcomes by linking bubbles with edges that can carry branching conditions and order indexes; this graph can later be rendered in Flow Mode, Reading Mode (linear text), or Focus Mode (edit one bubble).

## Feature breakdown
- Bubble creation: drag/drop or click, edit metadata (title, content, tone/mood, POV, tags, color, characters).
- Bubble linking & workflows: users create connections, assign characters, and invoke "follow-up bubble" shortcuts to keep the graph moving without breaking flow.
- Organization: story projects, multiple timelines, chapters/scenes, version history, undo graph actions, and auto-save node positions/content as part of canvas API integration.
- AI enhancements planned for later phases include smart next-bubble suggestions, tone/character consistency checks, character memory (personality + speaking style), auto-expand, and rewrite variants (cinematic, novel, casual).

## Roles & use cases
- Writer: primary user who creates story projects, builds the bubble graph, accepts AI ideas, and exports outcomes.
- Editor: comments on/revises bubbles and validates the narrative flow.
- AI Assistant (system): suggests continuations, rewrites text, checks consistency.
- Admin (future): user moderation and management.
- Key flows: Create Story (project → first bubble → connections), Expand Story via AI suggestions, Export Story by converting graph to PDF/DOCX/Markdown.

## Data model essentials (per IDEA.md)
- `users` and `projects` tables manage accounts and story containers.
- `story_nodes` stores bubbles with type enums, content, canvas positions, color, and metadata JSON for tone/POV/tags.
- `story_edges` links nodes with optional conditions and ordering.
- `characters`, `node_character_map`, and `revisions` support assigned characters and version snapshots.

## Next steps roadmap
1. Decide on a directed graph data model (recommended over a tree) and lock the schema.
2. Build a quick UX prototype (Figma or React Flow) focusing on bubble creation, drag, and connection.
3. Align backend/frontend architecture (FastAPI, React + Tailwind + React Flow, possible Vite migration, and eventual Laravel/worker notes noted elsewhere) and nail down API contracts.
4. Ship an MVP that covers bubble creation/linking/editing, project saves, and reading mode before adding AI features.
5. Plan the AI integration phase (suggestions, rewrite, expansion) only after UX stabilizes.
