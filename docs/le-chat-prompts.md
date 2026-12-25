# Prompts

Three kinds: prompts for designing a page from a brief, for the command line and for chat apps, a prompt for reviewing a branch, and system prompts for a Mistral Le Chat agent.

## Design a page from a brief

[`prompts/design-from-brief/`](../prompts/design-from-brief/) turns a short brief into one `index.html`, ready for [`html-to-block-theme`](../skills/html-to-block-theme/SKILL.md).

| File | Use it in |
|------|-----------|
| [BRIEF.md](../prompts/design-from-brief/BRIEF.md) | Fill this in first; both prompts take it |
| [CLI.md](../prompts/design-from-brief/CLI.md) | Mistral Vibe and Claude Code, with the skills installed |
| [CHAT.md](../prompts/design-from-brief/CHAT.md) | Claude, Le Chat, ChatGPT and other chat apps; the rules are in the prompt |

| Run | Prompt | Result |
|-----|--------|--------|
| [bakery-cli](../prompts/design-from-brief/bakery-cli/) | CLI, photos | Built, later converted to a block theme |
| [architect-cli](../prompts/design-from-brief/architect-cli/) | CLI, SVG drawings | Built, later converted to a block theme |
| [architect-chat](../prompts/design-from-brief/architect-chat/) | CHAT, SVG drawings | Built without tools, measured afterwards |

## Review a branch

[`prompts/code-review/CLI.md`](../prompts/code-review/CLI.md) asks Mistral Vibe or Claude Code for a full review with the [`code-review`](../skills/code-review/SKILL.md) skill.

| Run | Prompt | Result |
|-----|--------|--------|
| [harbour-hours](../prompts/code-review/harbour-hours/) | CLI, a theme with 11 planted bugs | All 11 found, no decoy reported |

The test theme and the answer key are in [`evals/code-review/`](../evals/code-review/), so you can repeat the run with another model.

## Le Chat system prompts

System prompts you paste into a [Mistral Le Chat](https://chat.mistral.ai) agent. Le Chat has no file or shell access, so these work on what you paste in — to work on real files, use the [Vibe agents](agents.md).

1. Copy a prompt file, e.g. [`prompts/frontend-dev/FRONTEND-DEV.md`](../prompts/frontend-dev/FRONTEND-DEV.md)
2. In Le Chat open **Agents → New Agent** and paste it into **System Prompt**
3. Pick a model such as `mistral-large-latest` or `devstral`, and start chatting

| Prompt | Role | Focus |
|--------|------|-------|
| [FRONTEND-DEV.md](../prompts/frontend-dev/FRONTEND-DEV.md) | Senior Frontend Developer | WordPress themes, HTML/CSS, block patterns |
| [REVIEWER.md](../prompts/reviewer/REVIEWER.md) | Frontend Code Reviewer | HTML/CSS output analysis, FSE compliance |

The prompts are tailored to these Imagewize projects:

| Project | Type | Tech stack |
|---------|------|------------|
| **Elayne** | FSE block theme | Gutenberg, theme.json, patterns |
| **Nynaeve** | Sage 11 hybrid theme | Blade, ACF Composer, React blocks |
| **imagewize.com** | Site | Enterprise WordPress |

The frontend prompts require production-ready, mobile-first output with realistic content — no placeholders, no lorem ipsum, and no centered overlay heroes (the most common failure pattern).

## Example runs

Each `prompts/<name>/<run>/` folder is a real run — `PROMPT.md` (input), `OUTPUT.md` (raw response), `canvas.html` (generated HTML, frontend runs) and `FEEDBACK.md` (what worked, what failed) — so you can see how a prompt performs in practice.

| Run | Prompt | Result |
|-----|--------|--------|
| [frontend-dev/elayne-hero-block](../prompts/frontend-dev/elayne-hero-block/) | FRONTEND-DEV | Reviewed — see FEEDBACK.md |
| [reviewer/elayne-hero-block](../prompts/reviewer/elayne-hero-block/) | REVIEWER | FAIL — CSS variable namespace + dash syntax errors |

---
