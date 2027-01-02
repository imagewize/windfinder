# Changelog

All notable changes to the windfinder repository (formerly wp-vibe-toolbox, previously mistral-toolbox) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [5.1.1] - 2027-01-02

### Fixed

- `html-to-block-theme` 1.25.0 (issue [#201](https://github.com/imagewize/windfinder/issues/201)): a fork of a starter theme no longer keeps the starter's instruction files. `fork-theme.mjs` replaces `CLAUDE.md` with a short stub that imports `AGENTS.md` and now fails while `AGENTS.md` or `.agents/` still contain the starter's name; `references/forking-a-starter-theme.md` treats `AGENTS.md`, `CLAUDE.md` and `.agents/` as instruction files to rewrite, separate from the lineage docs (`CHANGELOG.md`, `README.md`, `readme.txt`, `LICENSE.md`); the validation checklist has a matching gate. `wp-frontend-builder` writes `CLAUDE.md` (the stub) at theme creation, next to `AGENTS.md`, `README.md` and `CHANGELOG.md`.

## [5.1.0] - 2027-01-02

### Added

- `performance-optimization` 1.1.0: a Core Web Vitals reference (reading field and lab numbers, the
  parts of LCP and INP, causes of layout shift, and what WordPress core already does), adapted from
  `addyosmani/web-quality-skills`.

## [5.0.0] - 2027-01-02

Major version: five skills and one agent moved to warder. Breaking: a config that names `windfinder:<moved-name>` has to use `warder:<name>`.

### Changed

- `security-review` 1.0.5, `security-and-hardening` 1.0.5 and `wp-update-round` 1.3.2 name warder as the source of the skills they refer to. `check-repo.py` accepts those names when the text links to warder.

### Removed

- **Moved to the new repository [imagewize/warder](https://github.com/imagewize/warder):** the skills `incident`, `runbook`, `observability-review`, `observability-and-instrumentation` and `pipeline-review`, and the `devops-oncall` agent. None of them is specific to WordPress. In Claude Code: `/plugin install warder --marketplace imagewize/warder`. In Mistral Vibe: add `~/code/warder/skills` to `skill_paths`, sync `~/code/warder/agents/`, and delete the old `devops-oncall*.toml` from `~/.vibe/agents/` if you do not want the agent. Git history from before the move stays here. Windfinder keeps 42 skills and 4 agents; `security-review` stays because `wp-maintainer` loads it.

## [4.2.0] - 2027-01-02

### Added

- `html-page-review` 1.16.0: `save-site.mjs` saves pages of a live site as plain HTML files with their CSS, images and fonts, without scripts. It reads only, blocks everything but GET, and needs `--allowed`: only for a site you own or may rebuild.
- `html-to-block-theme` 1.23.0: `references/live-site.md`, for rebuilding an existing live site: what to ask, save the pages, convert the saved files, compare every page.
- `html-to-block-theme` 1.24.0: `references/figma.md`, for a design that comes as a Figma `.fig` file. It points to a8cteam51's `fig-to-html` for the step to HTML, with a fork as fallback if that repository is deleted; there is no converter of our own.
- `evals/save-site/`: a small difficult site to test the script on. It needs no model and runs in CI.
- `theme-rules` 0.3.0: `--audit` reports faults that pass block validation: reserved preset slugs, `anchor` and `id` that do not match, groups without a name, colours and font sizes that are a preset written out, blocks registered in the theme, and JSON that does not parse. `--changed` limits it to your change. `wp-frontend-builder` runs it before reporting done.
- `evals/theme-rules/`: a broken theme with one of every fault and a good one with the lookalikes. It needs no model and runs in CI.
- `html-to-block-theme` 1.22.0: `references/client-editing.md`, for a site the client can edit. Every group gets a name for List View, the homepage becomes a page with its photos in the media library, and a change in Site Editor > Styles has to reach the page. The examples and the blog templates have group names.
- `html-to-block-theme/scripts/create-pages.php`: imports the theme photos of image, cover and media-text blocks into the media library, and `front:home="Home"` makes a page the homepage. Tried on 59 Elayne patterns: 48 photos imported, no new validator problem in 1,436 blocks.
- `html-page-review` 1.15.0: `styles-reach.php` and `styles-reach.mjs` list the colours, sizes and fonts that do not follow a change in Site Editor > Styles. Nothing is saved on the site. No false alarm on pages of Elayne and Aviendha patterns.
- `evals/html-to-block-theme/`: the source has a photo, and the scorer checks group names, the media library and the Styles check. Two recorded runs with 1.22.0: 8 of 8 each.
- `evals/wp-project-setup/`: a source command (`source/bakery.txt`, a `/wp-project-setup a bakery …` run), an answer key (`expected.json`) and a dependency-free scorer (`score.mjs`, Node 18+) that checks a produced project — required files, no leftover `{{…}}` placeholders or template comments, the `setup.yml` values, the nine `PROMPTS.md` status rows, the Mode B stage 4 prompt with its section-to-block list, the first commit on `main` — and with `--url`/`--site-path` the local site's status code and active plugins. First recorded run: 48 of 48 with Mistral Large 4 in Mistral Vibe.

### Changed

- `design-system-library` 1.1.2: names the fork `imagewize/ux-ui-agent-skills` as the fallback for specs that are not included here, for when the upstream repository is deleted.
- `html-to-block-theme` 1.22.1: step 5 runs the theme audit, and its eval scores it. The reserved colour slugs now include `icon` (Social Icons) and `inline` (highlighted text), found in the WordPress 7.2 code.
- `wp-project-setup` (1.27.0), from the first recorded eval run: every fact the agent chose itself gets "(assumed)" in the brief, not only the invented name; the sections in prompt 1, the section-to-block list and the photo list must name the same sections (the run asked for photos for a strip that prompt 1 left out); and a line that names a block style points at a pattern that shows it.
- `evals/wp-project-setup/`: checks that at least three lines of the project's `README.md` are marked "(assumed)". Second recorded run, with 1.27.0: 49 of 49.
- `docs/sources.md`, the sourcing plan and `wordpress-plugin-audit` (1.0.4): `WordPress/agent-skills` now ships a GPL-2.0-or-later license. It stays reference-only.
- `evals/html-to-block-theme/`: first recorded runs, file checks only: 4 of 5 with 1.21.1, 5 of 5 with 1.21.2.
- `evals/html-to-block-theme/`: first recorded layout runs. Three themes match the source to the pixel at 390px and within 35 pixels at 1280px; file checks 5 of 5 each. The README lists the differences that are only markup, and what the eval does not cover.

### Fixed

- `evals/html-to-block-theme/`: the layout report missed a card without a background, a wrong footer and a gap between sections. It now compares 11 selector pairs instead of 4, and measures y from the top of the page.
- `html-to-block-theme` 1.21.3: `"blockGap": "0"` on `main` does remove the gap between its sections (checked on WordPress 7.2, same code in 6.6). The rule said it does not always, and asked for extra CSS. The gap that stays is the one between header, `main` and footer.
- `html-to-block-theme` 1.21.2: a block's `id` and its `anchor` setting must be written together. The first eval run left out `anchor` on two sections, which the editor then rewrites on save.
- `html-to-block-theme` 1.21.1: the default palette and examples named colours `text` and `border`. WordPress turns those into `.has-text-color` and `.has-border-color` with `!important`, classes core also puts on other blocks, so the preset recoloured them. They are now `foreground` and `border-light`, and the rules and the checklist forbid `text`, `link` and `border`.
- `evals/html-to-block-theme/validate.mjs`: a paragraph with a stray `style` passed, because `parse()` marks it valid. The validator now also calls `validateBlock()`.

## [4.1.0] - 2027-01-01

### Added

- `evals/html-to-block-theme/`: a source page, an answer key and a scorer, with a block validator on the WordPress 7.2 packages that also reports markup the editor rewrites on save. No model run is recorded yet.

### Fixed

- `html-to-block-theme` 1.21.0: "never inline `style=""`" was wrong. Blocks save their styles that way, and removing one can make the editor drop a setting without an error. The rule now says to keep saved markup in step with the block attributes.
- `html-to-block-theme` references: block examples that were invalid or rewritten on save (button, image, cover, bound heading, sticky group, footer group, navigation link, i18n pattern), and two APIs that do not exist (`core/site` binding source, `wp_parse_blocks()`).

### Changed

- `html-to-block-theme`: `SKILL.md` cut from 434 to 245 lines; principles, rules, pitfalls and verification lists that repeated each other are merged.
- `README.md` opens with a picture of the design options and a first command to run on an existing block theme (`theme-rules` lint), with its output on Elayne.

## [4.0.0] - 2026-12-29

Major version: the `release-manager` agent and the `release-readiness`, `git-workflow` and `create-pull-request` skills are removed, which breaks any config that names them (`vibe --agent release-manager`, `windfinder:release-manager`, spawning `release-manager-subagent`, and the `/release-readiness`, `/git-workflow`, `/create-pull-request` slash commands). Release details already live in each theme's or plugin's own `AGENTS.md`/`CLAUDE.md`, which outrank any skill or agent profile, so the toolbox no longer ships its own release flow.

### Removed

- `release-manager` (base profile, generated `-subagent.toml` copy and generated Claude Code subagent `claude-code/agents/release-manager.md`): releases run from the repository's own `AGENTS.md`/`CLAUDE.md` rules. 5 agents remain.
- `release-readiness`, `git-workflow` and `create-pull-request`: only the `release-manager` agent loaded them. 47 skills remain. Open PRs with `gh` directly — body via `--body-file`, never inline backticks in a double-quoted `--body`.
- Mentions of the removed names in `observability-and-instrumentation`, `observability-review`, `pipeline-review`, `wordpress-plugin-audit`, `AGENTS.md` and the docs now point at the project's own release rules. README counts, `docs/skills.md`, `docs/agents.md`, `agents/README.md`, `docs/principles.md`, `docs/sources.md`, `docs/credits.md` and `NOTICE.md` updated; the `with \`write_file\` and pass` swap left `scripts/build-claude-agents.py` together with the agent.

### Added

- `scripts/check-repo.py` fails when a skill's files differ from `origin/main` without a higher `metadata.version`. CI fetches the full history for the comparison.

### Fixed

- `docs/sources.md`: the three `BagelHole/DevOps-Security-Agent-Skills` import rows pin the commit that exists upstream; two digits were swapped.

**Upgrading a local clone:** the `agents/` sync (`rsync -a`) does not delete files, so remove the old profiles yourself: `rm ~/.vibe/agents/release-manager.toml ~/.vibe/agents/release-manager-subagent.toml`, then `/reload`. A symlinked `~/.vibe/agents` needs only the `git pull` and `/reload`.

## [3.0.0] - 2026-12-29

Major version: `kubernetes-ops` and `alerting-oncall` are removed, which breaks any config that names them. The rest makes the skills lighter to load: shorter descriptions, and details read only when needed.

### Added

- `check-repo.py` reports a skill that names a skill, slash command or shared document that is not in the repository. It found 113 such references, all fixed below.

### Changed

- 47 skill descriptions rewritten: what the skill does and when to use it come first, and licence and origin are left to `license` and `metadata.source`. All 52 together go from about 18,300 to 12,100 characters, which an agent reads in every session. Each changed skill has a new patch version. `AGENTS.md` has the rule for new skills.
- `html-page-review` 1.14.0: the editor comparison, design-token check and speed check moved to `references/`, read only when needed. `SKILL.md` goes from about 25,000 to 21,000 characters. The scripts are unchanged.
- `html-to-block-theme` 1.20.0: the parity gate, editor gate and design pass moved from step 1 to step 5, where they run, with the details in `references/matching-the-source.md`. The design-token rule moved to step 3. The rules themselves are unchanged. The skill now says that `conversion-report.md` is a file you write, not one to read.
- `wp-project-setup` 1.26.0: `SKILL.md` cut from about 48,000 to 35,000 characters. Step 7 (photos), the WooCommerce set-up, and the HTTPS, Playwright and preview notes moved unchanged to `references/photos.md`, `shop.md` and `local-site.md`, read only when needed. Step numbers are the same, so existing `PROMPTS.md` files keep working.
- `wp-frontend-builder`: instructions cut from about 18,000 to 10,000 characters. They load in every session, and much of them repeated `html-to-block-theme` and `html-page-review`. Mode B details, hover checks and mobile-nav options are now pointers to those skills; the spacing budget, skill routing, handoff rules, parity rule, and the screenshot and measuring commands stay in the profile.
- `wp-frontend-builder` can load `elayne-pattern-generator` for patterns in the Elayne theme and its child themes.
- `ux-designer` can load `better-colors` and `better-ui`, which `interface-review` uses for its color and UI findings.

### Removed

- `kubernetes-ops` and `alerting-oncall`: not used in the WordPress work this toolbox is for. `devops-oncall`, `incident`, `release-readiness` and `security-review` no longer refer to them; alert quality is covered by `observability-review`. 50 skills remain.

### Fixed

- `interface-review` 1.1.0 could not finish a review: it handed severity, coverage and the verdict to `better-interface`, which was never imported, and told the agent to stop without it. These now ship in its own `review-format.md`, condensed from the same upstream commit. Copy goes to `ux-writing`; layout and typography are judged from the diff.
- `incident`, `runbook`, `security-review`, `pipeline-review`, `observability-review` and `release-readiness` told the agent to read a shared contract, finding format and plan template that were not imported. Each skill now has a short "Shared rules" section with what it needs, condensed from the same upstream commit, and `incident` lists the sections of its investigation document.
- `wordpress-plugin-audit` routed findings to upstream skill names. It now uses the names in this repository (`wordpress-coding-standards`, `wordpress-database`, …) or says to fix the finding directly.
- Pointers to missing skills removed or replaced in `better-ui`, `better-accessibility`, `better-colors`, `git-workflow`, `code-review-and-quality`, `observability-and-instrumentation`, `security-and-hardening`, `writing-plans`, `test-driven-development`, `wordpress-coding-standards`, `wordpress-database`, `wordpress-plugin-testing` and `wordpress-woocommerce`.

## [2.0.0] - 2026-12-29

Major version: the plugin loses 18 skills and 3 agents to gleeman — breaking for any config that references `windfinder:<moved-name>`; those become `gleeman:<name>`.

### Changed

- **Split:** the content, marketing and sales skills and agents moved to the new companion repository [imagewize/gleeman](https://github.com/imagewize/gleeman) ([#210](https://github.com/imagewize/windfinder/issues/210)). Moved skills: `ai-seo`, `cold-email`, `competitors`, `copywriting`, `cro`, `first-hand-proof`, `keyword-gap-analysis`, `landing-page`, `linkedin-comment-queue`, `linkedin-content-planner`, `linkedin-post-writer`, `product-marketing`, `publish-hygiene`, `real-browser-control` (with `scripts/real-browser-driver.mjs` + `examples/`), `schema`, `seo-audit`, `serp-check`, `upwork-proposal`. Moved agents: `outreach-marketer`, `seo-content-writer`, `seo-publish-reviewer`. **Prefix change:** in Claude Code the moved skills change from `windfinder:<name>` to `gleeman:<name>` once you install the gleeman plugin (`/plugin install gleeman --marketplace imagewize/gleeman`). In Mistral Vibe add gleeman's `skill_paths` entry (`"~/code/gleeman/skills"`) and re-sync `~/code/gleeman/agents/` into `~/.vibe/agents/`; projects that list both skill paths update once. Windfinder keeps 52 skills and 6 agents (theme building, review, DevOps, release); the moved folders' pre-split git history stays in this repository, gleeman starts fresh.
- `wp-frontend-builder` keeps `landing-page` in `enabled_skills`, so Vibe can load it once gleeman is installed (Vibe ignores a listed name that is not). The Claude Code agent loads it as `gleeman:landing-page`. Without gleeman, both say so and build without it. `check-repo.py` allows this one name through `COMPANION_SKILLS`.
- `wp-project-setup` 1.25.1: the landing-page prompt it writes names gleeman as the source of `landing-page` and continues without it when it is not installed.
- `html-page-review` (1.13.1) and `wp-project-setup`'s `PROMPTS.template.md` point at gleeman for `real-browser-control` (logged-in/SSO page reviews).
- `docs/skills.md`, `docs/agents.md`, `docs/workflow.md`, `docs/install.md`, `docs/sources.md`, `docs/credits.md`, `docs/principles.md`, `NOTICE.md`, `README.md` and `AGENTS.md` updated for the split. Related issue #162 moved to gleeman.

## [1.45.0] - 2026-12-29

### Added

- `html-to-block-theme` 1.19.0: phone-sized theme photos. `assets/theme-images/images.php` gives photos in `assets/img/` a `srcset`, `width`, `height` and loading attributes, and `scripts/theme-image-sizes.sh` writes the 800px and 1200px copies. `wp-project-setup` 1.25.0 puts both into the stage 4 prompts (Mode A and B). Tried on two built demos: homepage weight from 3.8 and 3.9 MB to 0.4 MB, throttled LCP from 11 and 18.5 s to about 2 s, no image box moved.
- `html-page-review` 1.13.0: speed check of a built block theme. `perf.mjs` loads a page as a phone on a slow connection and reports LCP, layout shift and what moved, weight by type, render-blocking files, the fonts of the first screen and whether they are preloaded, jQuery and slider libraries, and oversized images, against limits set from four themes built with the toolbox. It refuses `file://`, because throttling does not apply there. `evals/html-page-review/perf/run.mjs` checks it on a page with planted faults and a clean one.
- `wp-project-setup` 1.24.0: `PROMPTS.md` has a stage 8, speed check, with a report-only round and an apply round. `docs/start-a-site.md` lists it.

### Changed

- `wp-frontend-builder` can load `html-page-review`, which its instructions and `PROMPTS.md` stages already asked for, and runs the speed check with it.
- `html-to-block-theme` 1.18.0, `asset-optimization.md`: preload the H1's font file, keep layout CSS render-blocking, sliders without a library, and theme-folder images get no `srcset` or `fetchpriority`.

### Fixed

- `asset-optimization.md` said WordPress inlines the CSS of blocks above the fold. It inlines stylesheets that have a `path`, smallest first, up to `styles_inline_size_limit`.

## [1.44.0] - 2026-12-28

### Changed

- **Renamed:** the `demo-project-setup` skill is now `wp-project-setup` (1.23.0), because it also sets up client themes and block-theme conversions. Use `/wp-project-setup` (Claude Code: `/windfinder:wp-project-setup`). Projects set up earlier name the old skill in their `PROMPTS.md`; change it there. Mistral Vibe users: sync `agents/` to `~/.vibe/agents` again after pulling.
- `docs/start-a-site.md`: step 2 treats Mistral Vibe and Claude Code equally. A table gives the slash command for each tool, and every slash-command example, the guided mode included, is shown for both.

### Fixed

- `demo-project-setup` 1.22.1: the set-up report and the guided mode's brief say that the three design mock-ups come in the follow-up run, and the guided mode no longer asks for an Unsplash key before the project folder exists.

## [1.43.0] - 2026-12-28

### Added

- `demo-project-setup` 1.22.0: guided mode. `/demo-project-setup` (Claude Code: `/windfinder:demo-project-setup`) with nothing after it asks for the details in three short rounds, accepts "you decide", shows the finished brief and writes no file before the user agrees. The confirmed brief is saved in `INITIAL-PROMPT.md` below the command. The one-line form with arguments works as before. `README.md` and `docs/start-a-site.md` describe it.

## [1.42.0] - 2026-12-28

### Changed

- `demo-project-setup` 1.21.0: checks the project folder before writing anything. A folder that already holds a project stops the run, also in a run without questions, and existing files are never overwritten; a missing or empty folder, or one with only `images/`, `.env` or `INITIAL-PROMPT.md`, goes on as before. `docs/start-a-site.md` says which folder to use.
- `README.md`: the quick start for a new site shows the `/demo-project-setup` slash command instead of pointing to a starter prompt. The steps that apply to both Mistral Vibe and Claude Code have their own section, no longer under the Claude Code heading.

## [1.41.0] - 2026-12-28

### Added

- `demo-project-setup` 1.20.0: slash-command arguments — `/demo-project-setup a bakery in ~/code/bakery-demo` (Mistral Vibe) and `/windfinder:demo-project-setup …` (Claude Code) start the setup directly, with no prompt to write. `docs/start-a-site.md` makes the slash command the recommended start (Option 0). The grammar lives in the skill under "Slash-command arguments".

### Changed

- `README.md` is shorter: the quick start keeps only the install commands, the design-to-live-site table is now a one-line pointer to `docs/workflow.md`, and the demo screenshots, the "which skills to start with" note and the "about the name" note moved to `docs/start-a-site.md`, `docs/skills.md` and `docs/principles.md`.
- `demo-project-setup` 1.19.0: the setup run writes the verbatim starter prompt to `INITIAL-PROMPT.md` at the project root and keeps it in the first commit, so a new project records how it was started. (europa-demo has such a file because its initial prompt asked for it: "Keep this file (INITIAL-PROMPT.md) in the first commit.") The generated `PROMPTS.md` links to it from stage 0, and `docs/start-a-site.md` tells the user the prompt is saved and lists the file.

## [1.40.0] - 2026-12-27

### Added

- `html-page-review` 1.12.0: `parity.mjs` compares position and paint for the named pairs, not only box size — x offset, y offset inside the section (a reordered block), markup order, text and background colour, the offset of the text inside its box (a label at the top of its tap target) and containment (a right edge passing the parent's content edge or the grid cell, e.g. a content-box date input overlapping the next field). `measure.mjs` reports the fields behind them per item: the section's box, parent/grid-cell containment, text offset and sibling index. `evals/html-page-review/` runs the gate on a fixture with the six faults from issue #199 and an alpha-only colour change, and fails when one is not reported or when the reference compared with itself differs (7 of 7, control clean, on the last run). Grid containment takes the cell from numbered grid lines or the item's own position, so full-row, spanning and following fields are not reported as overflowing; colours are compared with their alpha. A section also covers `.alignfull` inside `main`, and a new `--section` option names other wrappers, such as plain `div` bands.
- `html-to-block-theme` 1.17.0: a stricter done rule for the design-pass rounds — a compare round is done only after its last edit, with every screenshot slice of both pages opened side by side at each width (closed and open menu included); an accepted difference needs both x and width measured; every apply round ends with a fresh `parity.mjs` compare, not a re-check of only the applied numbers. Mode B reference notes for the three recurring causes (border-box on Contact Form 7 inputs, `align-items: center` on a text nav toggle, resetting auto side margins under `max-width`, which core sets with `!important`: left-justify the group's layout or use `margin-inline: 0 !important`) in `references/composing-with-aludra.md`, step 4 item 12.

### Changed

- `wp-frontend-builder` agent: the Mode B paragraph carries the parity done rule (fresh compare after apply rounds, side-by-side screenshot slices, x and width for an accepted difference).
- `html-to-block-theme` 1.16.1: step 7 of `composing-with-aludra.md` no longer has forks copy `!important` where Aludra releases after 2.48.3 drop it (imagewize/aludra#104).

## [1.39.0] - 2026-12-26

### Added

- `html-page-review` 1.11.0: `editor-css.mjs` lists theme CSS that only matches on the front end, because it needs `.entry-content` or a body class such as `.home` or `.single`. It reads files only. On Aviendha 1.18.14 it lists 44 rules; `editor-parity.mjs` sees only the templates and pages it is pointed at.
- `html-page-review` 1.11.0: `editor-parity.mjs --exact` lists every difference over 1px.
- `html-to-block-theme` 1.16.0: the fix for post content styles, and for core's flex margin reset winning in the editor, in `troubleshooting.md`.

### Changed

- `html-page-review` 1.11.0: `editor-parity.mjs` says how many smaller differences it left out per section, and how large they are. It used to say "No differences beyond the tolerance" for a section that was up to 8% off.
- `html-to-block-theme` 1.16.0 and `demo-project-setup` 1.18.0: the editor gate starts with `editor-css.mjs`.

## [1.38.0] - 2026-12-26

### Added

- `html-page-review` 1.10.0: `editor-parity.mjs` compares a page on the front end with the same template or page in the WordPress editor, per section and at the same canvas widths. Sentinel checks that blocks are valid and `parity.mjs` checks the front end, so a block that is valid but looks broken in the editor passed both.
- `html-to-block-theme` 1.15.0: an editor gate after sentinel, and a table of causes in `troubleshooting.md`: `<InnerBlocks />` wrapper divs, body classes the canvas does not have, the inline image height and ties with core's block gap.
- `demo-project-setup` 1.17.0: the Mode B conversion prompt runs the editor gate.

### Changed

- `html-to-block-theme` 1.15.0: pass the front-end stylesheet to `add_editor_style()` instead of copying its rules into `editor.css`. A copy goes stale and does not help when the selectors miss the editor's markup.

## [1.37.0] - 2026-12-26

### Changed

- `html-to-block-theme` 1.14.0: Mode B keeps Aludra blocks first, with one exception. When the design overrides a block's frame, heading style and grid all three, the section is built from core blocks. `composing-with-aludra.md` explains the test with measured numbers, treats a long design layer as a reason to look per section, and has a command that counts the CSS lines per section (#192).
- `html-to-block-theme` 1.14.0: names the `hero-photo` options of Aludra 2.48 (no overlay, text below the photo, Middle left).
- `demo-project-setup` 1.16.0: the stage 4 prompt asks for a table with the choice and reason per section before building, and for CSS lines per section in the report.

## [1.36.0] - 2026-12-26

### Added

- `design-system-library` 1.1.0: `references/site-types.md` lists four systems for each of eight types of site, with their structure and what they need, and `references/font-matches.md` gives open-licence matches for the commercial fonts they use.
- `demo-project-setup` 1.15.0: a step to choose the design. After the photos are in, the agent makes three mock-ups with the project's own photos, from systems that suit the type of site, and the user picks one (`references/design-choice.md`).
- `demo-project-setup` 1.15.0: set-up reads the designs, fonts and heroes of recent projects from their `PROMPTS.md` and avoids them, and stage 1 records its own as `Design: …; Fonts: …; Hero: …`.

### Changed

- `html-to-block-theme` 1.13.1: the phone menu button and the open menu follow the design. The reference now also names the word "Menu" (`"hasIcon":false`) next to the two icons.
- `demo-project-setup` 1.15.0: prompt 1 no longer asks for a standard hamburger, and each mock-up has its own phone menu.
- `prompts/design-from-brief`: both prompts ask for a phone menu in the page's own design.
- `README.md`: mentions `project-preflight` in "Start a new site" and in the set-up step.

## [1.35.0] - 2026-12-25

### Added

- `project-preflight` 1.0.0: checks that the machine has the tools a project needs (Node 22+, Chrome, WP-CLI, the `wp valet` package, a database server, the starter theme, …) for the chosen environment and base theme. It shows every check as OK, WARN, MISSING, NOT CHECKED or SKIPPED, the install command for what is missing and a verdict, and installs nothing itself.
- `demo-project-setup` 1.14.0: runs `project-preflight` before any file is written and stops when setup cannot work. Until now a missing tool showed up partway through a stage.
- `wp-frontend-builder`: can load `project-preflight`.

### Changed

- `docs/contributing.md`: how to run `check-repo.py` with `uv`, without installing PyYAML.
- `demo-project-setup` 1.13.2: when the photos come later, the setup report also says that the agent can search for them, and that an Unsplash key goes in the project's `.env`. It only listed photos to download by hand.
- `docs/start-a-site.md`: the short starter prompt and its example say whether the site uses photos or drawings, and a note says that setup needs no Unsplash key.

## [1.34.1] - 2026-12-25

### Changed

- `demo-project-setup` 1.13.1: the project can be a landing page. Prompt 1 always said "not a landing page"; it now names the kind of page, and for a landing page it loads `landing-page` and forbids invented proof.
- `docs/start-a-site.md`: a table for one page, a small site, a full site or a landing page, and a prompt to add pages later.
- `docs/start-a-site.md`: the short starter prompt names the other pages, the blog and the language, and has a filled-in example.
- `README.md` and `docs/workflow.md`: the overview tables have a step for the secondary pages and the blog templates.

## [1.34.0] - 2026-12-25

### Added

- `html-to-block-theme` 1.13.0: `references/secondary-pages.md`, for the pages after the homepage. About, services and contact are composed from the homepage's section patterns and Aludra's page patterns, without an HTML prototype per page, and checked in one batch.
- `html-to-block-theme`: `scripts/fork-theme.mjs` copies and renames a starter theme in one command and fails when an old name is left. Until now the agent did this with one text replacement at a time.
- `html-to-block-theme`: `scripts/blog-templates.mjs` gives an Aviendha or Winespring fork a blog index, archive, search and 404 page with a title band and post cards. The starters have plain versions there.
- `html-to-block-theme`: `scripts/create-pages.php` (WP-CLI) creates all pages from the theme's page patterns in one command, with editable blocks, and leaves existing pages alone.
- `wp-frontend-builder`: uses the secondary-pages reference for pages after the homepage.
- `demo-project-setup` 1.13.0: stages 6 (secondary pages) and 7 (blog and other templates) in the generated `PROMPTS.md`, and the keys `pages` and `blog` in `setup.yml`.

### Changed

- `demo-project-setup`: stage 4 now makes one pattern per homepage section instead of one pattern for the whole page, so other pages can reuse the sections.

## [1.33.0] - 2026-12-25

### Added

- `evals/code-review/`: a repeatable test for the `code-review` skill. A small block theme gets a change with 11 planted bugs and six decoys that look wrong but are fine. `eval.py setup` makes the git repository, `eval.py score` compares a saved review with the answer key. It sits outside `skills/`, so it does not ship with the plugin.
- `prompts/code-review/`: the prompt for reviewing a branch in Mistral Vibe or Claude Code, with one recorded run on that theme: all 11 bugs found, no decoy reported.

### Changed

- `demo-project-setup` 1.12.0: photos are now chosen before they are downloaded. `scripts/fetch-unsplash.mjs` took the first search results unseen; on a boat rental demo one of the first nine photos was usable. Its replacement, `scripts/fetch-photos.mjs`, has two steps: `search` saves previews and a numbered contact sheet outside `images/`, `get` downloads the chosen numbers and prints their `CREDITS.md` rows. It also searches Openverse, which needs no key and has photos of real places. The credits table has a licence column, and the generated `.gitignore` lists `photo-candidates/`.
- `html-page-review` 1.9.1: `parity.mjs` measures all selectors in one Chrome start per page and width instead of one start per selector, and shows its progress. A comparison with 30 pairs at three widths takes 14 seconds; before, it was stopped after five minutes without output. An invalid selector or pair is now an error instead of counting as zero elements, and a pair that matches nothing on either page is reported instead of passing as "no difference".
- `demo-project-setup` 1.11.1: the option to fetch photos with an Unsplash key is now in the generated `PROMPTS.md` (stage 0, with a prompt to paste) and in `docs/start-a-site.md`. Until now only the skill's step 7 and the script described it, so both pages read as if photos had to be downloaded by hand. The skill's file list names `scripts/fetch-unsplash.mjs`.

## [1.32.1] - 2026-12-25

### Added

- `scripts/check-repo.py` and a GitHub Actions workflow, `checks.yml`, that runs it on every pull request and on `main`. It fails on broken relative links and headings, invalid skill frontmatter, agents that name a missing skill, stale `-subagent.toml` copies, README counts that differ from the repository, and a plugin version that differs from the latest release here. The workflow also runs `build-claude-agents.py --check` and a syntax check of every script.

### Fixed

- `security-and-hardening` 1.0.2 and `performance-optimization` 1.0.2: every link to the pattern files was dead, because `hardening-patterns.md` and `optimization-patterns.md` sat next to `SKILL.md` instead of in `references/`. Both files moved.
- `design-system-library` 1.0.3: `aesthetic-systems.md` pointed to upstream taste, motion, adapter and script files that were never imported. It now names the `no-ai-design-slop` and `better-ui` skills instead.
- `docs/install.md`: the tool-hygiene note has the anchor that `demo-project-setup` and `html-to-block-theme` link to.

## [1.32.0] - 2026-12-25

### Added

- `demo-project-setup` 1.11.0: a shop demo (`winespring-mode-b`) now gets WooCommerce itself, with currency, categories, products and a check that a category page really is one. Step 3 installed only Aludra and Contact Form 7, so the shop links of a Winespring demo had nothing behind them. Every Valet site also gets pretty permalinks (with plain ones, unknown paths show the homepage with status 200) and an HTTPS check: `valet secure`, `valet trust` when it asks for a password, and a search-replace of the stored `http://` addresses. The shop commands were run on a WordPress 7.2 site with WooCommerce 11.4.

### Fixed

- `html-to-block-theme` 1.12.2: broken examples in `interactivity-api-advanced.md`. Hydrated keys were declared again in `store()` (`posts: []`), which overwrites the server state, so the list PHP rendered disappeared when the script ran; the hydration, load more, search, like and status examples now leave them out. The modal used an undefined `state` and never called `onModalClose`, so closing it left the focus trap active and did not return focus; one watch callback with a cleanup function now does both, and `hidden` keeps the closed modal out of the tab order. Load more added raw REST posts to a list that reads `title` and `url`, so new items had no text or link; they are now converted to the hydrated shape. The REST fetch example had both faults. Request URLs also work with plain permalinks. The load-more and modal examples were run in Chrome with WordPress 7.2's Interactivity module.

## [1.31.0] - 2026-12-25

### Added

- `prompts/design-from-brief/`: turn a short brief into one HTML page, ready for `html-to-block-theme`. `BRIEF.md` is the form, `CLI.md` the prompt for Mistral Vibe and Claude Code, `CHAT.md` the prompt for chat apps, with the rules written out because a chat cannot load skills. Three recorded runs: the bakery and architect demos from the command line, and the architect brief through the chat prompt without tools.

### Fixed

- `html-to-block-theme` 1.12.1: the Interactivity API examples in `accessibility.md` and `interactivity-api-advanced.md` used comparisons, ternaries and joined strings as directive values. WordPress reads a directive value as a path, so the tabs, slideshow, search and like examples did not work. They now use getters, with translated texts passed from PHP. The tab example also gained ids, arrow keys and support for several tab sets on a page, and names `core/tabs` (WordPress 7.0+) first. List examples put `data-wp-each` on a `<template>` with `data-wp-each-key`; on a `<ul>` they rendered nothing. Run in Chrome with WordPress 7.2's Interactivity module.
- Border radius presets: ten design skills, `wp-frontend-builder` and both Le Chat prompts said WordPress has no `--wp--preset--border-radius--*`. It does since 6.9 (`settings.border.radiusSizes`), and the reviewer prompt rejected valid code. Patch versions bumped.

## [1.30.0] - 2026-12-25

### Added

- `html-page-review` 1.9.0: new `design-tokens.mjs`. With one URL it prints a prototype's `:root` tokens as proposed `theme.json` presets. With two it compares them with the values the live WordPress site serves, resolved at several widths, and lists each token whose name means another value there, is missing, or lives on under another slug. It replaces the grep-and-compare by hand in the conversion steps. Tested on the bakery and Scarpa Classica demos on WordPress 7.2, where it finds the `secondary`/`tertiary` clash that once painted the bakery's mobile menu brown.

### Changed

- `html-page-review`: the headless Chrome code of `measure.mjs` moved to a shared `chrome.mjs`; its output is unchanged.
- `html-to-block-theme` 1.12.0 and `demo-project-setup` 1.10.2: the token steps use `design-tokens.mjs`. `docs/install.md` lists `parity.mjs` and `design-tokens.mjs` in the example allowlist.

## [1.29.0] - 2026-12-25

### Added

- `scripts/real-browser-driver.mjs`: direct stdio driver for the Real Browser MCP server, for sessions where the server is not (yet) registered in the agent's MCP config. Spawns the pinned clone (`~/code/real-browser-mcp`, override with `REAL_BROWSER_MCP_DIR`), retries tool calls while the Chrome extension reconnects (backoff up to 30s), and runs either a single tool call or a batch from a `--calls` file. Pairs with the `real-browser-control` skill.
- `scripts/examples/social-feed.example.mjs`: generic `--calls` example for reading any social feed (posts rendered as `<article>` / `role="article"`) through the driver — navigate, scroll, extract post text + permalinks via `browser_run_action`. Read-only by design; engagement actions stay manual. Platform-specific presets (LinkedIn, Mastodon, Facebook) intentionally stay out of this public repo.

### Changed

- `README.md`: a GitHub stars badge and a request to star the repo. Plugin installs and updates reach GitHub only as anonymous clones, indistinguishable from mirror bots, so stars are the only usage signal the traffic data can't fake.
- `linkedin-comment-queue` 1.3.0: new "Reading your own posts' analytics" block — harvest each post's own `/analytics/post-summary/urn:li:activity:<id>/` link from the activity feed (`main a[href*="post-summary"]`) and record impressions **and members reached** (impressions count repeat views; members reached is the unique-looks number), plus comments, reposts, profile views per post. The feed's "N impressions" matches the analytics page, but the post-page sidebar can count differently, and own posts often expose no `/feed/update/` anchor (timestamp is a span without href) — build the post page from the activity urn and read the "Most relevant" thread. Repost share-urns open the original post's page, so keep the wrapper's and the original's numbers separate. In Vibe, parse `result.content[0].text` from `browser_run_action` (the result is wrapped). Workflow step 4 now reads analytics per post. Batching note: wait on selectors, not fixed delays, and run one batched read — call spam makes the extension flap.
- `real-browser-control` 1.1.0: workflow step 9 (was 8) and a new error-scenario row — batch calls into one sequence, prefer `browser_wait({ selector, state })` over fixed `delay`s (fixed-delay call spam makes the extension flap disconnect/reconnect), and use `scripts/real-browser-driver.mjs` retries on cold starts (extension backoff up to 30 s).
- `real-browser-control` 1.2.0: new "Exports first" rule and a GSC/JS-heavy-app playbook, learned from a Dec 19, 2026 Search Console read — use site exports (EXPORT → Download CSV) and read the file from disk instead of scraping JS tables; `browser_run_action` (returns the result directly, bypasses CSP) is now the read workhorse and `browser_evaluate` is documented as value-less in this build; query+click atomically in one `run_action` because snapshot refs go stale on SPAs and menus/listboxes close between calls; GSC specifics: scrape `tr`/`td` (the a11y `role="table"` is not in the light DOM, `browser_text`/innerText misses shadow-DOM content), set rows-per-page to 500 via the listbox, paginate with the `Next page` button clicked through `run_action`, set the report in the URL (`num_of_days`/`breakdown`), and save scrapes as CSV in the repo export convention. Error-scenario rows added for each observed failure mode.
- `real-browser-control` 1.3.0: after a Vibe run that burned ~85 calls — `browser_run_action` is now the first tool listed and the default for JS-heavy apps; new workflow step 8 ("budget": change tool after the same call fails twice; paging loops go inside one `execute`); "Exports first" now says the export was **not** seen to work through the extension (no file landed), caps it at one attempt and falls back to scraping; guardrail pointing at the Claude-in-Chrome tools when available. 1.1.0–1.3.0 are all unreleased, so they ship together.
- `real-browser-control` 1.4.0: findings from a verification run (8 browser calls vs ~85 before) and a read of the extension source. `browser_evaluate` is not broken — it wraps input as a function body, so write `return <expr>` (upstream [#91](https://github.com/ofershap/real-browser-mcp/issues/91)). A download clicked from `browser_run_action` is blocked because `Runtime.evaluate` has no `userGesture` (upstream [#92](https://github.com/ofershap/real-browser-mcp/issues/92)); the export flow now opens the menu then clicks the item with `browser_click_text` (untested). Skip pagination when all rows fit the 500-row page. New error rows: cold-start `not connected` (retry once after ~5 s), client approval prompt on signed-in sites, `run_typescript` zero-delay `setTimeout`.

### Fixed

- `html-to-block-theme` 1.11.1: the skill contradicted itself in places that affect builds.
  - The Mode A/B table had the mobile-navigation row pasted into its "Read" row, so Mode B's required reading was no longer in the Mode B column. The row is back in the reference table.
  - No reference recommends `core/html` in patterns, parts or templates any more; since WordPress 7.1 it loses its content in the editor (#153). The page-builder tables keep it for post content only, and icons go in as image files. The checklist check now covers both modes and `templates/`.
  - The theme no longer adds a skip link. Core prints one for every block template with a `<main>`, so the old advice gave pages two, and its `parts/header.html` example used PHP, which does not run there. The rule is now one `<main>` per template. Checked against WordPress 7.2 core.
  - The Interactivity API example in `modern-blocks.md` puts directives on core blocks with a `render_block` filter instead of in the pattern markup, and no longer uses a ternary as a directive value.
  - Sentinel runs once per batch of edits everywhere, matching the fork guide (#133).
  - References to commands and scripts that were never imported (`/wp-debug`, `/wp-migrate`, `/wp-plugin-theme`, three `scripts/*.mjs`) are gone.
  - `html-page-review/parity.mjs` is now a named step before the first sentinel run.

## [1.28.0] - 2026-12-12

### Changed

- `html-page-review` 1.8.2: `parity.mjs` also compares heading font weight and line height. A theme build of a mockup had card headings at weight 600 and 22px line height against 700 and 30px in the mockup, which size-only comparison missed.
- `html-page-review` 1.8.1: the probe no longer reports `text-overlap` for the content of a closed `<details>` (a mockup FAQ gave 10 false findings); the description now mentions the prototype-vs-live parity check so the skill triggers for it; the parity section says the probe cannot read a live page and how to find block-theme section wrappers. Found when the skill was run on the developer-hire page after the parity check had been done with an ad-hoc script instead.
- `html-page-review` 1.8.0: new `parity.mjs` runs `measure.mjs` on a prototype and its live build at the same widths and prints the differences: horizontal scroll, heading count, text and font size, and box size for selector pairs given with `--pair`. It automates the parity check the skill already described by hand; found while comparing a Nynaeve offer page to its mockup (a clipped heading, wrong band icons, a table that broke words on phones).
- `wp-update-round` 1.3.1: the fast path no longer covers WordPress core updates (`roots/wordpress` / `wp core update`) at any bump size — a core release changes rendering for every page and is routinely security-relevant, so a core round always takes the local before/after layout check (steps 3 and 5; the production DB sync may be skipped only when local is current) plus the step-9 production compare. Fast-path rounds that do qualify now also end with a production-vs-local `update-compare` after deploy: `curl -sI` 200 proves the site is up, not that its layout survived. Lesson from a same-day WordPress 7.2 round on two Bedrock sites: the round was verified with status checks only, and nothing caught a visual regression if one had happened.

- `linkedin-comment-queue` 1.2.0: Vibe can extract profile slugs and post permalinks after all — `browser_run_action` runs a JavaScript action object in the page context via CDP and returns its result directly, so the 1.1.0 fire-only-evaluate fallback is now the second fallback (kept for pages whose exposed links decode older than the target post). The timestamp-vs-post-age check stays mandatory. Also adds the English-market search lesson: English owner-voice phrases ("my online shop") return vendor noise globally, so UK-style targets need People search with a location facet (`geoUrn`) plus owner-title keywords, followed by a platform check of each shop site.
- `linkedin-comment-queue` 1.1.0: new "Finding posts and post links (real browser, both runtimes)" section. Search and read-as-text works in Claude Code and Vibe; post-permalink extraction differs — Claude Code's `browser_evaluate` returns values (extract `/feed/update/` links from the author's activity page, matched by decoded timestamp), while in Vibe evaluate is fire-only and clicks time out, so the skill falls back to the author's activity URL plus the post's first line and age. Adds the owner-voice search lesson (owner phrases find owners; platform keywords return developer pitches) and a lane check with a platform probe.
- `docs/editing-after-launch.md`: Claude Desktop is now tested end to end. It connects through `mcp-remote` with an application-password header (example `claude_desktop_config.json` added), discovers the abilities through the adapter's three default tools and created a draft page with `waygate/create-page` on a live subsite. Mistral and ChatGPT desktop apps stay marked untested.

## [1.27.1] - 2026-12-06

### Changed

- `docs/editing-after-launch.md`: post text edits now go through Waygate 1.6.0's `waygate/update-post-text`. The Agent Post Text plugin is archived (its last release, 0.2.0, points to Waygate), so its row and the "three plugins" count are gone.

## [1.27.0] - 2026-12-06

### Changed

- `demo-project-setup` 1.10.1: new `base_theme` value `winespring-mode-b`, proposed when the brief is an online shop. `forking-a-starter-theme.md` gains an "Aviendha or Winespring" table and notes that the fork procedure applies to both. The `wp-frontend-builder` profile (Vibe, subagent copy and generated Claude Code agent) names Winespring for WooCommerce shops. `docs/start-a-site.md` lists the new value.
- New `docs/editing-after-launch.md`: which tool edits what once a site is live (Waygate for pages and patterns, Aludra for sections, Agent Post Text for posts, WooCommerce abilities for products, wp-ops for the operator, the block editor otherwise), how Claude Code, Vibe and desktop chat apps connect through the MCP Adapter, and the safety defaults. Linked from `README.md`.
- `html-to-block-theme` 1.11.0, `demo-project-setup` 1.10.0: Mode B builds now pick Aludra blocks from Aludra's generated block catalog (`~/code/aludra/docs/catalog.md`, Aludra 2.45+), with the listings as a fallback, and copy markup from `patterns-dev/` as well as `patterns/`. The dev folder has examples for the blocks and style variations no shipped pattern showed, including the light styles of the dark-by-default blocks.
- A full-bleed photo hero is now `aludra/hero-photo` instead of `core/cover` listed as a gap. That was the bakery demo's one unfilled section.
- Inline SVG drawings go in `aludra/svg` with a theme `file`, never in `core/html`. Since WordPress 7.1 a Custom HTML block in a pattern loses its content in the editor; in the boekhandel demo all ten of them failed sentinel and the art moved behind a shortcode. `composing-with-aludra.md` explains the block and why `file` beats pasted markup (WordPress strips HTML from block attributes for users without `unfiltered_html`). The conversion map no longer suggests `core/html` for inline SVG. The Mode B checklist checks for leftover `wp:html` blocks, and the PROMPTS.md template says so in stage 4.

## [1.26.2] - 2026-12-03

### Changed

- Tagline: "Steer your AI agent from HTML design to a reviewed WordPress block theme" with a keyword subline (Claude Code, Mistral Vibe, block themes) in `README.md`, `plugin.json` and the marketplace manifest. A SERP check showed that searches for "windfinder" are owned by the windfinder.com weather service, so the line has to carry the context the name cannot. `README.md` gains an "About the name" note on the Wheel of Time Windfinders. The GitHub repo description uses the same wording.

## [1.26.1] - 2026-12-03

### Changed

- `docs/start-a-site.md`: step 2 now offers two starter prompts: Option A, a short prompt that names the type of site, folder, environment and base theme and tells the agent to invent and state the rest (the `demo-project-setup` step 1 "minimal questions" mode), and Option B, the full brief template.
- `README.md`: Quick start now comes straight after the short "why" bullets, so the first copy-pasteable command is near the top; the demo GIF follows Quick start and the "From design to live site" table moves below it. The Claude Code block gains `claude --agent windfinder:wp-frontend-builder`, matching `docs/start-a-site.md`, and "Start a new site" points at the `--agent` commands instead of repeating them.

## [1.26.0] - 2026-12-03

### Added

- `html-page-review` 1.7.0: a "Real-browser reviews" note — when the page under review needs a logged-in session (wp-admin views, a staging site behind SSO), load `real-browser-control` and run the same measure/screenshot steps through the user's real Chrome, with a one-line pointer to the extension install steps in `real-browser-control` instead of duplicating them (#129). The Inputs section now also documents the parity form: the same page as a `file://` prototype and as a live theme URL, measured at the same widths and diffed box by box (#131).
- `html-to-block-theme` 1.9.0: `references/forking-a-starter-theme.md` step 5 gains a "batch fixes between runs" rule — collect all findings (sentinel, PHPCS, `html-page-review` notes, code review) first, fix them in one pass, then run one background sentinel over `patterns/ parts/`; never start a second run before the first has been read in full, and fix every failure of a run before re-running. Sentinel now runs after every batch of pattern edits, not every single edit (#133).
- `html-to-block-theme` 1.10.0: new `references/block-serialization-gotchas.md` — wrong form, right form and sentinel symptom for the markup the browser sentinel rejects on forks: deprecated `fontSize` attribute, `clamp()` spacing written with spaces in block comments, `aria-label` on `core/group`, navigation blocks without an explicit label, `sed` vs `var:preset|…`. Linked from the SKILL.md reference table, `forking-a-starter-theme.md` step 5 and `elayne-pattern-generator` pass 3. Core claims verified against Gutenberg (#43004 style-engine `clamp()`, #75192 `ariaLabel` wrapper serialization); fork-observed entries are labelled as such (#137).
- `docs/install.md`: two new sections — "Stalls, timeouts and retries" (reading `~/.vibe/logs/vibe.log` for `Retrying model completion`, `StreamStalledError`, 5xx retries and `ClassifierTimeout`, and the `api_timeout` trade-off: 720 s costs 12 minutes per stall, 120–180 s costs 2–3) and "Tool hygiene" (edit tool instead of `sed` for values with `|`/quotes/`$`, long values via files, copy process IDs from tool output, check signatures before the first call) (#134, #135).
- `vibe-project-prep` 1.1.0: documents reading the stall/timeout log (`api_timeout`, `StreamStalledError`, 5xx backoffs, `ClassifierTimeout`) and the demo-flow allowlist — the commands a `demo-project-setup` project repeats every run (sentinel in the theme folder, `wp rewrite flush`, `wp plugin install/activate`, the seed script, read-only `wp` calls) as plain single commands, with destructive commands kept out and the rule that a project allowlist replaces the user one so it must restate the baseline (#134, #136).

### Changed

- `demo-project-setup` 1.9.0: the `PROMPTS.template.md` header states the rule that a completed stage updates its Outcome/Commit row and `Result:` line in the same session, and the skill's rules say the same (#139). The Mode B stage 4 prompt gains a parity gate before the first sentinel run — measure `index.html` and the live site with `measure.mjs` at 1440 and 390, diff the numbers as numbered notes, fix all of them in one pass, then start the sentinel — and runs sentinel once per batch of changes instead of after every pattern change (#131, #133). Stage 2 points at `real-browser-control` for pages that need a login (#129).
- `wp-reviewer`: fork and conversion reviews now diff against the source design (`index.html` prototype or `DESIGN.md`), not only the upstream starter, and explicitly check that form controls (inputs, selects, textareas, buttons, labels, focus rings) are styled and match the source rather than browser defaults; `html-to-block-theme`'s `references/validation-checklist.md` Mode B section carries the same checklist item. Subagent copy and Claude Code agent regenerated (#132).
- `demo-project-setup` 1.9.1 and `html-to-block-theme`'s fork reference link the tool-hygiene note in `docs/install.md`; `elayne-pattern-generator` 1.2.1 points pass 3 at `references/block-serialization-gotchas.md` (#135, #137).
- `docs/start-a-site.md`: the starter prompt is marked as a template — the gardening shop is an illustration, the site type steers the design direction and is the first field to fill in, and the project folder is a placeholder (`~/code/<project-name>`). The Mistral Vibe and Claude Code commands are shown side by side in a table, with one shared explanation that the agent profile carries the skill-loading instructions and that only Claude Code adds the `windfinder:` prefix (#146).

## [1.25.0] - 2026-12-03

### Added

- `docs/start-a-site.md`: the single entry point for a new demo or client theme, with a starter prompt, the choices to state, what `demo-project-setup` produces and the stage table that links to each skill. Linked from the README quick start and `docs/workflow.md`. Stage rules stay in the skills, and each project's `PROMPTS.md` is its playbook (#138).
- `demo-project-setup` 1.7.0: a project-root `setup.yml` records `environment` (`valet`, `ddev`, `trellis`, `existing`) and `base_theme` (`aviendha-mode-b`, `core-blocks-mode-a`, `elayne-child`). Step 1 detects Valet and DDEV and proposes values for the user to confirm; step 3 follows only the chosen environment's branch; the project `README.md`, `AGENTS.md` and `PROMPTS.md` templates take the environment label, site URL and note from `{{ENV_LABEL}}`, `{{SITE_URL}}` and `{{ENV_NOTE}}` instead of assuming Valet. Allowed values are listed once, in the skill. Deploy target and site type are left out until a skill reads them (#128, #138).
- `html-to-block-theme` `references/local-environment.md`: Option C, DDEV (Docker) as the local environment for Windows, Linux and machines without Valet: new and existing sites, importing a dump and uploads, pinning PHP and DB to the host, WP-CLI as `ddev wp`, and gotchas (router ports when Valet holds 80/443, Playwright outside the docroot). `wp-update-round`, `html-to-block-theme` and `demo-project-setup` point at it where they assumed Valet. Tested end to end on DDEV 1.25.6: dump import, plugin update, before/after screenshots with `wp-ops` (4 of 4 shots at 0.000%) (#109).
- `demo-project-setup`: `scripts/fetch-unsplash.mjs` searches Unsplash for the photos a project needs and downloads them under Unsplash's own names (`<photographer>-<id>-unsplash.jpg`), calling the `download_location` endpoint the API terms ask for. The key is read from the project's gitignored `.env` at runtime, never from a command line, and the script refuses to run when `.env` is not in `.gitignore`. Step 7 now offers to fetch the photos when a key exists, instead of stalling on manual downloads; fetched photos still go through the by-eye check. `.env` added to the project `.gitignore` template (#117).
- `html-page-review` probe: new `form-label-misaligned` finding. For each text field with a label it checks that the label sits above the field, shares its left edge, and that the field fills at least 95% of its container, so inline labels that only show at desktop width are caught (#118). Checkbox, radio and button fields are skipped.
- `vibe-project-prep` skill: branch prep (clean tree, fast-forward `main`, new branch, repo commit and changelog rules) followed by an audit of `~/.vibe/config.toml` and a project `.vibe/config.toml` — over-broad allowlist entries, denylist gaps, stale `skill_paths`, ignored keys, and a project allowlist that replaces the user one — with a baseline by project type (theme, plugin, Trellis, shared host, docs).

### Changed

- `docs/start-a-site.md`: the stage table now matches the stages and numbering in each project's `PROMPTS.md` (0 setup and photos to 5 design pass, with the agent per stage) instead of a separate list. Claude Code starts the builder with `claude --agent windfinder:wp-frontend-builder`, since a subagent cannot ask you to confirm the setup choices, and the page names the `windfinder:demo-project-setup` skill. New "Fewer approval prompts" note for both tools.
- `demo-project-setup` 1.8.0: the generated `PROMPTS.md` gives every stage command for Mistral Vibe and Claude Code (`vibe --agent <agent>`, with `claude --agent windfinder:<agent>` as a commented line to run instead), and its notes no longer assume Vibe (the `measure.mjs` path, the permission prompt for the toolbox files). The setup report names the next command for the tool the run is in.
- `docs/start-a-site.md`: step 1 no longer tells people to create and enter the project folder before opening the agent. `demo-project-setup` creates the folder from the path in the prompt, so the agent can be opened anywhere; the prompt gains a `Project folder:` line, and `vibe` and `claude` are shown as alternatives.
- README: a "Set up" row in the design-to-live-site table and "Start a site" in the top nav and the documentation list, all linking `docs/start-a-site.md`; the table row names the Valet, DDEV or Trellis choice and `setup.yml`.
- `html-to-block-theme` fork reference (step 2): the rename is now an ordered procedure: one grep for the affected code files, most-specific-first exact-string renames (`Aviendha\`, `aviendha_`, `aviendha-`, bare `aviendha`), logo `mv`, a hand-written `style.css` header, and a final grep that must come back empty (#119).
- `html-to-block-theme` fork reference (step 5): documents the Valet `admin`/`admin` login and the gitignored `.env` alternative (#120), one background sentinel run over `patterns/ parts/` with `--concurrency` and `--cache` plus the `fontSize` and empty-navigation failures seen on forks (#121), and the rule to run checks over ~30 s in the background, reviews as parallel subagents, and never write or commit in parallel (#122).
- `wp-frontend-builder` instructions: HPOS compatibility is declared by plugins, not themes. The shop guidance now says `FeaturesUtil::declare_compatibility` goes in the main file of any custom plugin the build adds, and that third-party add-ons are vetted with `wordpress-plugin-audit`. Subagent copy and Claude Code agent regenerated.
- `wp-frontend-builder` may also load `performance-optimization` (LCP image sizing, font loading, lazy images on photo-heavy pages), with loading guidance in the instructions. Subagent copy and Claude Code agent regenerated.
- `wp-frontend-builder` may now load the WordPress development skills: `wordpress-block-layout`, `wordpress-coding-standards`, `wordpress-database`, `wordpress-i18n-workflow` and `wordpress-woocommerce` were added to `enabled_skills`, with loading guidance in the instructions (width rules on conversions, PHPCS ruleset, shop templates/variations/HPOS, theme text domains, custom tables). Subagent copy and Claude Code agent regenerated.
- `ai-seo`, `cold-email`, `competitors`, `copywriting` and `cro` now ship the full upstream skill at the pinned marketingskills commit (`88c79f6`) instead of the condensed 60–70 line versions: complete SKILL.md plus `references/` and `evals/` (`ai-seo` 2.12.0 with 14 reference files, `cold-email` 2.2.1 with deliverability, reply handling and multichannel cadence, `competitors` 2.3.0, `copywriting` 2.3.2, `cro` 2.0.3). Only the frontmatter is adapted (short `description`, `user-invocable`, `license`, `source`). References load on demand, so a session pays for them only when a question needs one. Projects that kept their own copies of these skills can drop them.

### Fixed

- `theme-rules` on a child theme: loads the parent's `theme.json` (`Template:` in `style.css`, sibling folder or `--parent DIR`), merges it like WordPress (child palette replaces the parent's whole), scans CSS in both folders, warns when the child palette lacks parent slugs, and refuses `--write`/`--check` when the parent is missing instead of writing a partial block (#111).
- `upwork-proposal` 1.0.1: used Upwork MCP actions that do not exist. Connects now come from `get_freelancer_dashboard` (`get_profile` has only `get`), and `list_highlights` is called on `list_freelancer_proposals`. Tool-use wording names both the Vibe and Claude Code tools (file reading, MCP prefix). Setup section rewritten: it now covers the plugin and Vibe installs, points the rules file at the bidding project's `.agents/upwork-proposal.md`, and no longer claims the skill lives in a `.agents/skills/` folder or that the server is unconnected in Vibe.

## [1.24.0] - 2026-11-30

### Added

- `theme-rules` skill (prototype): `scripts/theme_rules.py` generates agent house rules from a block theme's `theme.json` and CSS, writes them into `AGENTS.md` between markers (hand-written overrides untouched), flags a stale block with `--check`, and lints with `--lint` for hex codes that are presets, `!important` and unknown color slugs. Run on Nynaeve and Elayne. `--lint --changed [BASE]` checks only lines added since `BASE` (default `HEAD`) plus untracked files, so `--strict` works as a gate on themes with existing debt.

### Changed

- `wp-frontend-builder` and `wp-maintainer` load `theme-rules`: the builder checks or regenerates the theme's rules block before editing an existing theme and runs `--lint --changed --strict` before reporting done; the maintainer reports a stale block and puts the changed-line lint in the update round's approval summary. Subagent copies and Claude Code agents regenerated.
- `theme-rules` 0.2.1 after a live `wp-frontend-builder` run on Elayne (loaded the skill unprompted, 0 findings on its change): the skill names both script paths (`skills/` and the plugin's `claude-code/skills/`) for allowlists, since the run's `--check` was denied on the plugin path; the generated rules allow an existing theme custom property that wraps a preset (Elayne's `--elayne-accent`).

### Fixed

- `wp-maintainer`: the Composer-name wording added in 1.23.0 named only the `wpackagist-plugin/` prefix; it now says the prefix depends on the repository (`wp-plugin/` for wp-packages.org) and to copy names from `composer.json` or `composer outdated`.

### Documentation

- `docs/agents.md`: new "Live-tested in Claude Code" table (all nine agents run on a real task, what each found); README links to it.

## [1.23.0] - 2026-11-30

### Added

- **Claude Code plugin.** `/plugin install windfinder --marketplace imagewize/windfinder` installs all 67 skills (as `windfinder:<name>`) and the nine agents as Claude Code subagents. Plugin root `claude-code/` (manifest, generated `agents/*.md`, `skills` symlink to `../skills`), marketplace manifest in `.claude-plugin/`. Tested by installing from GitHub into a clean config: 67 skills, 9 agents, ~6.1k tokens always-on.
- `scripts/build-claude-agents.py`: generates `claude-code/agents/*.md` from the base TOML profiles (Vibe-only wording swapped, short preamble for the rest); `--check` fails on stale files.
- `scripts/claude-overrides/<name>.toml`: per-agent Claude Code fixes (whole-paragraph replacements and exact swaps; any that stop matching fail the build). `wp-frontend-builder` has the first: its Vibe allowlist paragraph is rewritten for Claude Code (toolbox path from the skill's base directory, task list, `/add-dir` permissions) and screenshots are opened with the Read tool instead of the Vibe image-model check. Live-tested headless: the agent resolved `<toolbox>`, took a 390px `measure.mjs` screenshot, opened it and reported the section gap against the 64px budget. The generic Vibe preamble is now added only when Vibe wording is left; no generated agent needs it.

### Fixed

- Live-tested three agents in Claude Code (read-only runs on a real task each) and fixed what they got wrong. `wp-maintainer` guessed Composer vendor prefixes: it now reads `site/composer.json` for package names (WordPress.org plugins sit under `wpackagist-plugin/`) and checks the project's status notes for a pending core release before planning a round. `seo-content-writer` skipped `serp-check` and called its angle sound: it now runs the check with a search tool, or says the angle is untested. `seo-publish-reviewer` repeated "could not run" on every item: it now lists the checks it could not run once, in a closing line. `-subagent.toml` copies and `claude-code/agents/*.md` regenerated.

### Changed

- `html-page-review` (1.6.1), `architectural-drawing` (1.4.1): `/ABS/SKILL/DIR` is explained for both tools (Claude Code's skill base directory, Vibe's `skill_paths` entry).
- `elayne-pattern-generator` (1.2.0): a **section rhythm budget** — sections pad top/bottom with `large` (48px at 1440, 32px at 390), hero and banner bands at most `x-large` (80px at 1440), the two paddings meeting at a boundary stay within 112px at 1440 and 64px at 390, one padding layer per section, verified by measurement — because an Elayne child-theme demo shipped `xxx-large` (144px) section padding everywhere and needed three review rounds to shrink each section one step at a time. Prototyping now expects section paddings to drop one to two steps like font sizes already did, and the report includes the paddings used with boundaries over budget flagged. The "new vertical → child theme" path now also writes the child's `AGENTS.md`, `README.md` and `CHANGELOG.md` before the first pattern (new `references/child-theme-docs.md`) — the same trio applies to a standalone theme such as an Aviendha fork, not only to Elayne children. The theme repo's own `AGENTS.md` contract wins over the skill's numbers.
- `demo-project-setup` (1.6.0): every new project gets an **`AGENTS.md` on day one** — written in step 2 from the new `assets/AGENTS.template.md` (exact paths, the section rhythm budget, tooling guardrails, review and commit rules) instead of being reconstructed by trial and error after the first failed runs, as happened in a demo whose `AGENTS.md` was hand-written only as a post-mortem. The placeholder table gains `{{THEME_MODE}}` (Elayne child theme, Aviendha fork or standalone block theme). `assets/PROMPTS.template.md`: stage 1 reads `AGENTS.md` first and verifies section boundaries with `measure.mjs` against the budget before reporting done; both stage 4 variants write the theme's `AGENTS.md` and `CHANGELOG.md` at creation and keep the budget in patterns.
- `html-page-review` (1.6.0): a measured **section rhythm check** on every review — the computed top/bottom padding of the section wrappers is read with `measure.mjs --all --props padding`, adjoining pairs are summed and compared with the project's `AGENTS.md` budget (default 112px together at 1440, 64px at 390), and over-budget boundaries become one note per page with the measured numbers, the file the padding comes from and the preset slug to drop a step. Padding at the top of the spacing scale is the most expensive class of design fix: it survives every validator and needs one shrink round per step when only judged by eye.
- `wp-frontend-builder` (and its generated `-subagent` copy): first action in any repository is to read its `AGENTS.md` — a project without one does not get built, the agent creates it first from the `demo-project-setup` template; any theme the build creates (Elayne child, fork or standalone) gets the docs trio at creation. Section spacing is budgeted and measured before reporting a build done, never eyeballed.

## [1.22.0] - 2026-11-16

The repository is now `windfinder`, renamed from `wp-vibe-toolbox` (which was renamed from `mistral-toolbox` in 1.14.0).

### Renamed

- Repository renamed from `wp-vibe-toolbox` to `windfinder` (GitHub: `imagewize/windfinder`; local clone: `~/code/windfinder`). The old `wp-vibe-toolbox` and `mistral-toolbox` URLs redirect automatically on GitHub. Updated README, AGENTS.md, docs, agent profiles, skill `metadata.source` references, and logo filenames to match. After the directory is renamed, update `~/.vibe/config.toml` so `skill_paths` points to `~/code/windfinder/skills` and re-sync agents from `~/code/windfinder/agents`.

### Changed

- `elayne-pattern-generator` (1.1.0), section 3: four more porting rules and a compare step, from the home-bold port. Port every section the prototype restyles; do not reuse a sibling pattern. Each child of the constrained group needs its own `align:wide` (the first port put it on the constrained group, so everything stayed 740px wide). Layouts the block grid cannot express go in a block-style CSS file with modifier classes. HTML stand-ins for screenshots are rendered from the prototype and shipped as `wp:image`, not replaced by photos. The new compare step uses a test page whose content is only the `wp:pattern` reference, which renders from the theme files on every request, so a sync is enough and nothing has to be deleted or re-inserted; the agent in that session re-measured a page that still held an inserted copy of the old markup and got stuck.

### Added

- `linkedin-content-planner` (1.0.0) and `linkedin-post-writer` (1.0.0): ported and condensed from `github.com/sergebulaev/linkedin-skills` @ `8f8bc4b40a2d5419b2dcf898772b85712cfbdf41` (MIT — upstream `LICENSE` copied into each skill dir, register/import-log rows in `docs/sources.md`, `NOTICE.md` and `docs/credits.md` updated). The planner produces a 2-5 posts/week calendar (pillar mix, hook formula, posting window, recycling slot for proven posts, daily comment targets); the writer drafts new posts or repurposes existing content with the 20 hook formulas, 2026 feed heuristics and an AI-tell scrub, ending in an approval card. The upstream Publora/Apify publishing and scraping backends are dropped — both skills are manual-only like `linkedin-comment-queue`, and both defer to project conventions (AGENTS.md) where they exist. `outreach-marketer` (+ its generated `-subagent` copy) now enables both skills. References: `skills/linkedin-content-planner/references/` (pillars, cadence-and-recycling), `skills/linkedin-post-writer/references/` (hook-formulas, algorithm-heuristics, ai-tell-scrub, repurposing).
- `elayne-pattern-generator` (1.0.0): thin Elayne skill ported from the Claude-side skill. It reads the theme repo before writing, scaffolds with pt-cli, applies the colour contract, lists the validation passes and covers page composites and child-theme verticals. `references/` holds the block JSON rules and the pattern spec format. `scripts/screenshot.sh` renders a pattern (default `elayne/page-homepage`) on a throwaway demo page with the cookie banner hidden, fails on promo text or a block error, takes the PNG with `html-page-review/measure.mjs`, checks it is exactly 1200x900 and deletes the page. Replaces the improvised screenshot steps that cost many commands and left a temp page behind.

## [1.21.0] - 2026-11-13

### Added

- `html-page-review` (1.5.0): `measure.mjs --screenshot FILE.png [--full]` saves a PNG at exactly `--width`, optionally after `--click`/`--hover`, for `file://` and `https://` alike. Before measuring or capturing, the script now scrolls through the page in viewport steps so lazy images load, decodes them, and waits for web fonts. Step 2 makes it the preferred way to take screenshots; `frame.html` becomes the fallback for machines without Node 22. `html-to-block-theme` (1.8.2) and `wp-frontend-builder` (and its generated `-subagent` copy) take their screenshots this way. From the bakery demo: `frame.html` screenshots of the live site came out without any text (fonts missed the virtual-time budget), and the prototype's lazy photos below the fold stayed blank, while one jump to the bottom of the page still skipped the middle ones. Tested at 390 and 1440 on the bakery site and prototype: full height (6918, 9076, 8818px), fonts rendered, all four cake photos present, the open mobile menu captured after `--click`. About 3.7s per run.
- `demo-project-setup` (1.5.0), step 3: preview the prototype over HTTP with `python3 -m http.server 8765 --bind 127.0.0.1 --directory <project-dir>`, allowlisted as that exact command (`docs/install.md`), because Playwright's browser tools refuse `file://`.

### Fixed

- `demo-project-setup` (1.5.1), `assets/PROMPTS.template.md` stage 5: the design pass is now a compare round (report only, with `measure.mjs`, full-page screenshots and a served-token check) and apply rounds (the user's numbers, edits first, measured before and after), each on its own branch in a fresh session. The apply prompt carries "after each point, mark its todo done" itself, because in the bakery demo the same rule in the agent profile was skipped in two rounds out of three. It also no longer screenshots through `frame.html`. `wp-frontend-builder` (and its generated `-subagent` copy): `cd /abs/path && git …`, never `git -C`, which does not match the allowlisted `git status` (round 6d asked for approval on `git -C … status --short`).
- `wp-frontend-builder` (and its generated `-subagent` copy) and `html-page-review` (1.5.1): `<toolbox>` and `/ABS/SKILL/DIR` are read from `skill_paths` in `~/.vibe/config.toml`, never found by searching the home folder. `docs/install.md` adds a `vibe-path:exact:` grant for that one file to the shell and `read_file` allowlists. From the bakery demo round 6d, where the agent ran `find /Users/<you>/code /Users/<you> -maxdepth 4 -name measure.mjs`, which was slow and asked for approval outside the granted folders.
- `wp-frontend-builder` (and its generated `-subagent` copy): two rules at the top of its shell instructions. Todo list: one todo per point at the start, each marked done as soon as that point is finished and measured. Bakery round 6c left the list at its first item until the user asked twice, while it completed eight points. JSON: read, pretty-print and validate it with the allowlisted `jq` (`jq . file`, `jq '.settings.typography' theme.json`, `jq empty theme.json`), never `php -r` with `json_decode`, `python3 -c` or `node -e`. Rounds 6b and 6c used `php -r` to check `theme.json` and to read a sentinel log, and each asked for approval (`php *`). `docs/install.md` adds `jq` to the example allowlist.

## [1.20.0] - 2026-11-13

### Added

- `html-page-review` (1.4.0): `measure.mjs`, a script that measures a live site (`https://` or `file://`) at an exact viewport width in its own headless Chrome. It can click or hover first (an open mobile menu, a hover colour) and prints JSON per selector: box, visibility, hover state, classes and computed styles, plus `scrollWidth`. Node 22+ (built-in `fetch` and `WebSocket`), no npm packages, a throwaway Chrome profile deleted on exit, and it only reads the page. `probe.html` cannot do this for a live site: an `https://` page in its `file://` iframe is cross-origin. `html-to-block-theme` (1.7.1), `references/mobile-navigation.md` and `wp-frontend-builder` (and its generated `-subagent` copy) use it to measure the source and the site before and after an edit and to confirm hovers. `docs/install.md` allowlists the script by its full path, not `node`. Tested on the bakery demo against browser measurements: open-menu panel `rgb(245, 235, 217)`, links at x = 20, CTA x 20–360.3 and 62px tall, `border-box`, no horizontal scroll; the header button hovered `rgb(227, 210, 172)` with a 0.15s transition. On the prototype it found three differences no one had caught by eye: menu links 48px tall (theme 64px), rows 56px apart (theme about 88px), and a 48px CTA reaching x = 370 (theme 62px, to 360). Before this, the agent in that run wrote its own DevTools script (approval for `node *`) and reported layout values it had not measured, and the user measured every fix by hand.

### Changed

- `html-to-block-theme` (1.8.0): "port by value, never by name" now covers every `--wp--preset--*` token, not only colours (`SKILL.md`, `references/composing-with-aludra.md` steps 3 and 5). Two traps are added. A numbered spacing slug the source uses (`spacing--20` to `--80`) that the theme does not define gets WordPress's default scale value, so define the source's slugs in `spacingSizes` with its values (optionally `"spacingScale": { "steps": 0 }`). Fluid type (`typography.fluid: true`) outputs a fixed `fontSizes` value as a `clamp()`, so turn it off for fixed sizes. Check 6 is now "tokens by value": list the tokens the design layer uses, the definitions WordPress serves (`curl … | grep -o -e "--wp--preset--spacing--[a-z0-9-]*: [^;]*" …`, where the `: ` skips the `var()` fallbacks in block CSS), and compare with the source's `:root`. It also validates `theme.json` with the allowlisted `jq empty` instead of `php -r`. From the bakery demo stage 6 comparison: the design layer used `spacing--20`…`--80` 38 times while the theme had only the starter's named sizes, so WordPress served 0.44–5.06rem instead of 0.5–6rem, and every padding and gap was 25–33% tighter. Fluid type served `medium` (17px in the source) as `clamp(14px, …, 20px)`.
- `html-to-block-theme` (1.7.0), Mode B conversion, from the bakery demo design pass, where five rounds went into things the conversion had baked in:
  - Colours port by value, never by name (`SKILL.md`, `references/composing-with-aludra.md` step 3): a source that already uses `--wp--preset--color--*` names can mean another colour by the same slug. The mapping goes at the top of the design layer, with every name that differs marked. A design-layer rule copied as `var(--wp--preset--color--secondary)` painted the mobile menu brown instead of cream (menu text 2.35:1).
  - Two new checks in step 5: every colour variable in the design layer resolves to the source value, and every source `:hover`/`:focus` rule has a counterpart in the generated CSS or the design layer.
  - The report also goes to `conversion-report.md` in the project root, with the differing token names and the state check, so the design pass starts from it. The stage 4 report was lost with its session.
  - The design pass after the conversion runs in two kinds of rounds, never mixed: compare with a numbered list and no edits, then apply the numbers the user picks. A layout value not measured after the edit is reported as "expected".
  - `references/mobile-navigation.md`: a side gutter for the left-aligned overlay links, and a CTA in the panel needs `justify-content: flex-start` on the item, `flex: 1 1 auto` and centring on the link, and `box-sizing: border-box`. Core's link is `content-box`, so a full-width button grew from 340px to 396px wide and from 62px to 96px tall. Measure the open menu instead of estimating. The hard-reload note now points to versioning `style.css` by file time.
  - `references/forking-a-starter-theme.md`: version `style.css` with `filemtime( get_template_directory() … )` rather than the theme version, which never changes the URL while you work. Also: a fork in a subfolder of a project repository has workflows that GitHub does not run.

### Fixed

- `html-to-block-theme` (1.8.1), `references/composing-with-aludra.md` step 3: two more token traps, both found in the bakery demo round 6b. `fluid: false` alone still served `large: 36px` and `medium: 20px`, because core's default font sizes (`defaultFontSizes` is true by default) overrode the theme's sizes with the same slugs, so the fix is `"defaultFontSizes": false` as well. And `"blockGap": "0"` on the template's `main` group emitted `--wp--style--block-gap: 0`, but the core flow rule read the global preset, so each section kept a 32px top margin until the design layer set `margin-block-start: 0` on the group and its children. `SKILL.md` names both. 1.8.0 (#82) said `fluid: false` was enough.
- Shell variables and timeouts: `wp-frontend-builder` (and its generated `-subagent` copy) now opens its shell rules with "no shell variables, ever", with full-path examples, and runs one heavy command (Chrome screenshot, `magick` slice) per call. `html-page-review` (1.4.1, step 2) says one `magick` per call and paths in full. `docs/install.md` recommends `default_timeout = 120` in `[tools.bash]`. From the bakery demo comparison run (Mistral Large 4, Vibe 3.1.2): the third session in a row shortened paths to `C=/tmp/shots/compare`, `CHROME=…` and `SKILL=…`, so every command asked for approval although the rule to write paths in full was in the profile. The run also chained six `magick` slices of 9,000px screenshots in one call, which passed the default 30-second timeout and was killed.
- Hover and focus checks: `html-to-block-theme` (1.6.4) and `wp-frontend-builder` (and its generated `-subagent` copy) compare `:hover` and `:focus` rules from the CSS: the source's with `grep` on `index.html`, the theme's with `curl -s https://<site>/ | grep -o ':hover[^}]*}'` (inline styles generated from `theme.json`) and `grep` on `style.css`. They forbid a DevTools-protocol or websocket script, and `node` or `python3`, to hover in a browser. `references/composing-with-aludra.md` says that hover colours in `styles.elements` go under `color`: a `"background"` key directly under `:hover` is ignored. From the bakery demo, where primary buttons kept their colour on hover for that reason, and the stage 5 agent, unable to hover with the browser extension, probed `node` and Python websocket libraries for its own DevTools script (approval for `node *`).

- Screenshot slicing: `html-page-review` (1.3.2, step 2), `html-to-block-theme` (1.6.3) and `wp-frontend-builder` (and its generated `-subagent` copy) now name one `magick … -crop WxH +repage -quality 82 …-%02d.jpg` command that cuts a full-page screenshot into numbered JPG tiles (desktop tiles scaled with `-resize 1100x`, because a 1440px-wide image does not come through inline in Vibe), with a first `-crop 390x+0+0 +repage` to drop the white margin of a `frame.html` phone shot. They say to use `magick`, not `convert`, `python3`/PIL or a shell loop, which all prompt. From the bakery demo stage 5 run (Mistral Large 4, Vibe 3.1.2), where no skill named a crop command, so the agent probed `python3 -c "import PIL"` (approval for `python3 *`) and then converted the slices with a `for` loop and `convert` (approval for the loop and parameter expansion), then scaled them down with a second loop, although `magick` was on the allowlist.
- `theme-style-options` (1.0.2), `scripts/options.mjs fonts`: `--body NAME` without a weight loaded the 700 heading default, so body text in every card rendered bold (seen with `--body Poppins`, a static family). Body fonts now default to 400; `--body Name:weight` still picks another weight.

## [1.19.1] - 2026-11-12

### Fixed

- `docs/install.md`, "Paths outside the project": the example allowlist adds headless Chrome (`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new`, so Chrome with other options first still prompts) and read-only wp-cli calls (`wp option get`, `wp option list`, `wp post list`, `wp post get`, `wp plugin list`, `wp theme list`, `wp --info`; writes keep prompting). It also notes that Vibe prompts for `echo ===` but not for `echo ---`. `wp-frontend-builder` (and its generated `-subagent` copy) separates command output with `echo ---`. From the bakery demo stage 4 run, checked against Vibe 3.1.2: with the folder grants in place, the remaining prompts were about 20 Chrome screenshot calls, the wp-cli reads and `echo ===` separators.
- `docs/install.md`, "Paths outside the project": the example grants `/private/tmp` in the shell and `read_file` allowlists, because `wp-frontend-builder` and `html-page-review` write their screenshots to `/tmp` and read them back, so every visual check prompted. It explains why the grant names `/private/tmp` on macOS (`/tmp` is a link), that an older `/private/tmp/*` entry does not cover `cd /tmp`, and that allowing `magick` for screenshot crops lets it overwrite images in any granted folder. From the bakery demo, where image reads and a `cd /tmp && magick … -crop …` call prompted.

## [1.19.0] - 2026-11-12

### Fixed

- Approval prompts: `--smart-approve` does nothing next to `--agent wp-frontend-builder` (or any custom agent), because Vibe runs the classifier only while the active agent is `smart-approve` (checked with Vibe 3.1.2). `docs/install.md`, `docs/agents.md`, `agents/README.md` and `demo-project-setup` (1.4.2: `SKILL.md`, `assets/PROMPTS.template.md`) drop the flag from the start commands. `docs/install.md` corrects the chaining advice (Vibe checks each command in a `|`, `;` or `&&` chain against the allowlist; variables and redirects still prompt) and documents `vibe-path:directory_recursive:` grants for folders outside the project, such as other repositories, the local site's WordPress files and the Desktop, with `sed -n` instead of `sed`. From the bakery demo, where allowlisted `grep` and `sed -n` calls on the lindeboom-demo core CSS and a Desktop screenshot prompted every time.
- `wp-frontend-builder` (and its generated `-subagent` copy): the shell rule no longer forbids `|`, `;` and `&&` chains, which Vibe 3.1.2 checks command by command. It still forbids shell variables, `$(…)` and `>` redirects, which always prompt, and `sed -i` outside the project. When a path outside the project prompts, the agent names the folder so the user can grant it.
- Model advice: Mistral Large 4 with `supports_images = true` is now the recommended model for every stage, so one model builds, fixes and looks. `docs/install.md` shows the preset and how to check that images arrive, and says GLM 5.3 is text-only. `agents/README.md` ("Which model") and `demo-project-setup` (1.4.1) `assets/PROMPTS.template.md` drop the "GLM for code, `/model mistral-medium-3.5` for visual steps" split. `demo-project-setup`, `html-page-review` (1.3.1) and `wp-frontend-builder` name Large 4 or Medium 3.5 as examples of a model with image support, and the agent may not test image support by taking a screenshot. From the bakery demo, where a GLM 5.3 session reported a section-by-section visual match for a block theme whose hero text was unreadable.
- `html-to-block-theme` (1.6.2), `references/composing-with-aludra.md`: a Contact Form 7 shortcode in a `core/shortcode` block inside a pattern that a template includes by slug prints as raw text, because the template runs `do_shortcode()` before `do_blocks()` expands the pattern. The note gives the two fixes (shortcode block in the template, or a `render_block` filter for `core/shortcode`). From the bakery demo, where the agent blamed a WordPress 7.1 change.

### Changed

- `demo-project-setup` (1.4.0), `assets/PROMPTS.template.md`: every stage says which model to use. A fast coding model such as GLM builds and fixes; the review (stage 2) runs after `/model mistral-medium-3.5`, or another model with `supports_images = true`, with what a good run looks like and the permission prompt for the toolbox's `probe.html` and `frame.html`; stages 3–5 switch to that model in the same session for the screenshot comparison. The screenshot steps in prompts 4 and 5 (and the Mode A variant) take the 390px screenshot through `html-page-review/frame.html`, never `--window-size=390`. From the bakery demo, where the build ran on GLM without a visual check and the review needed Medium 3.5
- `agents/README.md`, Running the agents: a "Which model for which step" paragraph, and prompt template 1 takes its 390px screenshot through `frame.html`

## [1.18.0] - 2026-11-12

Visual checks got honest. The bakery demo's first runs showed two ways an agent can report confidently on images it never really saw: a model without image support in Vibe (GLM) "checked" 21 photos by eye and described most of them wrongly, and phone screenshots taken with `--window-size=390` were really 500px layouts with the right side cut off. The agents and skills now check image support before any visual step, take phone screenshots through an iframe at the exact width, and the photo follow-up of `demo-project-setup` builds a numbered contact sheet and picks the hero block to match the brief.

**Upgrading a local clone:** re-run the `agents/` sync (`rsync -a ~/code/wp-vibe-toolbox/agents/ ~/.vibe/agents/`) and `/reload`, so `wp-frontend-builder` picks up the visual-check rules.

### Changed

- `demo-project-setup` (1.2.0): the photo follow-up run looks at the photos. It builds a numbered contact sheet (4 columns, tile number and filename under each image, a number-to-filename list below), takes one headless Chrome screenshot of the whole sheet, describes each tile by number before looking up its filename, and checks every primary photo a second time before writing the credits; without a way to view images it writes "uses by orientation only, not checked by eye". The Use column holds the subject, one primary per section, the rest alternates, and off-brief photos are marked spare. On the bakery demo's first run the agent scrolled a sheet in four slices, said it had checked every photo, and described most of them wrongly, including the hero (a row of cupcakes recorded as "bread and butter on a work table"). The report now asks the user to open the primaries before stage 1
- `demo-project-setup` (1.2.0): the Mode B block map follows the layout the brief asks for, with a hero table: text beside a photo is `aludra/hero-split`, a full-bleed photo is `core/cover` (a gap) or the hero carousel (`aludra/carousel` + `aludra/slide` + `core/cover`), text only is `aludra/hero-banner`, which holds no image. The follow-up run checks prompt 4's hero block against the chosen hero photo

### Fixed

- Visual checks need a model that can see images. In Vibe, images reach the model only when its `[[models]]` entry has `supports_images = true`; GLM (`zai-glm-5-3`) and `mistral-large-4` presets have none. The bakery demo's photo follow-up ran on GLM, reported checking 21 photos by eye and described most of them wrongly, and a later GLM session said a screenshot "came through as a raw image payload (too large to process)". The likeliest cause of the wrong photo credits is that no image reached the model, not only the scrolled contact sheet that 1.2.0 blamed
  - `demo-project-setup` (1.3.0), step 7: checks the session model's `supports_images` before building the contact sheet; without it, assigns by orientation, writes "not checked by eye" and asks the user to rerun the step after `/model mistral-medium-3.5`. Prefers the headless Chrome screenshot over browser tools, whose screenshots reach the model the same way
  - `html-page-review` (1.2.0): the same check before the visual pass; without image support the pass is "not done" and the user is told to switch model
  - `wp-frontend-builder` (and its subagent copy): a "Screenshots and visual checks" rule. One headless Chrome command per width, no DevTools-protocol scripts and no dependence on the browser extension (it was disconnected, and cannot resize the window); measure what can be measured; never describe a screenshot or photo without image support, and ask the user to switch model for the visual part. The mobile check and the Mode B checks point to it
- `docs/install.md`: the GLM preset notes that GLM cannot look at images in Vibe and when to switch to `mistral-medium-3.5`
- Phone screenshots were taken at the wrong width. Headless Chrome on macOS will not make its window narrower than 500px, so `--window-size=390,…` laid the page out at 500px (`innerWidth` measured 500) and the screenshot cut off its right side: on the bakery demo the hamburger, the end of the headline and the second hero button seemed missing or overflowing, while at a real 390px the page was fine. New `html-page-review/frame.html` shows a page in an iframe at an exact width (`frame.html?target=…&w=390&h=…`), screenshotted with a wider window; works for `file://` pages and local `https://` sites
  - `html-page-review` (1.3.0), step 2: screenshots through `frame.html`. The probe already measured in an iframe, so its findings were right; only the screenshots were affected
  - `wp-frontend-builder` (and its subagent copy): the screenshot example uses `frame.html` and says never to set a phone width with `--window-size` alone
  - `html-to-block-theme` (1.6.1), `references/composing-with-aludra.md`: the 390px source and site screenshots use `frame.html`

## [1.17.0] - 2026-11-12

A new skill sets up a theme project or demo before the first build run: the brief, a `PROMPTS.md` with the prompt for every stage, a local Valet site with the plugins and a first commit. Its first real run (a bakery demo) changed the order: the agent now sets up first, the user adds the photos after, and a short follow-up run fills the image credits from Unsplash's filenames.

**Upgrading a local clone:** re-run the `agents/` sync (`rsync -a ~/code/wp-vibe-toolbox/agents/ ~/.vibe/agents/`) and `/reload`, so `wp-frontend-builder` can load `demo-project-setup`. The skill itself needs no step.

### Added

- `demo-project-setup` (1.0.0): sets up a theme project or demo before the first build run. It collects the brief (references with what to take from each, not only a URL), writes `README.md`, `images/CREDITS.md`, `.gitignore` and a `PROMPTS.md` from `assets/PROMPTS.template.md` with one ready-to-paste prompt per stage (prototype, `ux-designer` review, review notes, block-theme conversion in Mode A or Mode B with a section-to-Aludra-block map from the blocks that exist, design pass), each with its own `vibe --agent` command. Then a Valet site with `wp valet new --in` (HTTPS by default, so no `valet secure`), a link when the parent folder is not parked (otherwise Valet answers with its 404 page), Contact Form 7 and a symlinked Aludra working copy for Mode B, a 200 check, a first commit and, only when asked, a private GitHub repository. Never invents stock photo URLs: the user downloads the photos, the skill lists their sizes with `file` and flags missing orientations. Ships `scripts/resize-images.sh` (macOS `sips`, at most 1600px wide). Based on the setup of the model agency demo
- `wp-frontend-builder` (and its subagent copy) loads `demo-project-setup` for a new project, and ends that run with the stage 1 command and prompt instead of building
- `agents/README.md`: prompt template 0 for a new project; `docs/workflow.md`: a set-up step before design

### Changed

- `demo-project-setup` (1.1.0): photos come after the set-up by default. The set-up run lists the photos still needed in `images/CREDITS.md` and ends with a follow-up prompt; after the user downloads the photos, that follow-up run (new step 7) resizes them, reads their sizes with `file`, fills the credits table from Unsplash's download names (photographer from the name, photo ID from the last 11 characters before `-unsplash`, so `https://unsplash.com/photos/<id>`; never a guessed name or ID for other files), assigns each photo a use by orientation, fits prompt 1 to what is there and commits only `images/` and `PROMPTS.md`. An empty `images/` folder is no longer a question in the brief round

### Fixed

- `demo-project-setup` (1.0.1): checks `images/` with `ls` before writing anything, even when the prompt says the photos are there. On its first run the prompt said "Photos are in ~/code/bakery-demo/images", the folder did not exist, and the skill created it empty and only flagged that at the end. Now an empty or missing folder is a question in the brief round: photos come later (prompt 1 keeps the photo rule, `CREDITS.md` lists the photos still needed, and the report says stage 1 waits for them) or no photos (prompt 1 gets the drawings rule). With minimal questions it takes "photos come later" and says so

## [1.16.0] - 2026-11-12

A new skill turns open design choices in a block theme into option sheets a client can pick from, and the install docs explain how to pin a model to one agent. On its first runs the skill found real Twilight contrast bugs in two themes: a 1.1:1 footer in Ecotuin and a 1.9:1 sidebar CTA hover in Aviendha.

**Upgrading a local clone:** re-run the `agents/` sync (`rsync -a ~/code/wp-vibe-toolbox/agents/ ~/.vibe/agents/`) and `/reload`, so `wp-frontend-builder` can load `theme-style-options`. The skill itself needs no step.

### Added

- `theme-style-options` (1.0.0): option sheets for a block theme that a client can pick from. `scripts/options.mjs colors` renders one mini page per style variation (theme.json merged with `styles/*.json` the way WordPress does it: objects merge, arrays such as the palette are replaced) with header, hero and buttons, a dark band, a tinted section, the footer, a palette strip and measured contrast for button, body, band and footer text, flagged red under 4.5:1. The band, tint and footer roles are detected from the parts and the slugs that patterns use, with `--roles` to override. `scripts/options.mjs fonts` compares Fontsource heading-font candidates (variable axes such as `SOFT=100+WONK=1` supported, licence shown per card) with the theme's current heading font. Both write a portable HTML file plus `fonts/` and take the PNG with Chrome headless, so no npm install is needed. The workflow writes every color option as a real style variation, so the client's pick is already theme code
- `wp-frontend-builder` (and its subagent copy) loads `theme-style-options` when a client has to choose a heading font or colors for an existing block theme
- `docs/install.md`: how to pin a model to one agent (`active_model` in the profile) without letting the fork go stale: generate it from the base profile after every `git pull`, or set `active_model` in `~/.vibe/config.toml` instead

### Fixed

- `theme-style-options` (1.0.1): a header or footer part that sets no text or background color now inherits the body colors, as it does in WordPress. Before, the footer text fell back to the palette's light color, so a footer with only a light background (Aviendha's `tertiary`) was drawn and measured as light on light and flagged a false 1.1:1. `SKILL.md` also notes that a variation's `css` rules aimed at the theme's own classes don't reach the mock page, so a fix made that way has to be confirmed on the site

## [1.15.0] - 2026-11-11

Headers keep their mobile menu, and `wp-update-round` checks HTTPS and mixed content after a round. The Kadewerk conversion lost its hamburger because the HTML prototype had none and the header part was copied as `overlayMenu: "never"`. The skills and the `wp-frontend-builder` agent now require a mobile menu in the prototype and the theme, and the agents README says how to start a session and what to put in the first prompt.

**Upgrading a local clone:** re-run the `agents/` sync (`rsync -a ~/code/wp-vibe-toolbox/agents/ ~/.vibe/agents/`) and `/reload`, so `wp-frontend-builder` picks up the mobile check. Skills need no step.

### Added

- `wp-update-round` (1.2.0), step 5b: an HTTPS and mixed-content check for production after a round or after any SSL / `WP_HOME` change. `openssl s_client` (with `-servername`) shows the served certificate, `curl` without `-k` proves the chain, and a per-page grep finds `http://` resources in the HTML. Notes that a connection reset right after an SSL change usually means the vhost is reloading, and that the browser console still has to be checked for resources loaded by CSS or JS. The fast path now points at it
- `html-to-block-theme` (1.6.0), `references/mobile-navigation.md`: a basic no-JS `<details>` hamburger for the HTML prototype (three lines of script keep it open on desktop); the options (collapse below 1024px, always, never; `menu` or `handle` icon) and how they map to `overlayMenu` on `core/navigation`; a 375/800/1280px check (hamburger under the breakpoint, one-row header at every width, no horizontal scroll, hide the header CTA under 600px and keep its label on one line); conversion rules (header `mobile`, footer `never`, CTA before the navigation, delete the prototype's nav-row CSS, scope `ul` flex rules to the closed state, hard-reload before judging CSS); and a section on styling the overlay (ink panel, CSS-counter folio numbers, an overlay-only CTA item, and the two traps: core's `!important` colours and the `<li>` flex box ignoring `text-align`)
- `agents/README.md`, "Running the agents": `vibe --agent wp-frontend-builder --smart-approve` (`--agent` replaces the default smart-approve agent), re-sync and wiring check, what a good first prompt contains, and three prompt templates for `wp-frontend-builder` (brief to HTML prototype, prototype to block theme with the design layer and mobile menu, change requests). `docs/agents.md` links to it

### Changed

- `wp-frontend-builder` (and its subagent copy): a mobile check on every HTML/CSS build with a header navigation, at 375, 800 and 1280px, and a rule never to copy a prototype's missing hamburger into the theme as `overlayMenu: "never"`
- `html-page-review` (1.1.0): the phone-experience check flags a header navigation that has no hamburger or toggle under the desktop breakpoint
- `html-to-block-theme`, `references/composing-with-aludra.md` (Header step) and `references/block-conversion-map.md` (Navigation): keep the hamburger, `never` only for footer navigation
- README shortened for WordPress developers and agencies: a three-point pitch, a compact design → publish table, the demo, Quick start and counts. The details moved to new docs pages: `docs/workflow.md` (the full workflow table, Aviendha and Aludra, the `architect-demo` case study), `docs/principles.md` (design principles) and `docs/credits.md` (upstream collections, logo credit, resources). `docs/install.md` links point to the new pages and keep the `rsync --delete` caveat; `AGENTS.md` names the new files in its README sync rules. Section headings and the "What's inside" table no longer carry emoji, so the Quick start anchor is now `#quick-start`

## [1.14.0] - 2026-11-11

The repository is now `wp-vibe-toolbox` (renamed from `mistral-toolbox`), the README is written for WordPress developers, and the Mode B (Aviendha + Aludra) skill and agent carry the fixes from the Kadewerk run: selector specificity, Contact Form 7 markup and template, grid layout classes, scroll-triggered SVG animation, the required-plugin notice, and sentinel and PHPCS checks. New install docs cover a GLM model preset and a pinned smart-approve classifier.

**Upgrading a local clone:** rename the directory to `wp-vibe-toolbox`, run `git remote set-url origin git@github.com:imagewize/wp-vibe-toolbox.git`, and change `skill_paths` in `~/.vibe/config.toml` (and any `rsync` or symlink to `agents/`) to `~/code/wp-vibe-toolbox`. Re-run the `agents/` sync so `wp-frontend-builder` picks up its new Mode B paragraph.

### Added

- New logo mark: the `box` icon from Bootstrap Icons (via Blade Icons), MIT, as light and dark SVGs in `assets/logos/` that swap with the reader's colour scheme through a `<picture>` element in the README. The README credits the icon and links the Traveling box from *The Wheel of Time* it nods to; the Bootstrap Icons license text is in `assets/logos/LICENSE-bootstrap-icons.txt` and the icon is listed in `NOTICE.md`
- README: a "Why this exists" section, the `architect-demo` case study, and a "Works best with Aviendha and Aludra" table. A theme built from Aludra blocks needs the plugin active, so the skills now say so
- `html-to-block-theme` (1.5.0), `references/composing-with-aludra.md`: step 4 items 5 and 7–11 from the Kadewerk design pass. Contact Form 7 (template kept in the theme, `<p>`/`<br>` and the two-column grid, label markup), Aludra selector specificity, `has-global-padding` on grid groups, header alignment, scroll-triggered SVG animation, and telling users the plugins are required (admin notice, README). Checks: sentinel run with `--url`/`--user`/`--pass` (bare `npm run validate` hangs an agent), PHPCS in the fork, screenshots in slices plus computed-style measurements
- `docs/install.md`: `--smart-approve` and why chained commands and paths outside the working directory still prompt
- `docs/install.md`: a GLM model preset for faster coding runs (the author's experience, not a benchmark) and a pinned smart-approve classifier (`[utility_models] smart_approve`), with the caveats from Vibe's docs: it is a classifier, not a sandbox, and the page does not say whether custom agent profiles can run in smart-approve mode

### Changed

- `wp-frontend-builder` (and its subagent copy): a Mode B paragraph with the Aludra requirement, the PHPCS and sentinel steps and the items above, and a stricter one-command-per-call rule
- Renamed the repository from `mistral-toolbox` to `wp-vibe-toolbox` to match its WordPress positioning (1.13.0). GitHub redirects the old URL. Local clones: rename the directory, run `git remote set-url origin git@github.com:imagewize/wp-vibe-toolbox.git`, and change `skill_paths` in `~/.vibe/config.toml` (and any `rsync`/symlink to `agents/`) to `~/code/wp-vibe-toolbox`. Earlier changelog entries keep the old name

## [1.13.0] - 2026-11-11

The toolbox is repositioned as a WordPress toolbox for block-theme development, site maintenance and content work. A repository rename is planned after this release; the name and paths are unchanged in 1.13.0.

### Changed

- README repositioned as a WordPress toolbox: new tagline, a design → build → review → maintain → publish workflow table replacing "Start with these", and Quick start examples that lead with `wp-frontend-builder`. The repo name and all paths are unchanged
- `html-to-block-theme`, Mode B (`references/composing-with-aludra.md`): a new step 4, "Port the design layer". It replaces "Theme CSS stays small", which only checked size: the `architect-demo` rerun kept `style.css` identical to Aviendha's and reported that as a success, and the page had Kadewerk's colours with Aviendha's and Aludra's look (orange pill buttons, rounded cards with shadows, monospace eyebrows, dark stat and contact bands, Aviendha's header with a WooCommerce cart and "Start a project"). The step moves the source's design rules into the theme in a fixed order: write them down from the source CSS, block style variations (`light` for blocks that are dark by default), `theme.json` (`radiusSizes`, shadow presets, `styles.elements`, `styles.blocks["aludra/<name>"]`, only the source's font families), header and footer parts rebuilt from the source plus `blogname`/`blogdescription`, visible form labels in plugin-rendered forms, and then one design-layer CSS block at the end of `style.css` with a comment per rule. Size is a signal both ways: a large block means a skipped variation, an empty one means a skipped design layer
- `composing-with-aludra.md`: the section map keeps the source's layout (a grid of project cards maps to `aludra/feature-cards`, the carousel only for a source slider), with a command that lists each block's style variations. A new check compares headless Chrome screenshots of the source and the site at 1440px and 390px per section, because sentinel and the block checks say nothing about the look. The report lists where each design rule landed and what still differs
- SKILL.md Mode B row and the validation checklist's Mode B section updated to match

## [1.12.0] - 2026-11-10

### Added

- `html-to-block-theme` 1.4.0: two build modes, picked in Step 1 and never mixed. **Mode A** converts the HTML into a standalone theme from core blocks and patterns. **Mode B** builds on an Aviendha fork with content from the Aludra plugin's `aludra/*` blocks. The "prefer core blocks" rule now applies only to Mode A. In Mode B, a section hand-built from `core/group` + CSS when an Aludra block fits counts as a failure, and sections no block covers are reported as gaps. New `references/composing-with-aludra.md`: list the blocks from `~/code/aludra/blocks/*/src/block.json`, a section-to-block starting map, copying each block's wrapper markup from Aludra's own `patterns/section-*.php` (the blocks are static, so any markup difference makes the block invalid), defining every colour slug the blocks read (listed with a grep, no second set of design-named slugs), a small theme `style.css`, and checks: block names exist, Aludra is active on the site sentinel uses, wrapper classes appear in the rendered front page. The validation checklist has a Mode B section. These came from an `architect-demo` run of the Aviendha + Aludra prompt: the agent built prompt 10's conversion in `theme/` with 561 lines of CSS, used one Aludra block out of seven asked for, and kept two colour slug sets
- `html-to-block-theme` 1.1.0–1.3.0: `references/local-environment.md` (Laravel Valet via `wp valet new` for client sites that move to shared hosting, a Trellis/Bedrock VM for pro sites, with verification steps). `references/forking-a-starter-theme.md` for forking Aviendha for a client: rename every identifier (class prefixes, PHP namespace and prefix, text domain, phpcs prefix, package names, logo files), keep the lineage docs, reset the version, activate on the local site. Patterns in a fork are validated with `@imwz/wp-pattern-sentinel` (`npm run validate`, or `--trellis` against the demo VM) after every pattern edit, because `wp pattern validate` never runs the JS `save()` serializer. A house rule against a companion block plugin: compose from core blocks, patterns and block styles, and put custom blocks in a plugin, never in the theme (WordPress.org theme review)
- `wp-update-round` 1.1.0: a fast path for one semver-safe package (local apply and smoke test, production backup on shared hosts, deploy, verify with WP-CLI instead of screenshots). `trellis deploy` runs in the background because the server's `composer install` can take 15 minutes. The round log records the Trellis release ID and the `composer audit` result. Manifests for subtree sites (`repo_subtree_path`) live outside the repo-root `.vibe/`

### Fixed

- `html-to-block-theme` 1.4.0, `forking-a-starter-theme.md`: fork locally with `rsync` minus `.git`, `node_modules`, `vendor` and sentinel logs, then compare the folder listings, since the test run's fork lacked `package.json`, `composer.json`, `phpcs.xml`, `AGENTS.md` and `CLAUDE.md`. Never run npm or sentinel inside `~/code/aviendha`, since the test run left six sentinel logs there. Add `sentinel-*.log.json` to the fork's `.gitignore`. The "aviendha" grep allows one lineage comment
- `html-to-block-theme` 1.4.0: WP-CLI examples use `--path="$HOME/code/<site>"`. The shell does not expand `~` after `=`, so `--path=~/code/<site>` failed with "This does not seem to be a WordPress installation"

## [1.11.0] - 2026-11-09

### Added

- New skill `skills/real-browser-control/` (MIT, adapted from `github.com/ofershap/real-browser-mcp` skills/real-browser-control @ `173c964c3df3ea247a7b65ef519f664771709f12`, LICENSE copied): drive the user's real logged-in Chrome from the agent via Real Browser MCP — local MCP server (`npx -y real-browser-mcp` as a `[[mcp_servers]]` stdio entry) plus the Chrome Web Store extension over a localhost WebSocket, so no `--remote-debugging-port` on the default profile (blocked since Chrome 136) and no cloud relay. Setup for Vibe, tool table, workflow, read-only-first guardrails for authenticated dashboards. Registered in `docs/skills.md`, `docs/sources.md`, `NOTICE.md`, README counts/credits
- README quick start embeds `docs/assets/vibe-agent-demo.gif` (800px wide, 27s, 1.7 MB): a terminal recording of `vibe --agent wp-reviewer` reviewing the latest commit in this repo — the agent loads the `code-review` skill on demand, runs the checks and ends with an `OVERALL ASSESSMENT` verdict. Recorded with a VHS tape, cut to GIF with `mp4-to-gif.sh` (frozen stretches sped up via `--detect` segments), size-optimized with `gifsicle -O3 --colors 32 --lossy=120`
- Nine generated `agents/<name>-subagent.toml` copies (`agent_type = "subagent"`) so every profile can also be spawned by the model in a running session: `agents.spawn({ config_name: "<name>-subagent", … })`. Plain `"agent"` profiles are selectable with `--agent` but rejected by spawn with `subagent_type_not_found` ("Unknown subagent type"); subagent profiles are discovered at session start (`/reload` to pick up new ones) and cannot be selected with `--agent`. Copies are generated — after editing a base profile, regenerate all copies with the loop in `agents/README.md` and commit both. Verified with a fresh `vibe -p` smoke test that spawned `seo-content-writer-subagent` and got a reply

### Changed

- README shortened to an overview (what is inside, quick start, design principles, doc map). The skills tables and workflows moved to `docs/skills.md`; agents, Le Chat prompts, install and contributing each have their own page in `docs/`. AGENTS.md sync rules point at the new files
- `agents/README.md` lists the three SEO agents; README agent examples show the writer → reviewer hand-off
- Agent wiring docs (README quick start, `agents/README.md`, `docs/agents.md`, `docs/install.md`, AGENTS.md) now recommend syncing `agents/` into `~/.vibe/agents/` with `rsync -a ~/code/mistral-toolbox/agents/ ~/.vibe/agents/` (re-run after `git pull`, no `--delete` when private profiles live there) instead of symlinking. The symlink remains documented as an alternative with its failure mode: it dangles silently when the repo moves, after which `vibe --agent NAME` fails with `Agent 'NAME' not found` and spawn fails with `subagent_type_not_found`; it also leaks private profiles added to `~/.vibe/agents` into this public repo. `agent_paths` needs an absolute path — Vibe does not expand `~` there. Skills are unaffected and need no copy: `skill_paths` expands `~`, so pointing it at this repo's `skills/` works directly
- Agent docs (`docs/agents.md`, `agents/README.md`) now spell out the two profile kinds and the spawn semantics: `config_name` is the file stem of a `subagent`-type profile, how to check the wiring when profiles go missing, and the `/reload` requirement for new profiles in a running session

## [1.10.0] - 2026-11-05

### Added

- 13 SEO and content marketing skills. Adapted from `coreyhaines31/marketingskills` (MIT): `ai-seo` (AEO/GEO/LLMO), `cold-email`, `competitors`, `copywriting`, `cro`, `schema` and `product-marketing`. Adapted from `guillaumemeyer/watermarks-remover` (MIT): `publish-hygiene` (invisible Unicode strip + image metadata check, with runnable `rg`/`perl`/`exiftool` commands). Imagewize originals: `seo-audit`, `keyword-gap-analysis`, `first-hand-proof`, `linkedin-comment-queue`, and `serp-check` (method borrows from `aaron-he-zhu/aaron-marketing-skills`, Apache-2.0, nothing copied). Upstream licenses are copied into each adapted skill and logged in `NOTICE.md` and `docs/sources.md`
- `schema` checks what the site already emits before adding Article JSON-LD, so a plugin plus a manual block does not duplicate it; the product context file lives at `.agents/product-marketing.md`
- Three agent profiles split the SEO pipeline: `seo-content-writer` (product-marketing, keyword-gap-analysis, serp-check, first-hand-proof, copywriting, competitors), `seo-publish-reviewer` (seo-audit, schema, ai-seo, publish-hygiene, cro; an independent pre-publish gate) and `outreach-marketer` (product-marketing, cold-email, linkedin-comment-queue; drafts only, never sends)

## [1.9.0] - 2026-11-03

### Added

- `design-system-library` skill 1.0.1, imported from `plugin87/ux-ui-agent-skills` (MIT, pinned `def84a70fadc3490d80901295a4f1951fdb2cc69`): the catalog of 2,144 named design systems (`design-systems/catalog.md`, searchable by vertical category) plus 76 vendored `DESIGN.md` specs for Music & Audio (24), Retro & Nostalgic (4), Retail & E-commerce (39) and E-commerce & Retail (9) — each tokens plus rationale — and the upstream Library Contract (`references/aesthetic-systems.md`). A record-shop brief can now apply e.g. `bandcamp`, `soundcloud` or `vintage` instead of inventing a look. The remaining ~2,000 specs stay upstream at the pinned commit and are read by URL on demand; never from memory. SKILL.md gives the full raw URL, says to ignore the vendored catalog header (its scripts and MCP tool are not shipped), and requires adapting a brand spec to the client instead of copying the brand
- `design-md` skill 1.0.0, spec and examples imported from `google-labs-code/design.md` (Apache-2.0, pinned `6e5da5382f41edbba9d73b2c62f33f32e9971f15`): author a `DESIGN.md` visual-identity spec from reference sites in a vertical, validate with `npx @google/design.md lint DESIGN.md`. SKILL.md written for this repo around the upstream `docs/spec.md`; the CLI runs via npx, not vendored
- `wp-frontend-builder` agent: `ui-ux-pro-max`, `design-system-library`, `design-md` and `ux-writing` added to `enabled_skills` with instructions — a page uses one look — a `frontend-design` anchor, or for a vertical brief one design source in a fixed order (a named system from the library, else the pro-max style catalogs), optionally pin it in a DESIGN.md, and get on-screen copy from `ux-writing`
- `wp-update-round` 1.0.1: example files in `skills/wp-update-round/examples/` — `update-manifest.trellis.yml` (generalized from a real Trellis round), `update-manifest.shared.yml` and `update-pages.txt`. SKILL.md links them and documents the optional manifest fields (`pages_file`, `composer_dir`, `theme_build`, `snapshots`, `backups`, `rollback`). New `skills/wp-update-round/README.md` covers setup: requirements, why each site needs a private manifest, a field table, a dry run for a new site and the Claude Code symlink. The main README's `/wp-update-round` usage section points to it

## [1.8.0] - 2026-11-03

### Added

- `wp-update-round` skill 1.0.0 (Imagewize): complete WordPress update round workflow — preflight, sync local, before/after screenshots via `wp-ops update-snapshot`, pixel diff via `wp-ops update-compare`, human review, a production backup step (always on shared hosts, which have no atomic rollback), production deploy, production verification, and logging. Shows both the wp-ops CLI and the wp-ops MCP tool call shapes. Supports Trellis/Bedrock (Composer) and shared-host (WP-CLI/SSH) sites. Reads per-site `update-manifest.yml` for host config, page lists, and skip lists
- `wp-maintainer` agent profile: runs update rounds with `wp-update-round`, `systematic-debugging`, `verification-before-completion`, and `security-review` skills enabled
- `architectural-drawing` 1.4.0: an opt-in refinement layer for dense, refined drawings, all in the existing palette and five line weights so `check.mjs` still passes and nothing changes for drawings that do not opt in (verified: the shipped examples regenerate byte-identical). New parts: `groundShadow()`, `castShadow()`, `plinth()`, `stringCourse()`, `downpipe()`, `railing()`. New options: `window({ glass, reveal, bars: [nx, ny], drip, head })`, `door({ frame, handle })`, `coursing({ joints, joint })` (staggered perpends), `cutOpening({ reveal })`, `stair({ rail })`, `chimney({ pot })`, `tree({ shade, shadow })`, `barge({ rail })`. Shadows are flat translucent ink (a `fill-opacity` attribute on a palette fill, not `opacity`, which the fade-in keyframes would override to solid black in browsers), not filters, so they render through `<img>` and pass the palette check. SKILL.md gained a "Refinement" section with the rules: two tonal steps (paper/tint, poche only in sections), micro-detail at true scale, a 2x-zoom density rule, textures that end on an edge, and still one accent. The `architect-demo` project cards and hero were regenerated with the layer and roughly tripled their element counts (for example Villa Veldzicht 84 paths, Woonblok Maashaven 290)
- `architectural-drawing` 1.3.0: `d.svg({ animate: true })` makes a drawing draw itself on load, in layer order (trees and ground, building lines, fills, details, people, annotations). Lines are drawn stroke by stroke; fills, dashed lines, crowns and text fade in. The animation lives inside the SVG, so it plays when the file is shown with `<img>`, which page CSS cannot animate. Visitors who ask for reduced motion see the finished drawing at once, and the hidden start state lives only in the keyframes, so a drawing whose animation does not run still shows complete. `check.mjs` fails an animated drawing without a `prefers-reduced-motion` rule. Tested in Chrome: the drawing animates inside an `<img>`, finishes in about 3 seconds, and shows complete under reduced motion. The `architect-demo` drawings lost their draw-on animation when they moved from inline SVG to `<img>` files; this brings it back

### Changed

- `html-page-review` 1.0.1 and `architectural-drawing`: the screenshot commands add `--force-prefers-reduced-motion` (page) or `--virtual-time-budget` (SVG file). Headless Chrome freezes animated SVG images at their first frame, so page screenshots showed animated drawings blank
- AGENTS.md (Working on Vibe skills): no client-identifiable data in skills or agent profiles (the repository is public), command examples checked against the tool's real `--help` and MCP schemas, and shared-hosting examples that keep passwords off the command line, never write dumps on the remote server and make the production backup its own step. Came out of the review of the `wp-update-round` PR

## [1.7.0] - 2026-11-02

### Added

- `architectural-drawing` skill (Imagewize): architectural elevations and sections as SVG, built with a bundled kit (`scripts/arch.mjs`) in metres instead of hand-written coordinates. One scale per drawing (shareable across a set) and a five-step line-weight hierarchy. Parts: masses, gable, stepped, sawtooth and flat roofs, brick coursing, windows, doors including stacked loading doors, hoists, floor lines, section poche, stairs, quays and water, barges, trees, people, dimensions and level marks. The generator run reports implausible sizes, overlapping or floating openings, elements outside the frame, a missing scale figure and accent overuse, and exits 1 on errors. `scripts/check.mjs` validates the finished file: no repeated attributes, balanced tags, a title, kit line weights only and palette colours only. `A.sharedScale()` computes one scale for a set of drawings. The `labels: false` option leaves out dimension and level text for drawings shown small, and `displayWidth` makes the kit warn when people or labels will be too small at the shown size. New `chimney()` part. People have arms, legs and poses (`stand`, `walk`, facing either way). Dimensions can drop extension lines to the building (`from`). New checks: a front tree covering a building corner (warning) and a mass or chimney standing on nothing (error). These came from a Vibe run in `architect-demo`, where six kit drawings passed every check but were too small to read in the project cards. Version 1.2.0 adds section parts: `cutOpening()` for windows and doors in cut walls, a cut roof (`gableRoof({ cut })`), `roofWindow()` skylights, and `figure({ base })` for people on upper floors, with a second worked example (`examples/pakhuis-section.gen.mjs`). Also a warning when a tree crosses a cut wall in a section (on either layer), an error for a person, tree or building over the water, and a rule that building sizes from the brief are fixed: a second run had shrunk four buildings to fit the shared scale. Drawings get a paper-coloured background by default, so ink lines stay visible on dark pages and previews. Trees have a solid trunk, a scalloped crown and branches, so they don't read as a plain disc. A worked example (`examples/pakhuis-quay.gen.mjs`) draws a converted warehouse with a stepped gable on a quay. `wp-frontend-builder` loads it for drawings of buildings. The approach (a parts kit, checks, then a render loop) follows the `illustration-isometric-mono` test, which drew clean solids but at desk scale
- `illustration-isometric-mono` skill, imported from `MengTo/Skills` (MIT, pinned `ef5f851`): true-isometric SVG dioramas built with a bundled scene kit (`scripts/iso.mjs`) instead of hand-written coordinates. It ships a worked generator, lint and colour checks, three example cards and a render-and-critique workflow. A Vibe note adds a headless-Chrome render command, so Playwright is optional. `wp-frontend-builder` loads it for isometric illustrations of technical and product subjects only: a test in `architect-demo` showed clean isometric solids but desk-scale objects (planters as tall as a warehouse wall), so it is not used for buildings. `wp-frontend-builder` also now runs one shell command per call, without `&&`, `;`, pipes or shell variables, because the test agent chained commands and Vibe asked for approval each time. This was a test of whether a kit-based skill lifts Mistral's SVG drawings above hand-written ones; an architectural-drawing skill built the same way follows

- `html-page-review` skill (Imagewize): reviews a rendered static HTML/CSS page instead of its code. A bundled `probe.html` loads the page in headless Chrome at 390, 768 and 1440px and reports measured layout faults as JSON: horizontal overflow, tall sticky headers, overlapping text, labels crossing drawings, unbalanced columns, empty sides, alignment outliers, small text and tap targets, and drawings without a text alternative. A judgement pass then checks brief fit, consistency with the page's own design system, composition and doubtful facts. The skill writes numbered notes, each with evidence and a fix, to `REVIEW.md` and never edits the page. It uses one plain Chrome command per width, so it fits a command allowlist. Tested on the `architect-demo` run: the probe flagged all four issues of the first build from measurements alone, plus the centred quote introduced by the second round
- README: the design pipeline now includes the drawing step (`/architectural-drawing` for buildings, `/illustration-isometric-mono` for technical and product scenes)
- `ux-designer` loads `html-page-review` for built pages. `wp-frontend-builder` treats numbered notes in `REVIEW.md` as change requests. Together they form the loop: the builder builds, the designer reviews, and the builder applies the notes

### Fixed

- 19 of the 40 skills never loaded in Vibe: their unquoted `description` contained `: `, which is invalid YAML, so Vibe skipped them with `Invalid YAML frontmatter: mapping values are not allowed here`. The descriptions are now double-quoted, with wording unchanged, and `metadata.version` is bumped to 1.0.1. Affected: `alerting-oncall`, `better-colors`, `code-review-and-quality`, `frontend-ui-engineering`, `html-to-block-theme`, `incident`, `kubernetes-ops`, `observability-and-instrumentation`, `observability-review`, `performance-optimization`, `pipeline-review`, `release-readiness`, `runbook`, `security-and-hardening`, `security-review`, `systematic-debugging`, `test-driven-development`, `ui-ux-pro-max`, `ux-writing`. All 40 skills now parse. AGENTS.md now says to quote such descriptions and to check frontmatter with a YAML parser
- Agent setup docs (README, `agents/README.md`, AGENTS.md, `docs/external-skills-sourcing-plan.md`): the recommended `agent_paths = ["~/code/mistral-toolbox/agents"]` never worked. Vibe expands `~` in `skill_paths` but not in `agent_paths`, so the entry was silently skipped and `vibe --agent NAME` failed with `Agent 'NAME' not found`. The docs now recommend `ln -s ~/code/mistral-toolbox/agents ~/.vibe/agents`, a folder Vibe searches with no config and no absolute path. They explain that `agent_paths` needs an absolute path, and that the symlink means private profiles added to `~/.vibe/agents` land in the repository

- `wp-frontend-builder`: the fuzzy-brief instruction no longer tells the agent to load `brainstorming`, which is not in its `enabled_skills`. It now loads `design-first-ui-prompting` and, when the user asks for minimal questions, states its assumptions and builds instead of asking. For a full discovery conversation it points to the `ux-designer` agent
- `ux-designer`: `brainstorming` ends by invoking `writing-plans`, which this agent cannot load. The agent now ends with the approved design doc and hands WordPress frontend builds to `wp-frontend-builder`. It also skips brainstorming when the user asks for minimal questions

### Changed

- `wp-frontend-builder`: `landing-page` is now used only for single-offer landing pages, not for homepages or multi-page company sites. Change requests read the existing HTML file and edit it in place, keeping the locked tokens and untouched sections, and list what changed
- `wp-reviewer`: the extra reviewer-subagent pass (`requesting-code-review`) now runs only on large or risky diffs or when asked, not after every review round
- `release-manager`: the release flow now names the steps the instructions left out: move the `[Unreleased]` entries under the new version heading, and create a GitHub release after tagging `vX.Y.Z`

## [1.6.1] - 2026-11-02

### Changed

- README redesigned: centered header with shields.io badges (release, license, last commit, Mistral Vibe, Le Chat, WordPress, and skills/agents/prompts counts), a quick-nav bar, an overview table of the three artifact kinds, a Quick start section, skills grouped into four categories (WordPress, design & frontend, workflow & quality, DevOps & release) with a **Source** column, collapsible install/contributing details, a condensed repository tree, and new Credits and License sections listing the 11 MIT upstream collections
- README: replaced the dead Mistral Agent docs link (`docs.mistral.ai/capabilities/agent/`, 404) with `docs.mistral.ai/agents/introduction` and added the Vibe agents docs link; the per-project install note now covers any skill, not just `code-review`
- AGENTS.md: layout lists `NOTICE.md` and `LICENSE.md`; new "Importing third-party skills" section (license gate, copied LICENSE, `metadata.source`, `docs/sources.md` + `NOTICE.md` logging) and "Keeping the README in sync" section (tables, count badges, credits); PRs are opened with the `create-pull-request` skill
- GitHub repository description and topics refreshed

### Fixed

- README: the Le Chat Prompts section no longer labels the prompts as "agents" — "Available Agents" is now "Available Prompts" (table header `Prompt`), with "Rules for the Frontend Prompts" and "Example Prompt Runs" renamed to match, so the table lists the Le Chat prompts (`FRONTEND-DEV.md`, `REVIEWER.md`) while the actual agents — the Vibe profiles `wp-reviewer`, `wp-frontend-builder`, `ux-designer`, `devops-oncall`, `release-manager` in `agents/` — are documented in the Vibe Agents section. The section also gained an intro sentence stating that Le Chat prompts are pasted into a Le Chat agent (no file access) while the Vibe agents run the skills on real files
- README, AGENTS.md and `docs/external-skills-sourcing-plan.md`: the prompt directory slot is now `prompts/<name>/` instead of `prompts/<agent>/`, and "one dir per agent" prose now says "per prompt"; `docs/sources.md` maps personas to Le Chat prompts

## [1.6.0] - 2026-11-02

### Added

- Added `agents/` as the home of Vibe agent profiles — five TOML profiles (`wp-reviewer`, `wp-frontend-builder`, `ux-designer`, `devops-oncall`, `release-manager`) that wire the toolbox skills into agents callable from any repository: each profile scopes its skills with `enabled_skills` and its `instructions` tell the agent which skill to load for which task via the `skill` tool; wired cross-repo with `agent_paths = ["~/code/mistral-toolbox/agents"]` next to the existing `skill_paths`, then run e.g. `vibe --agent wp-reviewer`; profiles validated against Vibe's `AgentProfile.from_toml` loader; includes `agents/README.md` with wiring and usage docs
- Added a "Vibe Agents" section to the README (profiles table, quick start with `agent_paths` + `vibe --agent`, notes on on-demand skill loading and the subagent variant), restructured the intro and structure tree for the three artifact kinds, and corrected the skills count (40)
- Restructured `prompts/` to one directory per agent — the system prompt (`prompts/<agent>/ROLE.md`) now lives next to its example runs (`prompts/<agent>/<run>/`) instead of as a loose file at the `prompts/` root
- Updated AGENTS.md: layout now lists `agents/` (Vibe profiles) and `prompts/` (Le Chat prompts + runs), with a new "Working on Vibe agent profiles" section documenting the TOML schema

### Moved

- Moved the Le Chat prompts `agents/FRONTEND-DEV.md` and `agents/REVIEWER.md` into their agent directories `prompts/frontend-dev/FRONTEND-DEV.md` and `prompts/reviewer/REVIEWER.md`, so `agents/` holds the Vibe agent profiles and `prompts/` holds one directory per Le Chat agent (system prompt + example runs); README, AGENTS.md and the sourcing plan's format mapping updated accordingly

### Added

- Added `docs/external-skills-sourcing-plan.md`: plan for curating skills, agents, plugins and connector recommendations from permissively licensed external sources (MIT, Apache-2.0, CC0) into this repo — verified license table, a per-artifact license-check quality gate, candidate shortlists for WordPress dev, design → HTML/CSS → WordPress patterns, code review, DevOps and UI/UX, format mapping, quality gates and phased execution

### Removed

- Removed `docs/anubhav-vibe-integration-plan.md`: its source collection anubhav-vibe is CC BY-NC-SA 4.0, which conflicts with this repo's MIT license for imports — the collection stays reference-only and the new sourcing plan uses verified MIT/Apache-2.0/CC0 repositories instead

### Added

- Added `docs/sources.md`: source register for external material — permissive-license sources verified on 2026-11-02 by fetching LICENSE files and via the GitHub API, each with a pinned commit (`git ls-remote`); reference-only list (anubhav-vibe CC BY-NC-SA 4.0; `WordPress/agent-skills` and `dknauss/agent-skills` with no detectable license; `wpacademy/wordpress-dev-skills` GPL-2.0; Automattic repos without a repo-level license; `jorgerosal/wordpress-skills` pending a per-skill audit; `jiji262/claude-design-skill` as proprietary-derivative); recommended project-level tools/connectors that are never vendored (`humanmade/block-runner` GPL-2.0, `GLips/Figma-Context-MCP` MIT, `shadcn-ui/ui` MIT); and an import-log template
- Added `NOTICE.md`: third-party source register per the sourcing plan's attribution rules (copy per-skill LICENSE files, record `metadata.source`, log every import) — empty until the first imports land

### Changed

- Updated `docs/external-skills-sourcing-plan.md` to in-progress: Phase 0 marked done, source table updated with API-verified licenses (MIT confirmed for `mralaminahamed/wp-dev-skills`, `BagelHole/DevOps-Security-Agent-Skills`, `mustafakendiguzel/claude-code-ui-agents`; `WordPress/agent-skills` resolved as reference-only, NOASSERTION), and open question 1 closed with an action item to ask the WordPress org for a CC0/MIT LICENSE

### Added

- Added `skills/frontend-design/` — first imported Vibe skill: `/frontend-design` builds a frontend from one of eight aesthetic anchors locked to exact CSS tokens with real on-screen content, plus a WordPress note (`var(--wp--preset--*)`, theme.json, i18n) so designs convert cleanly to block patterns; MIT from `Ilm-Alan/frontend-design` @ `f8966e6c`, `LICENSE.txt` copied, `metadata.version` 1.0.0, logged in `docs/sources.md` and `NOTICE.md`
- Added `skills/html-to-block-theme/` — `/html-to-block-theme` converts an HTML/CSS/JS design into a production-ready FSE block theme (theme.json v3 from design tokens, templates, parts, block patterns, Interactivity API, Block Bindings, optional WooCommerce); MIT from `siddik-web/wp-block-theme-converter` @ `0347e823`, `references/` (21 docs) and `LICENSE` included, slash commands/`doctor.mjs`/templates not imported and replaced with plain single commands; WordPress version claims verified against current stable 7.1.4; `metadata.version` 1.0.0
- Added `docs/curation-2026-11-02.md` — Phase 1 curation notes for the first-wave sources (what was imported, skipped and why, queued candidates)
- Updated README structure tree and skills table, and `NOTICE.md`, for the two new skills
- Added `skills/wordpress-plugin-audit/` — `/wordpress-plugin-audit`, a read-only four-dimension plugin audit (metadata, naming/i18n, docs vs code, security) with file:line-verified findings; MIT from `mralaminahamed/wp-dev-skills` @ `762b7bc7`, `references/` and `LICENSE` included; stale version claims corrected against current stable WP 7.1.4, subagent and routing references adapted for Vibe, `metadata.version` 1.0.0
- Added `skills/requesting-code-review/` and `skills/verification-before-completion/` — review-workflow skills from `obra/superpowers` @ `2ce8aa15` (MIT, `LICENSE` copied each); `$(…)` substitutions replaced with plain read-only git commands, reviewer subagent wording adapted, `code-reviewer.md` template included, `metadata.version` 1.0.0
- Normalized PASS/FAIL markers (were emoji) in `html-to-block-theme` SKILL.md and references
- Updated `docs/sources.md` import log and `NOTICE.md` with all three new imports; README structure tree and skills table extended
- Added `skills/wordpress-coding-standards/` — `/wordpress-coding-standards`: PHPCS + WPCS setup, `phpcs.xml.dist` configuration, running `phpcs`/`phpcbf`, CI (GitHub Actions) and pre-commit integration, inline suppressions and common sniff fixes; MIT from `mralaminahamed/wp-dev-skills` @ `762b7bc7`, `references/` (3 docs) and `LICENSE` included, `evals/` not imported; stale "WPCS 3.1 is current" claim corrected (3.4.1, released 2026-07-27, is current as of 2026-11-02 — re-verify on Packagist), WPCS 3.x `minimum_wp_version` config key applied in place of the removed `minimum_supported_wp_version`, unverifiable "short array syntax allowed since WP 5.5" claim reworded, `$(…)` pre-commit snippet replaced with plain single commands, vendor model names generalized; `metadata.version` 1.0.0
- Updated `docs/sources.md` import log and `NOTICE.md` with the new import; README skills table extended; `docs/curation-2026-11-02.md` records Round 3 (respira-press queue found fully MCP-coupled and skipped; `wp-coding-standards` imported)
- Added `skills/wordpress-woocommerce/`, `skills/wordpress-plugin-testing/`, `skills/wordpress-i18n-workflow/` and `skills/wordpress-database/` — the remaining queued `wp-dev-skills` skills, MIT from `mralaminahamed/wp-dev-skills` @ `762b7bc7` (`references/` and `LICENSE` included each, `evals/` not imported); renamed `wp-*` → `wordpress-*` per the established precedent; vendor model names generalized; sibling-skill references re-routed to imported names or annotated as not imported; WC version claims verified (HPOS WC 7.1+ opt-in / 8.2+ stable default, blocks default in 8.3); `metadata.version` 1.0.0 each
- Updated `docs/sources.md` import log and `NOTICE.md` with the four imports; README skills table extended; `docs/curation-2026-11-02.md` records Round 4

### Added

- Added `skills/landing-page/` — `/landing-page`: high-conversion landing page design (one offer, one audience, one primary action) with discovery questions, structure, layout types, conversion strategies, copywriting templates and SEO/AEO; MIT from `MengTo/Skills` @ `ef5f851`, `REFERENCES.md` and repo `LICENSE` included, `demo/` not imported (ready-made designs stay in the consuming project); `metadata.version` 1.0.0
- Added `skills/no-ai-design-slop/` — `/no-ai-design-slop`: passive quality gate against generic AI-design defaults with compact quality gates, a removal test and the full catalog in `ARTICLE.md`; MIT from `MengTo/Skills` @ `ef5f851`, `REFERENCES.md` and `LICENSE` included, vendor `agents/openai.yaml` not imported; `metadata.version` 1.0.0
- Added `skills/design-first-ui-prompting/` — `/design-first-ui-prompting`: design-first spec-driven prompting (prompt skeleton, constraints cards, single-variable variants, local reference pack); MIT from `MengTo/Skills` @ `ef5f851`, `REFERENCES.md` and `LICENSE` included, `demo/` not imported; `metadata.version` 1.0.0
- Appended a shared WordPress block-pattern handoff section to all three: preset-named CSS custom properties (`--wp--preset--color--<slug>` etc. with exact `var()` matching, no `--wp--preset--border-radius--*`), sectioned semantic markup marked with HTML comments so each `<section>` maps to a block pattern, no hardcoded `url()` backgrounds (flag for Cover), buttons as inner blocks, i18n-ready copy
- Updated `docs/sources.md` import log and `NOTICE.md` with the three imports; README skills table extended; `docs/curation-2026-11-02.md` records Round 5

### Added

- Added `skills/ui-ux-pro-max/` — `/ui-ux-pro-max`: UI/UX design intelligence with searchable local catalogs under `data/` (79 styles, 192 palettes, 74 font pairings, 119 UX guidelines, icons, motion presets, charts, 22 stacks) plus `references/` rule docs; MIT from `nextlevelbuilder/ui-ux-pro-max-skill` @ `3a13158f`, `LICENSE` included; upstream `scripts/search.py` not imported — the skill now reads/greps the CSV catalogs directly per the plain-command gate, and the huge upstream font/icon dumps (`google-fonts.csv`, `google-font-licenses.json`, `phosphor-icons-upstream.json`) are not vendored (web search instead); `metadata.version` 1.0.0
- Added `skills/ux-writing/` — `/ux-writing`: user-centered microcopy (buttons, labels, errors, empty states, onboarding) with voice/tone, error patterns and accessibility guidance; MIT from `content-designer/ux-writing-skill` @ `98cacde`, `LICENSE` included, vendor-compat chatter removed, demo media/`build-skill.sh` not imported; `metadata.version` 1.0.0
- Appended the shared WordPress block-pattern handoff section to `ui-ux-pro-max` and a WordPress i18n note to `ux-writing`
- Updated `docs/sources.md` import log and `NOTICE.md` with the two imports; README restructured (full skills tree, skills table, design-to-pattern pipeline); `docs/curation-2026-11-02.md` records Round 6

### Added

- Added `skills/create-pull-request/` — `/create-pull-request` (authored in this repo): open and edit GitHub PRs with `gh` without shell-quoting accidents — never inline a markdown body in double quotes (backticks/`$()` execute, backslashes are eaten); write the body with `write_file` and pass `--body-file`, single-quote titles, and verify the rendered PR with `gh pr view --json title,body,url`. `metadata.version` 1.0.0; README tree and skills table updated
- Added `skills/brainstorming/`, `skills/writing-plans/`, `skills/systematic-debugging/`, `skills/test-driven-development/` and `skills/receiving-code-review/` — the remaining review/workflow skills from `obra/superpowers` @ `2ce8aa15` (MIT, `LICENSE` copied each, `metadata.version` 1.0.0): structured design questioning, spec-to-plan writing, four-phase root-cause debugging, red-green-refactor TDD, and review-feedback processing; cross-skill `superpowers:*` references re-routed to imported names or annotated as not imported, one `$(…)` snippet removed, dev artifacts/scripts not imported, reference docs included where relevant
- Updated `docs/sources.md` import log and `NOTICE.md` with the five imports; README tree and skills table extended; `docs/curation-2026-11-02.md` records Round 7

### Added

- Added `skills/code-review-and-quality/`, `skills/security-and-hardening/`, `skills/performance-optimization/`, `skills/frontend-ui-engineering/` and `skills/observability-and-instrumentation/` — from `addyosmani/agent-skills` @ `301b02b1` (MIT, `LICENSE` copied each, `metadata.version` 1.0.0): multi-axis review, vulnerability hardening, performance optimization, accessible UI engineering, and observability; the upstream shared checklists (`security/performance/accessibility/observability-checklist.md`) were copied into each referencing skill's `references/` and cross-links rewritten to local paths; upstream's own `test-driven-development` skipped (name clashes with the superpowers import)
- Updated `docs/sources.md` import log and `NOTICE.md` with the five imports; README tree and skills table extended; `docs/curation-2026-11-02.md` records Round 8

### Added

- Added `skills/better-ui/`, `skills/better-accessibility/`, `skills/better-colors/` and `skills/interface-review/` — UI polish/review skills from `jakubkrehel/skills` @ `60bf140` (MIT, `LICENSE` copied each, `metadata.version` 1.0.0) with their per-topic reference docs; vendor `agents/` subagent defs not imported; each carries the WordPress block-pattern handoff section
- Updated `docs/sources.md` import log and `NOTICE.md` with the four imports; README tree and skills table extended; `docs/curation-2026-11-02.md` records Round 9 (also notes `plugin87` and `sergekostenchuk` surveyed and skipped — their skills are thin wrappers over shared python-script kits)

### Added

- Added the DevOps lane: `skills/incident/`, `skills/runbook/`, `skills/observability-review/`, `skills/security-review/`, `skills/pipeline-review/`, `skills/release-readiness/` from `NotHarshhaa/devops-skills` @ `3605f94` (MIT, `LICENSE` copied each) — read-only incident investigation, runbooks, observability/security/CI-CD/release reviews (upstream `observability` renamed `observability-review`); plus `skills/git-workflow/`, `skills/alerting-oncall/` and `skills/kubernetes-ops/` (+ references/ and assets/) from `BagelHole/DevOps-Security-Agent-Skills` @ `0365f57` (MIT, `LICENSE` copied each; upstream `scripts/*.sh` not imported, sibling cross-links annotated) — all `metadata.version` 1.0.0
- Updated `docs/sources.md` import log and `NOTICE.md` with the nine imports; README tree and skills table extended; `docs/curation-2026-11-02.md` records Round 10

## [1.5.0] - 2026-11-02

### Changed

- Renamed the repository from `mistral-agents` to `mistral-toolbox` ("Mistral Toolbox") — on GitHub (`gh repo rename`, the old URL redirects) and in the local clone — so the name also covers future artifact types beyond agents and skills (MCP servers, plugins, hooks); updated the README title and install path, AGENTS.md, this changelog, and the `code-review` skill `metadata.source` (version bumped to 1.1.1) accordingly
- Updated the `code-review` skill copies carried by `imagewize/aludra`, `seed` and `koffie` to 1.1.1 with the new source, and pointed living references in other local repos (`mshin`, `ecotuin`, `winespring`, `aviendha`) at the new name

## [1.4.0] - 2026-09-13

### Added

**skills/code-review/ — Mistral Vibe code-review skill for WordPress projects:**
- Added `skills/code-review/SKILL.md`, an Agent Skill invoked as `/code-review` in Mistral Vibe
- Reviews a branch diff or GitHub PR (branch mode), or a block, pattern, template or path as it stands (audit mode)
- Detects the project type (plugin, theme, block theme, Sage, Bedrock), minimum PHP and WordPress, text domain and lint/test commands from the repository instead of hard-coding them
- Loads project-specific rules from `.agents/code-review.md` in the reviewed project, falling back to `.vibe/code-review.md`, then `AGENTS.md`
- WordPress checklist applied per project type: escaping, sanitization, nonces and capabilities, SQL, i18n, minimum versions, theme patterns, theme.json presets, blocks and committed build output, Sage, Bedrock
- Verification pass: every finding needs a failure scenario and a CONFIRMED/PLAUSIBLE label; the overall assessment follows from CONFIRMED items only
- Tool-use rules and a documented project allowlist so a review runs without approval prompts
- Adapted from the Aludra plugin's skill, which now uses this skill with Aludra's own rules file

**AGENTS.md — Repository Instructions for Coding Agents:**
- Added `AGENTS.md` with the repository's purpose, layout, conventions for Le Chat agents and Vibe skills, and commit and release rules
- Vibe loads it on top of its built-in system prompt; replaces `.vibe/prompts/vibe.md`

**agents/REVIEWER.md — Enhanced with Verification Discipline:**
- Added behavior rules: never skip checks, explicit failure listing, re-run after fixes
- Added verification discipline: try to disprove findings before reporting
- Added CONFIRMED/PLAUSIBLE labels for findings with failure scenarios
- Updated output format to include Target description and finding labels
- Clarified that findings without verifiable failure scenarios should be dropped

### Changed

**README.md — Covers Le Chat Agents and Vibe Skills:**
- Reframed the repository as Mistral Le Chat agent prompts and Mistral Vibe skills for WordPress development
- Split into a Le Chat Agents section (quick start, agents, WordPress context, frontend rules, example runs) and a Mistral Vibe Skills section (`/code-review`, install, project rules, allowlist)
- Added a note on using `AGENTS.md` for project instructions rather than `system_prompt_id`
- Updated the structure tree for `AGENTS.md`, `skills/` and the reviewer run's `FEEDBACK.md`
- Clarified REVIEWER.md as "Frontend Code Reviewer" for HTML/CSS output analysis

**.vibe/config.toml — Project Settings Only:**
- Removed `system_prompt_id = "vibe"`, which replaced Vibe's built-in system prompt with repository notes
- Removed the copy of user-level settings (models, providers, tool permissions) and a `skill_paths` entry pointing at a directory that does not exist
- Set `include_commit_signature = false` so Vibe does not ask for a `Co-Authored-By` trailer, per the repository's commit rules

**Repository metadata:**
- GitHub description updated to "Mistral Le Chat agent prompts and Mistral Vibe skills for WordPress development"; added topics `mistral-vibe`, `agent-skills`, `wordpress`

### Removed

- `.vibe/prompts/vibe.md` — repository notes moved to `AGENTS.md`

## [1.3.2] - 2026-04-11

### Changed

**agents/REVIEWER.md — Handoff Notes and Visual Completeness Refinements:**
- Updated Handoff Notes check: if handoff notes are absent entirely, agent now adds a Critical Failure ("Handoff notes missing — resubmit with component mapping included") and lists it first before all other findings — previously only marked as FAIL and halted
- Updated behavior rule to match: missing handoff notes trigger a listed Critical Failure rather than an immediate silent halt
- Added Visual Completeness clarification: a `div` with a background color or gradient used as an image placeholder is correct and expected — only `url()` references in CSS should be flagged as hardcoded background image violations

## [1.3.1] - 2026-04-11

### Added

**prompts/reviewer/ — First Reviewer Agent Example Run:**
- Added `prompts/reviewer/elayne-hero-block/` — first example run using `agents/REVIEWER.md` agent
  - `PROMPT.md` — raw HTML input (Elayne hero block) submitted to the REVIEWER agent for code review
  - `OUTPUT.md` — structured review report with critical failures, warnings, and passed checks
    - Critical failures: invalid `--wp--preset--border-radius--*` namespace and single-dash spacing variable references
    - Warnings: generic placeholder text and hardcoded background color in mockup
    - Verdict: FAIL — documents exactly the categories of errors the REVIEWER agent is designed to catch

### Changed

**README.md — Repository Structure and Example Runs:**
- Updated structure tree to include `prompts/reviewer/elayne-hero-block/` alongside existing `frontend-dev/` entry
- Updated Example Agent Runs table: added reviewer run row with FAIL verdict; made frontend-dev path more specific (`frontend-dev/elayne-hero-block/`)

## [1.3.0] - 2026-04-11

### Added

**agents/ — Dedicated Agent Directory:**
- Added `agents/` directory to house all agent prompt files (previously stored in root)
- Added `agents/REVIEWER.md` — new Code Review Agent specializing in WordPress FSE frontend code review
  - Runs a structured checklist: CSS variable integrity, layout rules, visual completeness, FSE/WordPress conventions
  - Flags critical failures with file location and precise fix guidance
  - Outputs a pass/fail report with categorized severity levels

### Changed

**Repository Structure — Agent Files Moved to `agents/`:**
- Moved `FRONTEND-DEV.md` from repo root to `agents/FRONTEND-DEV.md`
- Updated `README.md` quick start, structure tree, agent table, and adding-agents guide to reference `agents/` path
- Updated `.vibe/prompts/vibe.md` structure tree and workflow patterns to reference `agents/` directory

**prompts/ — Example Runs Reorganized by Agent:**
- Moved `prompts/elayne-hero-block/` → `prompts/frontend-dev/elayne-hero-block/`
- Example runs are now grouped under agent-named subdirectories (e.g., `prompts/frontend-dev/`) for scalability
- Updated `README.md` example runs table to reflect new path

## [1.2.0] - 2026-04-11

### Added

**prompts/ — Example Agent Runs:**
- Added `prompts/` directory to hold real agent run examples (prompt → output → canvas → feedback)
- Added `prompts/elayne-hero-block/` — first example run using FRONTEND-DEV.md agent
  - `PROMPT.md` — input prompt used for the run
  - `OUTPUT.md` — raw agent output
  - `canvas.html` — generated Elayne hero block (split layout, CSS Grid, browser mockup)
  - `FEEDBACK.md` — review notes covering two real bugs: spacing CSS variable dash bug and invalid border-radius namespace

**FRONTEND-DEV.md — Elayne critical rules:**
- Added rule: never use `--wp--preset--border-radius--*` — WordPress does not expose border radius as a `--wp--preset--` namespace; use theme-prefixed custom properties or hardcoded values instead

**README.md — Example Agent Runs section:**
- Added `Example Agent Runs` section documenting the `prompts/` directory purpose and structure
- Added table listing available example runs with agent and review status
- Updated Repository Structure tree to include `prompts/` with annotated contents

## [1.0.3] - 2025-06-26

### Added

**.vibe/prompts/vibe.md - Release Workflow Documentation:**
- Added Release Workflow section documenting branch management requirements
- Specified semantic versioning tag format (e.g., `v1.0.2`) without additional prefixes/suffixes
- Clarified tags must be created after merging changes into `main`, never on feature branches
- Required GitHub release creation with details after tagging
- Required CHANGELOG.md update before tagging

## [1.0.2] - 2025-06-26

### Changed

**FRONTEND-DEV.md - CSS Variable Validation:**
- Added critical rule: Must verify every `var(--...)` reference exactly matches a defined `:root` variable including all dashes before HTML output
- Added critical rule: `--wp--preset--` spacing and font-size Variables must be referenced with exact name matching including all dashes (e.g., `var(--wp--preset--spacing--40)` not `var(--wp--preset--spacing-40)`)

## [1.0.1] - 2025-06-25

### Changed

**README.md - Repository Rebranding:**
- Rebranded from WordPress/Imagewize-specific to general-purpose agent library
- Added origin story clarifying Imagewize roots while emphasizing adaptability
- Updated title from "mistral-agents" to "Mistral Agents"

**README.md - Structure & Content:**
- **Added**: Quick Start section with step-by-step setup instructions
- **Removed**: Configuration section (redundant with Quick Start)
- **Renamed**: "Imagewize Projects" → "WordPress Context (Optional)" to make it optional reading
- **Renamed**: "Adding New Agent Prompts" → "Adding Your Own Agents" with enhanced guidance
- **Renamed**: "Critical Rules (All Agents)" → "Universal Critical Rules" for broader applicability
- **Restructured**: Available Agents as a clear table with role, focus, and audience columns
- **Restructured**: WordPress project table simplified (removed Target Audience column)
- **Updated**: Contributing section to explicitly welcome non-WordPress contributions
- **Updated**: Resources section - removed internal theme directory links
- **Updated**: Planned Agents from checklist format to list format
- **Updated**: Footer from "Maintained by Imagewize for internal" to "Originally created by Imagewize; now maintained for the Mistral Le Chat community"

## [1.0.0] - 2025-04-11

### Added

**Repository Structure:**
- Created `mistral-agents` repository for Mistral Le Chat agent prompts
- Added `.vibe/config.toml` for optional Vibe CLI configuration
- Added `.vibe/prompts/` directory for prompt files
- Added `CHANGELOG.md` following Keep a Changelog format

**Frontend Developer Agent:**
- Added `FRONTEND-DEV.md` - Senior Frontend Developer agent prompt
- Specialized for WordPress theme development (HTML/CSS, page templates, block patterns)
- Covers three Imagewize projects: imagewize.com, Nynaeve, Elayne
- Includes critical rules for production-ready code output
- Defines workflow: full page build → component extraction → developer handoff notes

**Repository Documentation:**
- Added `.vibe/prompts/vibe.md` with comprehensive repository-level prompt details
- Documents repository purpose, structure, and conventions
- Describes Imagewize project context (imagewize.com, Nynaeve, Elayne)
- Outlines critical rules, handoff notes requirements, and workflow patterns

**Repository Documentation:**
- Added `README.md` with detailed repository documentation
- Available Agents section listing FRONTEND-DEV.md
- Imagewize project context table with type, audience, and tech stack
- Agent naming conventions and quality guidelines
- Usage instructions for Vibe CLI
- Contributing guidelines and future enhancements list

---

*This is the first tracked release of the vibe-agents repository.*
