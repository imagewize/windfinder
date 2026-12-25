# Result: Bakkerij Lindeboom

![The hero of the first build: full-bleed photo of croissants with the headline over it](screenshot.jpg)

- **Tool and model:** Mistral Vibe 3.1.2, `wp-frontend-builder`, GLM-5.3 (no image support)
- **Output:** [`index.html` at `4a56809`](https://github.com/imagewize/bakery-demo/blob/4a56809/index.html), 942 lines, exactly as the first run left it
- **What it became:** the [`theme-lindeboom`](https://github.com/imagewize/bakery-demo/tree/main/theme-lindeboom) block theme; every later prompt is in [`PROMPTS.md`](https://github.com/imagewize/bakery-demo/blob/main/PROMPTS.md)
- **Photos:** Unsplash, credited in [`images/CREDITS.md`](https://github.com/imagewize/bakery-demo/blob/main/images/CREDITS.md)

## What worked

- Naming each photo with its subject gave the right photo in the right section, without the model seeing any of them.
- "Take the full-bleed photos and the name-only captions" gave a page that borrows two ideas, not a copy.
- The agent adapted a system from the library (Savor) instead of inventing one, and locked its values as tokens.

## What went wrong

- Every cake card got the same link text, "Bestel deze taart", also the macarons. The review step caught it late; read the copy yourself.
- Too much space between sections. Where two sections meet, their paddings add up to 208px at 1440 and 168px at 390. The current prompts set a limit of 112px and 64px.
- The button labels sit above the middle of the buttons, visible in the screenshot. The model could not see its own page, so nothing in the run caught it.
