# Prompt: Bureau Kadewerk

Pasted into `vibe --agent wp-frontend-builder` in the project folder. Copied unchanged from
[`architect-demo/PROMPTS.md`](https://github.com/imagewize/architect-demo/blob/main/PROMPTS.md), run 1.
The first runs used the firm's old name, Studio Veld Architecten.

```
Build the homepage for a small architecture firm as one self-contained index.html with embedded CSS.

Brief:
- Firm: Bureau Kadewerk, Rotterdam (renamed from Studio Veld Architecten on Nov 2, 2026; the first runs used the old name). 12 people, founded 2009.
- Work: residential (villas, housing blocks) and adaptive reuse (turning old warehouses and churches into homes and offices).
- Audience: private clients and housing corporations who are choosing an architect.
- Main action: "Plan a conversation" (a contact or intake request).
- Tone: calm, precise, confident. Editorial, not salesy.

This is a homepage, not a landing page. Sections: header with nav, hero, selected projects (6), approach / how we work (4 steps), about the studio, a short quote from a client, contact block, footer.

Minimal questions: state your assumptions at the top of your reply, then build.

Design: load frontend-design and pick one aesthetic anchor that suits architecture (restrained, lots of whitespace, strong typography, a grid you can feel). Lock the tokens as --wp--preset--* custom properties. No stock-photo look: use inline SVG line drawings or CSS compositions for the project visuals so the file needs no images. Mobile-first, accessible, real Dutch place names and project copy. Run the no-ai-design-slop gate before you hand off.
```
