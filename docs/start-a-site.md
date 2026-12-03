# Start a new site

The one page to read before a new demo or client theme. It says what to tell the agent and what
happens next. The rules for each stage live in the skills and their `references/`, which this page
links to rather than repeats.

## 1. Open the agent

Open it anywhere, for example in `~/code`. `demo-project-setup` creates the project folder
itself, from the path you give it in the prompt.

```bash
vibe --agent wp-frontend-builder          # Mistral Vibe
```

or, in Claude Code with the windfinder plugin:

```bash
claude                                    # then ask for the windfinder:wp-frontend-builder agent
```

For every later stage, `cd` into the project folder first and open a fresh session there.

## 2. Paste a starter prompt

Fill in what you know. Anything you leave out, the agent proposes and asks you to confirm.

```
Load demo-project-setup. Set up a new demo for a gardening equipment shop:
- Project folder: ~/code/garden-demo
- Business: <name, place, size, what they sell>
- Audience: <who buys>
- Main actions: <1–2, e.g. "Browse tools", "Visit the shop">
- Tone and language: <e.g. practical, plain English>
- Page and sections: <homepage: header, hero, categories, …>
- References: <url> (take: <layout, density, photo treatment>; not its name, logo or copy)
- Visuals: own photos in images/ (or inline drawings)
- Environment: <valet | ddev | trellis | existing>   (optional, detected if left out)
- Base theme: <aviendha-mode-b | core-blocks-mode-a | elayne-child>   (optional, default aviendha-mode-b)
```

## 3. Confirm the choices

The agent checks the machine (`valet`, `ddev`), proposes the environment and base theme, and writes
`setup.yml` at the project root:

```yaml
environment: ddev
base_theme: aviendha-mode-b
```

The allowed values are listed in [`demo-project-setup`](../skills/demo-project-setup/SKILL.md)
under "setup.yml". Edit the file and say so in the next session to change a choice.

## 4. What you get

A project folder with `README.md` (the brief), `AGENTS.md` (session rules), `PROMPTS.md` (one
ready-to-paste prompt per stage), `images/CREDITS.md`, `setup.yml`, a local site with the plugins
for the chosen environment, and a first commit. The agent ends by naming the next command.

## 5. Then run the stages from `PROMPTS.md`

Open a fresh session in the project folder for each stage and paste its prompt:

| Stage | What | Rules live in |
|-------|------|---------------|
| Photos | Download into `images/`, then "Load demo-project-setup. Photos added to images/…" | `demo-project-setup` step 7 |
| 1. Prototype | Brief to one `index.html` | `frontend-design`, `no-ai-design-slop` |
| 2. Review | Numbered notes in `REVIEW.md`, then a fix round | `html-page-review` |
| 3. Block theme | Convert to a theme, Mode A or B | `html-to-block-theme` ([forking a starter](../skills/html-to-block-theme/references/forking-a-starter-theme.md), [validation](../skills/html-to-block-theme/references/validation-checklist.md)) |
| 4. Parity check | Live site against the prototype | `html-page-review` |

The `PROMPTS.md` of each project is its playbook. It is generated per project, so a stage rule
changes in the skill and reaches new projects without a second document to keep in sync.

A worked example with the commands and what went wrong is the
[`architect-demo`](https://github.com/imagewize/architect-demo) `PROMPTS.md`.
