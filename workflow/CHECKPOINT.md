# Workflow Checkpoint

## Current State
Phase: Writing Panel overhaul + AI RAG context expansion + pgvector migration in progress.

## Summary
- Writing panel no longer uses Yoopta; now a custom paragraph-based editor with node-per-paragraph.
- AI suggestion flow expanded with multiple context sources (recent paragraphs, RAG file context, story paragraphs across chapters, related characters/places).
- Suggestion UI now includes preview, replace/append actions, context modal, minimap, and improved scroll handling.
- Backend now supports pgvector embeddings with batch embedding caching and DB persistence.
- Sidebar/menu and suggestion panel can be toggled with animated UI controls.

## Completed Items (Detailed)

### Writing Panel (Frontend)
- Replaced Yoopta with custom paragraph editor:
  - Each paragraph = one node.
  - Enter creates a new node.
  - Backspace on empty paragraph deletes node.
- Mentions:
  - `@` autocomplete for characters/places.
  - Tab/Enter to apply; `@` removed.
  - Hover shows preview, text cursor retained.
  - Highlight style simplified (no padding/gap).
- Paragraph UX:
  - Active paragraph highlighted with theme accent (no indentation shift).
  - Inline “Add another paragraph” between nodes.
  - Bottom spacing increased so final add button isn’t pinned to screen edge.
- Suggestions panel:
  - Preview shows active paragraph target.
  - Inspire Me triggers same handler as paragraph icon.
  - Replace/Append buttons for each suggestion (short labels).
  - Confirmation modal if suggestion is generating and user triggers another request.
  - Context modal (global overlay, centered) with detailed sources.
- Scroll:
  - Scroll position persisted per project/chapter in localStorage.
  - Scroll to Top / Bottom buttons.
- Minimap:
  - Toggle in header.
  - Right-side minimap reflects actual paragraph DOM positions.
  - Click/drag minimap to scroll.

### AI Suggestion Context (Backend)
- Context sources now include:
  - Current paragraph (scope restricted).
  - Recent paragraphs (same chapter).
  - RAG file paragraphs (top 5 similarity).
  - Story paragraphs across chapters up to current chapter (vector similarity).
  - Related characters and locations (scored by similarity + metadata).
- Prompt enforces:
  - Suggestions only for current paragraph.
  - No copying from other paragraphs.
- Response payload extended:
  - `recent_paragraphs`, `rag_context`, `story_context`, `related_characters`, `related_locations`.
- Debug logging prints all context before LLM call.
- Suggestion model default now `gpt-4o-mini`.

### pgvector Migration + Embedding Cache
- Added pgvector dependency and migration:
  - `story_nodes.embedding_vector` (Vector 1536).
  - `file_paragraphs.embedding_vector` (Vector 1536).
  - `CREATE EXTENSION vector` in migration.
- Embedding cache:
  - If embedding exists, reuse.
  - Batch embeddings for candidates missing embeddings.
  - Persist embeddings to DB.

### Chapters Panel
- Added quick “Open in Writing” button (distinct icon) to jump to Writing panel with selected chapter.

### Cleanup
- Removed tracked `__pycache__` files from repo.

## Known Issues / TODO
- Need pgvector installed on new devices before migration (`postgresql-<ver>-pgvector`).
- RAG still uses Python cosine similarity; optional next step is native pgvector similarity query for performance.
- Ensure migration is applied on all environments.

## Next Steps
1. Add native pgvector similarity queries for file and story paragraph retrieval.
2. Create scripts to backfill embeddings for existing nodes and file paragraphs.
3. Add error handling/UX feedback for failed AI requests in frontend.
4. Validate suggestion context relevance across long projects.
