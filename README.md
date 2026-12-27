<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logos/windfinder-dark.svg">
  <img src="assets/logos/windfinder-primary.svg" alt="Windfinder logo: a windmill" width="96" height="96">
</picture>

# Windfinder

**Steer your AI agent from HTML design to a reviewed WordPress block theme.**<br>
Skills and agents for Claude Code and Mistral Vibe: build, review and maintain block themes, run safe update rounds and ship SEO content after a second opinion.

[![Latest release](https://img.shields.io/github/v/release/imagewize/windfinder?label=release&color=orange)](https://github.com/imagewize/windfinder/releases/latest)
[![License: MIT](https://img.shields.io/github/license/imagewize/windfinder?color=blue)](LICENSE.md)
[![GitHub stars](https://img.shields.io/github/stars/imagewize/windfinder?style=flat&color=yellow)](https://github.com/imagewize/windfinder/stargazers)
[![Mistral Vibe](https://img.shields.io/badge/Mistral-Vibe-FA520F)](https://docs.mistral.ai/vibe/)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)](#claude-code)
[![Skills](https://img.shields.io/badge/skills-70-brightgreen)](docs/skills.md)
[![Agents](https://img.shields.io/badge/agents-9-brightgreen)](docs/agents.md)
[![Prompts](https://img.shields.io/badge/prompts-4-brightgreen)](docs/le-chat-prompts.md)

[Quick start](#quick-start) · [Start a site](docs/start-a-site.md) · [Workflow](docs/workflow.md) · [Editing after launch](docs/editing-after-launch.md) · [Skills](docs/skills.md) · [Agents](docs/agents.md) · [Install](docs/install.md)

</div>

---

Out of the box, a coding agent doesn't know what a block theme is. It writes classic PHP templates, hardcodes colours instead of `theme.json` presets, invents blocks and calls it done when the page looks nothing like the design. This toolbox fixes that:

- **It knows the WordPress way.** `theme.json` v3 first, patterns and parts second, CSS last.
- **It checks its own work.** Pattern validation in a real browser, PHPCS with the WordPress standard, and source-vs-site screenshots at desktop and mobile width.
- **It asks before it ships.** Update rounds need your approval; content goes to an independent reviewer first.

Made by a block-theme developer who uses it daily.

## Quick start

Windfinder runs in Mistral Vibe and in Claude Code from the same skills; the Claude Code agents are generated from the Vibe profiles, so both follow the same instructions.

### Mistral Vibe

Point Vibe at the skills in `~/.vibe/config.toml`:

```toml
skill_paths = ["~/code/windfinder/skills"]
```

Sync the agents (re-run after `git pull`):

```bash
mkdir -p ~/.vibe/agents
rsync -a ~/code/windfinder/agents/ ~/.vibe/agents/
```

Then, in any WordPress project:

```bash
vibe                                         # /html-to-block-theme, /wp-update-round, /code-review, …
vibe --agent wp-frontend-builder             # design to block theme
vibe --agent wp-reviewer -p "review the diff against main"
```

### Claude Code

Install the plugin (skills and agents in one step):

```
/plugin install windfinder --marketplace imagewize/windfinder
```

Then, in any WordPress project:

```bash
claude                                       # /windfinder:html-to-block-theme, /windfinder:wp-update-round, /windfinder:code-review, …
claude --agent windfinder:wp-frontend-builder   # design to block theme
claude "use the windfinder:wp-frontend-builder agent to turn design/index.html into a block theme"
claude -p "use the windfinder:wp-reviewer agent to review the diff against main"
```

Skills are namespaced as `windfinder:<name>`; the nine agents appear as `windfinder:wp-reviewer`, `windfinder:wp-frontend-builder` and so on. Working from a clone instead? `claude --plugin-dir ~/code/windfinder/claude-code`. More in [docs/agents.md](docs/agents.md#claude-code). All nine agents have been [live-tested on real tasks](docs/agents.md#live-tested-in-claude-code).

### Start a new site

Start `wp-frontend-builder` with the `--agent` command above, then paste the starter prompt. What to tell the agent, and what it sets up: [docs/start-a-site.md](docs/start-a-site.md).

It first checks that your machine has the tools the project needs and shows what is missing; it installs nothing itself. To run only that check, use `/project-preflight` (`/windfinder:project-preflight` in Claude Code).

### Chat apps

No shell access? [`CHAT.md`](prompts/design-from-brief/CHAT.md) turns a brief into an HTML design in Claude, Le Chat or ChatGPT. For a Le Chat agent, paste [`FRONTEND-DEV.md`](prompts/frontend-dev/FRONTEND-DEV.md) into **Agents → New Agent → System Prompt**.

Per-project installs, approval allowlists and model tips: [docs/install.md](docs/install.md).

![Terminal recording of Mistral Vibe's wp-frontend-builder setting up a demo for an invented café-restaurant: brief, local Valet site, Unsplash photos and three design mock-ups](docs/assets/europa-demo.gif)

<sub>`demo-project-setup` from one brief, sped up, with some log lines removed. It ends with three design options to choose from:</sub>

![Three homepage mock-ups for the café Europa: a warm off-white layout, an editorial layout with a large condensed headline, and a dark layout with the headline in a white box over the photo](docs/assets/europa-designs.jpg)

## From design to live site

| Step | Agent / skill | You get |
|------|---------------|---------|
| Set up | `wp-frontend-builder` + `/project-preflight`, `/demo-project-setup` | A check that your machine has the tools, then a project folder with the brief, a `PROMPTS.md` per stage, a local site (Valet, DDEV or Trellis) and a `setup.yml` recording that choice and the base theme. [How to start](docs/start-a-site.md) |
| Design | `wp-frontend-builder` | A locked design system and an HTML/CSS prototype, one section per future pattern |
| Build | `/html-to-block-theme` | A production FSE block theme: `theme.json` v3, patterns and parts |
| Complete | `wp-frontend-builder` + `/html-to-block-theme` | About, services and contact pages from the homepage's sections, plus blog index, archive, search and 404 templates |
| Review | `wp-reviewer`, `/code-review` | WordPress-standards review with a `file:line` and failure scenario per finding |
| Maintain | `wp-maintainer`, `/wp-update-round` | Before/after screenshots, pixel diff, approval, deploy |
| Publish | `seo-content-writer` → `seo-publish-reviewer` | Drafted content, reviewed before it goes live |

Works best with the [Aviendha](https://github.com/imagewize/aviendha) starter theme (or [Winespring](https://github.com/imagewize/winespring) for WooCommerce shops) and the [Aludra](https://github.com/imagewize/aludra) block library. See the full [workflow](docs/workflow.md) and the [architect-demo case study](docs/workflow.md#case-study-an-html-design-to-a-block-theme).

## What's inside

| Kind | Count | |
|------|:-----:|---|
| [Skills](docs/skills.md) | 70 | Slash commands that read your files, run git and linters, and report (Vibe and Claude Code) |
| [Agents](docs/agents.md) | 9 | Role profiles for `vibe --agent NAME`, each with a spawnable subagent copy, plus generated Claude Code subagents |
| [Prompts](docs/le-chat-prompts.md) | 4 | Design a page from a brief (command line and chat), review a branch, plus two Le Chat system prompts, with recorded runs |

Skills by area: WordPress development (12) · Design & frontend (18) · Development workflow & quality (11) · DevOps & release (13) · SEO & content marketing (16).

Not everything is for WordPress work. For an agency or freelancer, start with the WordPress development skills plus `wp-update-round`, `html-to-block-theme`, `security-review` and the code-review set; the SEO, marketing and outreach skills (`cold-email`, `upwork-proposal`, `cro`, `linkedin-*`) are optional and come from running a one-person agency.

Why they behave the way they do: [design principles](docs/principles.md).

**About the name.** In Robert Jordan's *The Wheel of Time*, the Windfinders are the Sea Folk channelers who read the winds and steer a ship where it needs to go. This toolbox does the same for a coding agent. The agents and skills carry other names from the books too: Elayne, Nynaeve, Aviendha, Aludra.

## Documentation

[Start a site](docs/start-a-site.md) · [Workflow](docs/workflow.md) · [Editing after launch](docs/editing-after-launch.md) · [Skills](docs/skills.md) · [Agents](docs/agents.md) · [Le Chat prompts](docs/le-chat-prompts.md) · [Install](docs/install.md) · [Principles](docs/principles.md) · [Contributing](docs/contributing.md) · [Sources](docs/sources.md) · [Credits](docs/credits.md) · [Changelog](CHANGELOG.md)

**Using Windfinder? Please [star the repo](https://github.com/imagewize/windfinder/stargazers).** Plugin installs and updates show up on GitHub only as anonymous clones, which can't be told apart from bots, so stars are the one signal of how many people actually use it — and what keeps it maintained.

Want this set up for your agency, tuned to your stack and repo? [Imagewize does it at a fixed price](https://imagewize.com/ai-agent-setup-wordpress-agencies/).

## License

[MIT](LICENSE.md) © Imagewize. Most skills are adapted from open-source collections and keep their own licenses (MIT, one Apache-2.0): see [credits](docs/credits.md) and [NOTICE.md](NOTICE.md).

<div align="center"><sub>Created and maintained by <a href="https://imagewize.com">Imagewize</a>.</sub></div>
