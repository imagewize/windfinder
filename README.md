<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logos/windfinder-dark.svg">
  <img src="assets/logos/windfinder-primary.svg" alt="Windfinder logo: a windmill" width="96" height="96">
</picture>

# Windfinder

**Steer your AI agent from HTML design to a reviewed WordPress block theme.**<br>
Skills and agents for Claude Code and Mistral Vibe: build, review and maintain block themes and run safe update rounds. The content, marketing and sales skills live in [gleeman](https://github.com/imagewize/gleeman), the DevOps and on-call skills in [warder](https://github.com/imagewize/warder).

[![Latest release](https://img.shields.io/github/v/release/imagewize/windfinder?label=release&color=orange)](https://github.com/imagewize/windfinder/releases/latest)
[![License: MIT](https://img.shields.io/github/license/imagewize/windfinder?color=blue)](LICENSE.md)
[![GitHub stars](https://img.shields.io/github/stars/imagewize/windfinder?style=flat&color=yellow)](https://github.com/imagewize/windfinder/stargazers)
[![Mistral Vibe](https://img.shields.io/badge/Mistral-Vibe-FA520F)](https://docs.mistral.ai/vibe/)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)](#claude-code)
[![Skills](https://img.shields.io/badge/skills-42-brightgreen)](docs/skills.md)
[![Agents](https://img.shields.io/badge/agents-4-brightgreen)](docs/agents.md)
[![Prompts](https://img.shields.io/badge/prompts-4-brightgreen)](docs/le-chat-prompts.md)

[Try it](#try-it-on-a-theme-you-already-have) · [Quick start](#quick-start) · [Workflow](docs/workflow.md) · [Start a site](docs/start-a-site.md) · [Skills](docs/skills.md) · [Agents](docs/agents.md) · [Editing after launch](docs/editing-after-launch.md) · [Install](docs/install.md)

</div>

---

![Three homepage designs for an invented café: a warm off-white layout, an editorial layout with a large condensed headline, and a dark layout with the headline in a white box over the photo](docs/assets/europa-designs.jpg)

<div align="center"><sub>Three design options from one brief, the step before the block theme is built. <a href="docs/start-a-site.md">Watch the setup run</a> · <a href="docs/workflow.md#case-study-an-html-design-to-a-block-theme">See a design built as a theme</a></sub></div>

Out of the box, a coding agent doesn't know what a block theme is. It writes classic PHP templates, hardcodes colours instead of `theme.json` presets, invents blocks and calls it done when the page looks nothing like the design. This toolbox fixes that:

- **It knows the WordPress way.** `theme.json` v3 first, patterns and parts second, CSS last.
- **It checks its own work.** Pattern validation in a real browser, PHPCS with the WordPress standard, and source-vs-site screenshots at desktop and mobile width.
- **It asks before it ships.** Update rounds need your approval; content goes to an independent reviewer first.

Made by a block-theme developer who uses it daily.

## Try it on a theme you already have

You don't need a new project or our starter theme. With the [Claude Code plugin installed](#claude-code), open Claude Code in your block theme's folder and run:

```
/windfinder:theme-rules lint this theme
```

It compares your CSS with your `theme.json` and reports hex colours that already exist as presets, `!important` and colour slugs that don't exist, with `file:line`. Linting changes nothing. On our own [Elayne](https://github.com/imagewize/elayne) theme it is not flattering:

```
347 findings: hex-matches-preset 1, important 346
```

In Mistral Vibe the command is `/theme-rules`, after [the install below](#mistral-vibe). It needs Python 3.8 or later. Next, try `code-review` on a branch.

## Quick start

The same skills run in Mistral Vibe and in Claude Code — the Claude Code agents are generated from the Vibe profiles, so both follow the same instructions.

### Mistral Vibe

Point Vibe at the skills in `~/.vibe/config.toml`, and sync the agents (re-run after `git pull`):

```toml
skill_paths = ["~/code/windfinder/skills"]  # add "~/code/gleeman/skills" for the content/marketing toolbox
```

```bash
mkdir -p ~/.vibe/agents && rsync -a ~/code/windfinder/agents/ ~/.vibe/agents/
```

### Claude Code

Install the plugin — skills and agents in one step:

```
/plugin install windfinder --marketplace imagewize/windfinder
```

Working from a clone instead? `claude --plugin-dir ~/code/windfinder/claude-code`.

### Start working (both tools)

In any WordPress project:

```bash
vibe --agent wp-frontend-builder               # Vibe: design to block theme
claude --agent windfinder:wp-frontend-builder  # Claude Code: same agent, namespaced
```

More on the agents, including live tests on real tasks: [docs/agents.md](docs/agents.md).

**New site?** Start `wp-frontend-builder` and type one line in the session, with a folder that does not exist yet. In Mistral Vibe:

```
/wp-project-setup a bakery in ~/code/my-bakery
```

In Claude Code:

```
/windfinder:wp-project-setup a bakery in ~/code/my-bakery
```

Leave out everything after the command and the agent asks for the details instead. It sets up the project folder, a local site and three design options to choose from: [docs/start-a-site.md](docs/start-a-site.md).

**No shell access?** [`CHAT.md`](prompts/design-from-brief/CHAT.md) turns a brief into an HTML design in any chat app. Per-project installs, approval allowlists and model tips: [docs/install.md](docs/install.md).

## From design to live site

**Set up → design → build → complete → review → maintain** — the chain, the agent or skill per step and what each one produces: [docs/workflow.md](docs/workflow.md), with a worked [case study](docs/workflow.md#case-study-an-html-design-to-a-block-theme). Publishing content after launch is the [gleeman](https://github.com/imagewize/gleeman) toolbox's job.

Works best with the [Aviendha](https://github.com/imagewize/aviendha) starter theme (or [Winespring](https://github.com/imagewize/winespring) for WooCommerce shops) and the [Aludra](https://github.com/imagewize/aludra) block library.

## What's inside

| Kind | Count | |
|------|:-----:|---|
| [Skills](docs/skills.md) | 42 | Slash commands that read your files, run git and linters, and report (Vibe and Claude Code) |
| [Agents](docs/agents.md) | 4 | Role profiles for `vibe --agent NAME`, each with a spawnable subagent copy, plus generated Claude Code subagents |
| [Prompts](docs/le-chat-prompts.md) | 4 | Design a page from a brief (command line and chat), review a branch, plus two Le Chat system prompts, with recorded runs |

Skills by area: WordPress development (12) · Design & frontend (17) · Development workflow & quality (10) · Security & project setup (3). Which ones to start with: [docs/skills.md](docs/skills.md). Writing, optimizing and selling the content that ships on those themes? That is [gleeman](https://github.com/imagewize/gleeman) — SEO, copywriting, CRO, cold email, LinkedIn and Upwork, as `gleeman:<name>` once installed.

Why they behave the way they do — and why the name: [design principles](docs/principles.md).

## Documentation

[Start a site](docs/start-a-site.md) · [Workflow](docs/workflow.md) · [Editing after launch](docs/editing-after-launch.md) · [Skills](docs/skills.md) · [Agents](docs/agents.md) · [Le Chat prompts](docs/le-chat-prompts.md) · [Install](docs/install.md) · [Principles](docs/principles.md) · [Contributing](docs/contributing.md) · [Sources](docs/sources.md) · [Credits](docs/credits.md) · [Changelog](CHANGELOG.md)

**Using Windfinder? Please [star the repo](https://github.com/imagewize/windfinder/stargazers).** Plugin installs and updates show up on GitHub only as anonymous clones, which can't be told apart from bots, so stars are the one signal of how many people actually use it — and what keeps it maintained. Want this set up for your agency, tuned to your stack and repo? [Imagewize does it at a fixed price](https://imagewize.com/ai-agent-setup-wordpress-agencies/).

## License

[MIT](LICENSE.md) © Imagewize. Most skills are adapted from open-source collections and keep their own licenses (MIT, one Apache-2.0): see [credits](docs/credits.md) and [NOTICE.md](NOTICE.md).

<div align="center"><sub>Created and maintained by <a href="https://imagewize.com">Imagewize</a>.</sub></div>
