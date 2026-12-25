# Vibe agents

Agent profiles in [`agents/`](../agents/) are TOML files you select with `vibe --agent NAME`, in this repository or any other. Each profile's `instructions` say which skill to load for which task; the model loads them on demand through Vibe's `skill` tool, and `enabled_skills` scopes what the agent may load.

| Agent | Role | Skills it loads |
|-------|------|-----------------|
| [`wp-reviewer`](../agents/wp-reviewer.toml) | Reviews WordPress diffs, PRs, plugins and patterns | code-review, wordpress-plugin-audit, wordpress-coding-standards, wordpress-plugin-testing, code-review-and-quality, security-and-hardening, requesting/receiving-code-review, verification-before-completion |
| [`wp-frontend-builder`](../agents/wp-frontend-builder.toml) | Builds FSE frontends: spec → anchored HTML/CSS → block theme/patterns | project-preflight, demo-project-setup, design-first-ui-prompting, landing-page, frontend-design, ui-ux-pro-max, design-system-library, design-md, ux-writing, no-ai-design-slop, better-ui, better-colors, frontend-ui-engineering, html-to-block-theme, architectural-drawing, illustration-isometric-mono, theme-style-options, theme-rules |
| [`ux-designer`](../agents/ux-designer.toml) | UI/UX design, microcopy, accessibility | brainstorming, ui-ux-pro-max, ux-writing, better-accessibility, interface-review, html-page-review, design-first-ui-prompting, no-ai-design-slop |
| [`devops-oncall`](../agents/devops-oncall.toml) | Incidents (read-only first), on-call, observability, k8s, CI/CD | incident, runbook, alerting-oncall, observability-review, observability-and-instrumentation, security-review, pipeline-review, kubernetes-ops, systematic-debugging |
| [`release-manager`](../agents/release-manager.toml) | Release gates, CI review, git flow, PR creation | release-readiness, pipeline-review, git-workflow, create-pull-request, receiving-code-review, verification-before-completion |
| [`wp-maintainer`](../agents/wp-maintainer.toml) | WordPress update rounds: screenshots, diffs, approval, deployment | wp-update-round, systematic-debugging, verification-before-completion, security-review, theme-rules |
| [`seo-content-writer`](../agents/seo-content-writer.toml) | Plans and drafts SEO content: context, keyword gaps, SERP check, first-hand proof, copy, comparison pages | product-marketing, keyword-gap-analysis, serp-check, first-hand-proof, copywriting, competitors |
| [`seo-publish-reviewer`](../agents/seo-publish-reviewer.toml) | Independent pre-publish gate: SEO audit, schema, AI-search citability, hygiene, CRO | seo-audit, schema, ai-seo, publish-hygiene, cro |
| [`outreach-marketer`](../agents/outreach-marketer.toml) | Drafts B2B cold email sequences and LinkedIn content (weekly plan, posts, repurposing) plus the manual comment queue; never sends | product-marketing, cold-email, linkedin-comment-queue, linkedin-content-planner, linkedin-post-writer |

```bash
vibe --agent wp-reviewer                    # interactive review session
vibe --agent wp-reviewer -p "review the diff against main"
vibe --agent devops-oncall -p "triage this alert"
vibe --agent seo-content-writer             # plan and draft a post, then hand it to:
vibe --agent seo-publish-reviewer -p "audit drafts/my-post.md before publishing"
```

