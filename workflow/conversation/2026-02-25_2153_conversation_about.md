# Intisari Conversation (2026-02-25 21:53)

## Ringkas
- Replaced Yoopta editor in WritingPanel with custom block-level paragraph editor.
- Implemented mentions autocomplete (@) with hover preview, refined mention styling.
- Added per-paragraph controls, AI suggestion UX, scroll persistence, minimap, and panel toggles.
- Expanded AI suggestion context sources (recent paragraphs, RAG, story paragraphs, related characters/locations) with debug logging.
- Added multiple UX fixes: spacing, highlight, selection alignment, and modal behavior.

## Frontend Changes
- WritingPanel converted into custom paragraph list; Enter creates a new node; delete on empty Backspace.
- Mention autocomplete: Tab/Enter to apply, hover preview; no extra padding/gap and cursor behaves like text.
- Active paragraph highlights via theme accent; inline “Add another paragraph” between nodes; extra bottom padding.
- Suggestions panel:
  - Toggle open/close with icon, animated.
  - Inspire Me uses same handler as paragraph button.
  - Show Context opens modal (centered, global overlay).
  - Preview shows current paragraph and context sources.
  - Confirmation modal when generating while another is in progress.
- Scroll:
  - Scroll position saved in localStorage per project/chapter.
  - Scroll to top/bottom buttons.
- Minimap:
  - Toggle in header.
  - Right-side minimap shows actual paragraph positions and supports click/drag scrolling.
- Sidebar:
  - Toggleable with animation + icon buttons in header and hidden-header mode.

## Backend / AI Changes
- Suggestion context now uses:
  - Current paragraph only (scope restriction).
  - Recent paragraphs (same chapter).
  - Related paragraphs from RAG (file paragraphs).
  - Related story paragraphs across chapters up to current chapter (vector similarity when available).
  - Related characters and locations (scored by matching + node metadata).
- Added story paragraph vector similarity using OpenAI embeddings (fallback to token overlap).
- Added extra metadata in context: chapter title/order and paragraph index (for recent and story contexts).
- Added debug logging to print all context components before calling LLM.
- Response schema updated to include recent/story/related context arrays.

## Notable Fixes
- Selection mismatch fixed by normalizing typography rendering between overlay and textarea.
- Button visibility for paragraph controls: only on hover or focus.
- Layout spacing issues fixed (bottom spacing for last add button).
- Show Context moved to global modal layer.

## Files Touched (key)
- `frontend/src/components/panels/WritingPanel.jsx`
- `frontend/src/components/ui/CustomTextArea.jsx`
- `frontend/src/pages/ProjectWorkspace.jsx`
- `frontend/src/index.css`
- `frontend/src/store/useStore.jsx`
- `backend/services/ai.py`
- `backend/routers/ai.py`
- `backend/databases/schemas.py`

## Open/Notes
- RAG still uses JSON embedding vectors (not native pgvector). Migration suggested but not implemented.
- If “Inspire Me” fails, check network/console for API errors.
