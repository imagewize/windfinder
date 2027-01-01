---
name: theme-rules
description: "Turn a block theme's theme.json into house rules for AI agents, and lint the theme against them. Use when setting up an agent on a client's block theme, when a palette or scale changes, or when an agent keeps writing hex colors or !important. A bundled Python script writes the exact presets into AGENTS.md between markers, flags a stale block, finds hex codes that exist as presets, new !important and unknown preset slugs, and audits a theme for reserved slugs, anchor and id mismatches, unnamed groups, raw font sizes and blocks registered in the theme."
user-invocable: true
allowed-tools:
  - read_file
  - write_file
  - bash
metadata:
  version: "0.3.0"
  source: "github.com/imagewize/windfinder skills/theme-rules"
---

# Theme rules

An agent writes `#0a7cc2 !important` because nobody told it the theme already has a `primary` color. The facts are
in `theme.json`; this skill moves them into the agent's `AGENTS.md`, keeps them in sync, and checks the result.

`SKILL_DIR` below is the absolute path of this skill's folder (for example `~/code/windfinder/skills/theme-rules`).
The script needs Python 3.8+ and nothing else. It has two paths that point at the same file: `skills/theme-rules/…`
(Vibe, via `skill_paths`) and `claude-code/skills/theme-rules/…` (Claude Code, through the plugin's `skills`
symlink, or the plugin cache when installed from the marketplace). Allow the one your agent uses, or both:

- Vibe: add `python3 /ABS/PATH/windfinder/skills/theme-rules/scripts/theme_rules.py` to the `[tools.bash] allowlist`
  (see `docs/install.md`).
- Claude Code: allow `Bash(python3 /ABS/PATH/windfinder/claude-code/skills/theme-rules/scripts/theme_rules.py:*)` (and
  the `skills/` path), or approve it once per session. Run it as one command: a chained `; echo "exit $?"` is a
  second command and needs its own approval.

In a non-interactive run (`claude -p`, `vibe -p`) an unapproved call is denied, not asked, and the agent can only
report the check as not run. A live test on Nov 30, 2026 lost the `--check`/`--write` step this way.

Used by the `wp-frontend-builder` agent (check before editing a theme, `--changed --strict` before reporting done) and
`wp-maintainer` (stale check and changed-line lint in the approval summary of an update round).

## 1. Generate the rules

```bash
python3 SKILL_DIR/scripts/theme_rules.py <theme-dir>                     # print the block
python3 SKILL_DIR/scripts/theme_rules.py <theme-dir> --write AGENTS.md   # insert or refresh it
```

The block lists every palette slug with its hex, font families, font sizes, spacing sizes, layout widths, shadows, custom
values and style variations, each with the reference syntax (`var:preset|color|SLUG` in block attributes,
`var(--wp--preset--color--SLUG)` in CSS). It adds four rules: presets over raw values, no hex that matches a preset,
no `!important`, no invented slugs. It also counts the `!important` and hex literals already in the theme's CSS, so
the agent knows the baseline it must not add to.

Only the text between `<!-- theme-rules:start … -->` and `<!-- theme-rules:end -->` is rewritten. A new file gets a
`## Theme overrides (hand-written)` section below the block. That section is the client's to edit ("never touch the
footer", "headings use the `display` size"); re-running the script never changes it.

**Child themes.** If `style.css` has a `Template:` line, point the script at the child. It loads the parent's
`theme.json` from the sibling folder (or `--parent DIR`), merges it the way WordPress does, and scans CSS in both
folders. A child palette replaces the parent's whole, so the script warns when the child lacks parent slugs. It refuses
`--write` and `--check` when the parent cannot be found, rather than write a partial block.

## 2. Keep it in sync

```bash
python3 SKILL_DIR/scripts/theme_rules.py <theme-dir> --check AGENTS.md   # exit 1 if stale
```

