# Result: Bureau Kadewerk

![The hero of the first build: a large headline on white with an SVG line drawing](screenshot.jpg)

- **Tool:** Mistral Vibe, `wp-frontend-builder` (the model was not recorded)
- **Output:** [`index.html` at `5833e10`](https://github.com/imagewize/architect-demo/blob/5833e10/index.html), 1,054 lines, exactly as the first run left it
- **What it became:** the [`theme-kadewerk`](https://github.com/imagewize/architect-demo/tree/main/theme-kadewerk) block theme; every later prompt is in [`PROMPTS.md`](https://github.com/imagewize/architect-demo/blob/main/PROMPTS.md)

## What worked

- "Pick one aesthetic anchor that suits architecture" gave one clear direction, Swiss: white, one sans-serif, hairlines and a single orange accent.
- Asking for SVG drawings kept the file complete, with no placeholders or missing images.

## What went wrong

- The drawings needed seven more runs. A model draws a convincing line, not a building at the right scale. For drawings that matter, use the [`architectural-drawing`](../../../skills/architectural-drawing/SKILL.md) skill.
- Too much space between sections: 256px at 1440 where two sections meet, 112px at 390. The current prompts set a limit of 112px and 64px.
