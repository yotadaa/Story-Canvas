# UI Behavior Summary

**Visual direction & comfort**
- Recommend a *soft glass + calm workspace* (Notion/Linear feel) instead of aggressive glassmorphism; keep blur/light effects limited to floating panels, toolbars, suggestion popups, and context menus to avoid noise.
- Use a soft layered canvas background with a subtle gradient (#FAFAFA → #F4F6F8) and barely-there noise so the workspace feels alive but not stark white.

**Bubble-centric interactions**
- Treat bubbles as the focus: rounded-xl/2xl shapes, gentle shadows (broad blur, low opacity) with thin borders that reinforce active/connected/inactive hierarchy (glow for active, highlight for linked, neutral for idle).
- Add micro-interactions (hover lift, click scale, drag shadow growth) and smooth easing (200–300ms, smooth zoom/pan) so the canvas feels premium and calm rather than snappy or jarring.

**Motion, typography, and palette**
- Favor Framer Motion-style soft spatial movement for modal/transition effects; avoid instant snaps.
- Typography should target long-form comfort: Inter, Plus Jakarta Sans, or SF Pro with generous line-height, medium weight, and minimal bolding.
- Keep the palette neutral (off-white, soft gray) with a single calm accent (soft blue/teal/lavender) and avoid neon colors.

**Canvas layout & comfort mode**
- Give the canvas an “infinite air” sensation with generous spacing between bubbles, optional very subtle grid, and a light, airy feel so it never looks cramped.
- Structure the workspace with floating panels (project/files on the left, inspector/AI on the right) instead of dense sidebars, keeping the writing surface uncluttered and focus-friendly.