- Wire them in by syncing the files into Vibe's agents folder (see [Quick start](../README.md#quick-start)): `mkdir -p ~/.vibe/agents && rsync -a ~/code/windfinder/agents/ ~/.vibe/agents/` — re-run after `git pull` (no `--delete` if you keep private profiles there; if you changed only one profile, `cp ~/code/windfinder/agents/<name>*.toml ~/.vibe/agents/` is enough). A symlink (`ln -s … ~/.vibe/agents`) also works and stays current, but dangles silently if the repo moves, and a private profile added there lands in this public repo. `agent_paths` is the other option but needs an absolute path: Vibe expands `~` in `skill_paths` but not in `agent_paths`, so a `~/…` entry is silently skipped and `vibe --agent NAME` reports the agent as not found.
- **Check the wiring when agents go missing.** If `~/.vibe/agents` has no toolbox profiles, `vibe --agent NAME` fails with `Agent 'NAME' not found` and spawning fails with `subagent_type_not_found`. Verify with `ls ~/.vibe/agents/*.toml` and `vibe --agent wp-reviewer -p "say hi"`. Profiles are discovered at session start; `/reload` picks up new ones in a running session. Skills need no equivalent step: `skill_paths` expands `~`, so the `skill_paths` entry in the [Quick start](../README.md#quick-start) works against this repo directly — no copy or symlink needed for skills.
- The agent name is the TOML file stem; `vibe --agent NAME` fails with the reason if a profile is invalid.
- Skills are **not** auto-loaded — the agent loads them via the `skill` tool when the task calls for it. Remove `enabled_skills` from a profile to let it load any skill the session can see.
- **Spawning from a running session needs `agent_type = "subagent"`.** Plain `agent` profiles are selectable with `--agent` but rejected by `agents.spawn` (`subagent_type_not_found`, "Unknown subagent type"). Each profile therefore ships a generated `<name>-subagent.toml` copy; spawn it by file stem: `tools.agents.spawn({ name: "draft-post", config_name: "seo-content-writer-subagent", message: "…" })`. Subagents cannot be selected with `--agent`. The copies are generated — after editing a base profile, regenerate with the loop in [`agents/README.md`](../agents/README.md#spawnable-subagent-copies), never by hand.
- **Starting a session and writing the first prompt:** `vibe --agent wp-frontend-builder` (with the path grants from [Fewer approval prompts](install.md)), with prompt templates for prototype, block-theme conversion and change requests, in [Running the agents](../agents/README.md#running-the-agents).
- See [`agents/README.md`](../agents/README.md) for wiring details and the [Vibe agents docs](https://docs.mistral.ai/vibe/code/cli/agents).

## Claude Code

The same nine agents ship as Claude Code subagents in the Windfinder plugin (`/plugin install windfinder --marketplace imagewize/windfinder`). They are generated from the TOML profiles by `scripts/build-claude-agents.py`: Vibe-only wording is swapped for the Claude Code equivalent and a short preamble maps the rest (`read_file` → Read, path grants → `.claude/settings.json` permissions). Ask for one by name (*"use the windfinder:wp-reviewer agent on this branch"*) or let Claude Code pick it from its description. Skills load through the Skill tool as `windfinder:<name>`.

---

### Live-tested in Claude Code

All nine agents have been run on a real task in Claude Code (headless, `claude -p --plugin-dir claude-code --agent windfinder:<name>`, read-only tool lists, Nov 30, 2026). `validate` and a clean-config install only prove the plugin loads; these runs prove an agent loads its skills and does its job.

| Agent | Task | Result |
|-------|------|--------|
| `wp-frontend-builder` | Build step on a design: 390px screenshot and section-gap measurement | Resolved `<toolbox>` from the skill base directory, measured the gap against the 64px budget and flagged a missing hamburger |
| `wp-reviewer` | Read-only review of a real theme diff | Severity-ranked `file:line` findings with CONFIRMED/PLAUSIBLE labels; the top finding held up and was filed upstream |
| `seo-publish-reviewer` | Pre-publish audit of a live post's draft | Prioritized list; caught an unsourced claim and names that contradicted the draft's own proof note. Repeated "could not run" per item (fixed in 1.23.0) |
| `wp-maintainer` | Dry-run update round on a Trellis site | Read the update manifest, listed pending Composer updates, full flow with backups, approval gate and rollback. Its first plan told the reader to check package names in `composer.json`; the names were right (see the re-run below) |
| `seo-content-writer` | Proof hunt and brief for a planned post | Sourced every number to a file, listed 11 unknowns, invented nothing. Skipped `serp-check` (fixed in 1.23.0) |
| `release-manager` | Dry-run release gate for 1.23.0 | GO-WITH-CONDITIONS with a gate table, steps and rollback; the plan was then used for the release |
| `devops-oncall` | Read-only 24h triage of a production WordPress server (SSH) | Followed the `incident` skill: evidence log, timeline, hypotheses, gaps and "what I would change" kept apart from what it did; rated no incident (0 server errors, healthy load, disk and memory); cross-checked a stale block list against the logs and found zero hits; noted its own visibility gaps (journals, fail2ban) instead of assuming health |
| `outreach-marketer` | Draft-only: one LinkedIn post repurposed from a published blog post, under the project's hook, no-link and no-hashtag rules | Followed the repo's rules (hook check with all five elements, closing question, front matter, alt text), mapped every claim to the source post, flagged its own guesses (image path, slug) and wrote and sent nothing |
| `ux-designer` | Review of a built landing-page mockup at 390, 768 and 1440 | Numbered notes with measured contrast, padding and tap-target faults and fixes. The GSAP scroll film cannot run headless, so it was only checked in its static fallback |

#### Re-run after the 1.23.0 fixes

The three agents fixed in 1.23.0 were re-run on the same tasks (Nov 30, 2026):

- `seo-publish-reviewer`: held. "Checks not run" (live-page curl, `exiftool`, SERP check, the separate `cro`/`schema`/`ai-seo` passes) is now listed once in a closing section instead of on every item.
- `seo-content-writer`: held. It ran `serp-check` with web search and said the angle was thin and untested for intent, instead of skipping the check.
- `wp-maintainer`: partly. It planned with the real Composer names, listed pending updates from `composer outdated`, and stated that core was current and that it found no status note about a pending core release. My first review of its names was wrong: the `wp-plugin/` prefix is correct for a wp-packages.org site, and the 1.23.0 wording that implied `wpackagist-plugin/` is now corrected to name both.