The block carries a hash of `theme.json` (parent and child for a child theme). Run `--check` in a pre-commit hook or at the start of an update round; on
exit 1, regenerate with `--write`.

## 3. Lint the theme

```bash
python3 SKILL_DIR/scripts/theme_rules.py <theme-dir> --lint [--strict]                  # whole theme
python3 SKILL_DIR/scripts/theme_rules.py <theme-dir> --lint --changed [BASE] --strict    # only your change
```

**Use `--changed` as the gate.** On a real theme the full lint is a baseline report (hundreds of `!important` are
normal); it can never pass `--strict`. `--changed` checks only lines added since `BASE` (default `HEAD`, so
uncommitted work) plus untracked files, via `git diff`. Before reporting a theme change as done, run it with
`--strict`; on a feature branch use `--changed main`. Exit 0 means the change added no hardcoded preset colors, no
`!important` and no unknown slugs.

Reports `file:line` for a hex code that equals a palette color (and names the slug), every `!important`, and any
`var:preset|color|X` or `--wp--preset--color--X` whose slug is not in the palette or a style variation. `--strict`
exits 1 on any finding. Put the `--changed` result in the approval summary, for example "0 hardcoded colors,
0 new !important". Skips `node_modules`, `vendor`, `public`, `tests`, `styles/*.json` and
minified CSS.

## 4. Audit the theme's structure

```bash
python3 SKILL_DIR/scripts/theme_rules.py <theme-dir> --audit [--strict] [--all]            # whole theme
python3 SKILL_DIR/scripts/theme_rules.py <theme-dir> --audit --changed [BASE] --strict     # only your change
```

For faults that pass block validation and look right on the page. A new theme must have 0 faults. On an older theme use
`--changed`, as with `--lint`: most have hundreds of groups without a name.

| Fault | Why | Fix |
|---|---|---|
| `reserved-slug` | A color called `text`, `link`, `border`, `icon` or `inline`, or a font size called `custom`, makes a class that WordPress puts on blocks itself, with `!important` | Name it by role: `foreground`, `border-light` |
| `anchor-id` | The `id` is in the HTML or in the block comment, not in both. The editor changes the block on save | Write both |
| `unnamed-group` | The client sees "Group" in List View | `"metadata":{"name":"Opening hours"}` |
| `raw-color`, `raw-font-size` | The value is a preset, written out. It does not follow a change in Styles | Use the preset |
| `block-in-theme` | Content that uses the block breaks with another theme | Move the block to a plugin |
| `invalid-json` | WordPress ignores the file without a message | Fix the syntax |

`review` lines are values that match no preset: judge them. A shadow or a one-off display size may stay. The list is cut to
three per kind; `--all` prints every one. Comments, `var()` fallbacks and images in CSS are not counted.

It does not see markup that PHP builds in a string, sizes in the `font` shorthand, or `em` and `clamp()` sizes.

## What it does not do

- It does not rewrite the theme or fix findings; it reports them. Moving CSS into `theme.json` is a separate task.
- It does not read `settings.color.palette` overrides set at runtime by plugins.
- A theme's own custom property that wraps a preset (Elayne's `--elayne-accent`, which follows each style variation
  and falls back to `primary`) is allowed by the rules and not flagged; the block lists those properties under
  "Existing CSS" so the agent can reuse them instead of a raw value.
- Slug checks cover colors only. Font-size, spacing and font-family slugs are listed but not linted yet.
- A hex that happens to equal a preset but is deliberate (a brand color in an SVG or email template) is reported;
  decide by hand.

## Tested on

`~/code/nynaeve` (Sage hybrid theme) and `~/code/elayne` (FSE theme), see `docs/skills.md`. First numbers, Nov 30, 2026:
Nynaeve 555 findings (96 hex codes that are presets, 459 `!important`), Elayne 347 (1 hex, 346 `!important`).
With `--changed HEAD~10`: Nynaeve 7 (4 hex, 3 `!important`), Elayne 3 (`!important`).
