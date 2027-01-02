---
name: html-to-block-theme
description: "Convert an HTML/CSS/JS design into a WordPress block theme (FSE). Use when converting a static design, landing page or classic theme to blocks, rebuilding an existing live site you may rebuild, scaffolding a block theme, or turning HTML sections into patterns and templates. Covers theme.json v3 from design tokens, patterns, Interactivity API, Block Bindings and WooCommerce."
user-invocable: true
license: MIT
metadata:
  version: "1.25.0"
  source: "github.com/siddik-web/wp-block-theme-converter @ 0347e8237f0d68a05abf3715d7cd8e271d23598f (MIT, LICENSE copied alongside; references/ included, upstream commands/ templates/ scripts/ not imported; scripts/ and assets/ here are our own)"
---

# HTML to Block Theme

Convert HTML/CSS/JavaScript projects into production-ready WordPress Block Themes with Full Site Editing (FSE) support, theme.json schema v3, block patterns, templates, and WooCommerce compatibility.

---

## Principles

These apply to every file you generate. For a one-line fix, use judgment.

1. **Think before coding.** State your assumptions. When the source allows two readings (`core/cover` or a
   `core/group` with a background image?), ask; don't generate 50 files on a guess. Push back on what makes a
   poor theme, and name the WordPress way.
2. **Simplicity first.** Build only what was asked: no "just in case" patterns, dark mode, WooCommerce or theme
   options, no abstraction used once. Prefer theme.json over CSS. Prefer core blocks in **Mode A**; in **Mode B**
   an `aludra/*` block comes first (step 1). A theme never registers blocks (WordPress.org forbids it): a custom
   block goes in a plugin, on the Imagewize stack in Aludra (`~/code/aludra`), and only when nothing else fits.
3. **Surgical changes.** In an existing theme, change only what the request needs, match its style, and mention
   other problems without fixing them. Remove only what your own change made unused.
4. **Goal-driven.** Set success criteria you can check before you write code, and loop until they pass.

---

## Core Workflow

For ANY conversion request (whether triggered by slash command or natural language):

### Step 1: Think — Capture & Clarify

Gather these inputs (ask only if not provided):

- Theme identity (name, slug, author, description)
- Source project type (landing page, blog, eCommerce, portfolio, SaaS)
- HTML files to convert. **Is the source a live site?** Read `references/live-site.md` first: confirm that it may be
  rebuilt, save its pages with `html-page-review/save-site.mjs`, and convert the saved files. **Is it a Figma `.fig` file?**
  Read `references/figma.md` first
- Design tokens (colors, fonts, spacing)
- Build system preference (Vite 6 default, or wp-scripts, or none)
- WooCommerce support (yes/no)
- Local WordPress to preview on (default on macOS: Laravel Valet via `wp valet new <site>` for client sites that move to shared hosting; DDEV in Docker on Windows, Linux or without Valet; Trellis/Bedrock VM for pro sites — see `references/local-environment.md`)
- Base theme: from scratch, or a fork of a starter theme (e.g. Aviendha — must be fully renamed for the client, see `references/forking-a-starter-theme.md`)

**Pick exactly one build mode and say which in your first reply. Never mix them.**

| | Mode A — standalone conversion | Mode B — Aviendha fork + Aludra blocks |
|---|---|---|
| Use when | The prompt asks to convert the HTML into a self-contained theme, or names no starter theme or block plugin | The prompt names Aviendha, Aludra or `aludra/*` blocks, or the base theme is an Aviendha fork |
| Content built from | Core blocks, patterns, block styles in theme.json | `aludra/*` blocks first; core blocks for what no Aludra block covers, or where nothing of the block's look would be left |
| Section styling | theme.json first, then small per-section CSS | The source's design rules ported onto the blocks: variations, then theme.json (`styles.elements`, `styles.blocks["aludra/…"]`), then one design-layer CSS block. The palette alone leaves the starter's look |
| Theme folder | The folder the prompt names | The folder the prompt names (not a generic `theme/`) |
| Read | `references/methodology.md`, `references/block-conversion-map.md` | `references/forking-a-starter-theme.md`, then `references/composing-with-aludra.md` |

In both modes, read `references/mobile-navigation.md` for any page with a header nav.

In Mode B, hand-building a section from `core/group` + class names + CSS when an Aludra block
fits is a failure, even when every check passes. There are two reasons to use core blocks: no Aludra block
fits (a gap), or the design overrides the block's frame, heading style **and** grid, so that only an empty
wrapper is left (the exception, see "Aludra block or core blocks?" in
`references/composing-with-aludra.md`). List both in the report with the reason. Don't hide them.

So is a Mode B page that has the client's colours but the starter's look (pill buttons, shadows,
dark default sections, the starter's header). Port the design layer
(`references/composing-with-aludra.md`, step 4) and compare screenshots of the source and the
site before reporting (step 5).

**Before proceeding, explicitly state:**

- What you're assuming (e.g., "I'm assuming you want GPL-2.0-or-later licensing since you mentioned WordPress.org submission")
- What you're NOT doing (e.g., "I won't scaffold WooCommerce support since you didn't mention eCommerce")
- Any ambiguities you need resolved (e.g., "Your hero uses a video background — should this be a `core/cover` with video or a custom pattern with a `<video>` tag?")

For default values when user is silent, use the table in `references/defaults.md`.

### Step 2: Plan — Define Success Criteria

Before writing any code, produce a **Conversion Plan** that maps:

- Each source HTML file → WordPress template
- Each repeating section → block pattern
- Header/footer → template parts
- Interactive components → JS strategy (Interactivity API preferred, classic enqueue for complex libs — read `references/modern-blocks.md`)
- Design tokens → theme.json structure
- Dynamic data needs → Block Bindings API candidates

**Also state the success criteria for this conversion:** the checks in step 5, plus the project's own (which pages
must match the source, which interactions must work).

Show this plan to the user. Get confirmation before generating files, unless the user said "just build it".

### Step 3: Execute — 10-Phase Methodology

Follow the phases documented in `references/methodology.md`. **Generate only what the project needs:**

1. **Audit & Extract** — parse source, identify reusable components
2. **theme.json** — generate schema v3 with full settings + styles (incl. Section Styles, dimensions, position)
3. **Templates & Parts** — convert HTML pages to FSE block markup
4. **Block Patterns** — register sections as reusable patterns
5. **Block Styles & Variations** — register custom variants via theme.json + PHP
6. **JavaScript Integration** — Interactivity API for interactive patterns; `wp_enqueue_script()` only for complex libs. Read `references/modern-blocks.md` FIRST.
7. **functions.php & inc/** — bootstrap files following WP Coding Standards
8. **Accessibility & Performance** — WCAG 2.1 AA + Core Web Vitals + per-block CSS loading + font preloading
9. **i18n** — translation-ready strings everywhere
10. **README & Docs** — WordPress.org-format readme.txt

Port every design token by value, never by name: colours, spacing and font sizes. In both modes, start
from `html-page-review/design-tokens.mjs <prototype>`, which prints the prototype's `:root` tokens as proposed
`theme.json` settings, and check the result with `design-tokens.mjs <prototype> <live>`, which lists every token
whose name means another value on the site. A source that
already uses `--wp--preset--*` names can mean another value by the same slug than the theme does,
a numbered spacing slug the theme does not define gets WordPress's default value, and fluid type
turns a fixed font size into a range. Write the colour mapping at the top of the design layer,
define the source's spacing slugs with its values, turn fluid type and core's default font sizes off for fixed sizes (`fluid: false`,
`defaultFontSizes: false`), remove the block gap between sections that touch in the source, and compare
the values WordPress serves with the source's `:root` (`references/composing-with-aludra.md`,
steps 3 and 5). End the conversion by writing your report to `conversion-report.md`
in the project root, as well as in your reply.

### Step 4: Output Files

Use the file structure documented in `references/file-structure.md`. Output every file with a clear header:

```
=== FILE: {{theme-slug}}/path/to/file.ext ===
<content>
```

For large projects (10+ HTML pages or WooCommerce themes), split delivery across 3 turns using `references/multi-turn-strategy.md`.

**Surgical precision for existing themes:** If modifying an existing theme, output ONLY the changed files. Include a diff summary showing exactly what changed and why.

### Step 5: Verify — Post-Generation

**If no local WordPress exists yet, set one up before verifying** — see `references/local-environment.md`. Default for client sites that will move to shared hosting on macOS: `wp valet new <site-name>` (Laravel Valet, served at `http://<site-name>.test`); on Windows, Linux or a machine without Valet use DDEV (Option C, run commands as `ddev wp …`). For pro/managed sites with a Trellis production deploy (like imagewize.com): a Trellis/Bedrock VM. Then copy the theme into the site's `wp-content/themes/` (Valet) or `site/web/app/themes/` (Trellis), run `wp theme activate <slug>`, and point the checks below at the local URL.

**Match the source, in this order.** Read `references/matching-the-source.md` before the first check. It
has the commands and says how to read the output.

1. **Parity gate:** `html-page-review/parity.mjs` on the source and the live site, and fix what is wrong,
   before the first sentinel run.
2. **Sentinel**, as described below.
3. **Editor gate**, after sentinel passes: `editor-css.mjs`, then `editor-parity.mjs` per template.
4. **Styles check**: `html-page-review/styles-reach.php`, then `styles-reach.mjs`. A colour the client changes in
   Site Editor > Styles must reach the page.
5. **Handover**, the default when there is a local site: the homepage becomes a page and its photos go into the media
   library. A "self-contained" theme needs no plugins; it gets this handover too. `references/client-editing.md` has the steps; run the parity gate again after it.
6. **Design pass**, after the conversion is reported: a compare round without edits, the user picks the numbers, then an apply round that
   ends with a fresh `parity.mjs` run on both pages.

A layout value you did not measure after the last edit is "expected", not a fact.

**Validate before reporting.** Run plain single commands:

```bash
npx phpcs --standard=WordPress-Extra .
```

**With a `patterns/` directory and `@imwz/wp-pattern-sentinel` in `package.json` (every Aviendha fork): run
`npm run validate`, and on the Imagewize stack the `--trellis` form against the demo VM — once per batch of
pattern or part edits.** `wp pattern validate` only runs PHP's `parse_blocks()`, never the JavaScript `save()`,
so only a browser check catches what the editor will reject. Exact commands:
`references/forking-a-starter-theme.md`.

Do not report success until every check below passes; if one fails, go back to the phase that caused it.

- `theme-rules/scripts/theme_rules.py <theme> --audit --strict` exits 0: no reserved slugs, unnamed groups, anchor and id
  mismatches, presets written out as values, or blocks in the theme. In a fork add `--changed <fork commit>`.
- `phpcs` exits 0, and `theme.json` validates against `https://schemas.wp.org/trunk/theme.json`.
- The theme activates with `WP_DEBUG` on and `debug.log` stays clean; no console errors in the browser.
- The front page matches the source (parity gate), and the editor has the front end's layout
  (`editor-parity.mjs` per template: only placeholders and form shortcodes differ).
- Every template shows in the Site Editor and every pattern in the inserter, under its category.
- Lighthouse accessibility is 90 or higher.
- Mode B: every `aludra/*` block name exists in `~/code/aludra/blocks/`. Report the section-to-block map with
  the reason per section, the gaps, the exceptions and the CSS lines per section.

Report the checks with their results, installation and post-install steps (activate, set the front page, required
plugins), build commands, and a **Decisions Made** list of every assumption. For a problem the user reports, use
`references/troubleshooting.md`.

---

## Rules

The full list is `references/quality-rules.md`; read it on every task. The ones most often broken:

- Saved block markup must match its block comment. Copy the `style=""` a block saves from its attributes; never
  add a declaration no attribute produces, and never delete one. A stripped style does not always raise an
  error: the editor can fall back to an old form of the block and drop a setting on the next save.
- A section's `id` from the source goes in two places: `"anchor":"services"` in the block comment and
  `id="services"` on the element.
- Every `core/group` has a name: `"metadata":{"name":"Opening hours"}`. It is what the client sees in List View.
- Content photos end up in the media library and page text in pages, not in the theme: the handover in step 5.
- No `<style>`, `<script>` or inline JavaScript in templates, parts or patterns.
- Colours, spacing and font sizes come from theme.json presets. Set `useRootPaddingAwareAlignments: true`.
- Translate every user-facing string and escape all output (`esc_html__()`, not `esc_html( __() )`).
- Simple interactions use the Interactivity API, not Alpine.js. Use logical CSS properties
  (`margin-inline-start`) so RTL works.
- The root `style.css` holds only the theme header. Pass the front-end stylesheet to `add_editor_style()`; never
  copy its rules into `editor.css`. Per-block CSS goes through `wp_enqueue_block_style()`.
- Register pattern categories with `register_block_pattern_category()`, or the patterns do not show.
- Don't mix a classic theme's PHP templates with block templates.
- Section styles (`styles.blocks.*.variations`) need WordPress 6.6: set `Requires at least` to match. Check the
  current WordPress release before you write "Tested up to".
- Ship a `screenshot.png`, and theme photos in several sizes: files in `assets/img/` get no `srcset` from
  WordPress (`assets/theme-images/images.php`, `scripts/theme-image-sizes.sh`,
  `references/asset-optimization.md`).

---

## Reference Files

Read these on-demand based on the task:

| File | When to Read |
|------|-------------|
| `references/defaults.md` | Every conversion (default values) |
| `references/methodology.md` | Full conversions (10-phase process) |
| `references/modern-blocks.md` | **Any JS/interactivity work.** Interactivity API, Block Bindings, per-block CSS, Section Styles, dark mode, RTL. Before Phase 6 |
| `references/file-structure.md` | Full conversions (directory layout) |
| `references/block-conversion-map.md` | Converting HTML → block markup. During Phase 3-4 |
| `references/mobile-navigation.md` | Header navigation: a basic no-JS hamburger in the HTML prototype, the options (collapse, always, never; icon; 1024px breakpoint), the 375/800/1280px check, and the `overlayMenu` mapping. Any page with a header nav, before and after conversion |
| `references/theme-json-schema.md` | Generating theme.json (v3 schema + examples). During Phase 2 |
| `references/quality-rules.md` | Every task (do's and don'ts) |
| `references/multi-turn-strategy.md` | Large projects (10+ pages) |
| `references/woocommerce.md` | WooCommerce themes |
| `references/matching-the-source.md` | Comparing the built theme with its source: screenshots, hover states, the parity and editor gates, the design pass. Step 5, and every design pass on a finished theme |
| `references/client-editing.md` | Group names, the handover (homepage as a page, photos in the media library) and the Styles check. While writing markup, and when the theme matches its source |
| `references/validation-checklist.md` | Post-generation verification. After all files |
| `references/local-environment.md` | Setting up a local WordPress (Valet, Trellis/Bedrock VM or DDEV) to preview and verify the theme. Before Step 5 verification |
| `references/forking-a-starter-theme.md` | Forking a starter theme (Aviendha) for a client: complete copy, rename all identifiers, keep lineage docs but rewrite the instruction files (`CLAUDE.md` stubbed to import `AGENTS.md`, `AGENTS.md`/`.agents/` rewritten — the fork script fails while they still name the starter), validate patterns with the wp-pattern-sentinel harness from the fork's own `package.json`, activate on the local site. When a base/starter theme is given |
| `references/block-serialization-gotchas.md` | Markup forms the browser sentinel rejects: deprecated `fontSize` attribute, `clamp()` spacing with spaces, `aria-label` on groups, navigation labels, `sed` vs `var:preset|` — wrong form, right form, sentinel symptom. Whenever writing or editing `patterns/` or `parts/` |
| `references/composing-with-aludra.md` | Mode B: pick `aludra/*` blocks per section, copy markup from Aludra's own patterns, map the palette to the slugs the blocks read, check block names, report gaps. Mode B, before writing any pattern |
| `references/secondary-pages.md` | About, services, contact and other pages after the homepage, composed from its sections without a prototype per page; blog index, archive, single post, search and 404. When the homepage theme is done, or the user asks for more pages or a blog |
| `references/custom-blocks.md` | Custom block development (block.json schema, edit.js patterns, render.php, deprecations) — **only** when no core block, pattern, block style, or existing plugin block (e.g. Aludra's) fits; the block goes in a plugin, never in the theme. Last resort, explicit user request |
| `references/content-migration.md` | Classic-to-block conversion, WP-CLI commands, ACF bindings, CPT templates, page builder migration. When migrating existing WordPress content |
| `references/asset-optimization.md` | Fonts (subsetting, preload, self-hosting), images (WebP, lazy load, LCP), per-block CSS, JS deferral, Core Web Vitals. During Phase 8 (Performance) |
| `references/plugin-compatibility.md` | Plugin detection, CSS conflict resolution, plugin-specific hooks, caching compat. When the site uses third-party plugins the theme must support |
| `references/interactivity-api-advanced.md` | Shared store, server hydration, pagination, optimistic UI, ARIA live regions, focus traps, async actions, testing. When Interactivity API work is complex (shared state, async fetch, focus management) |
| `references/accessibility.md` | Skip links, semantic HTML, color contrast, focus management, ARIA patterns, forms, motion, dark mode, screen reader testing. During Phase 8 (Accessibility) or when a11y question arises |
| `references/ci-cd.md` | GitHub Actions workflows, PHPCS config, ESLint/Stylelint config, Theme Check, accessibility scan, SSH deployment. When user asks about CI/CD, automated testing, or deployment pipelines |
| `references/backward-compatibility.md` | Feature availability by WP version, conditional feature loading, PHP compatibility, version strategy. When `Requires at least` is below 6.5 or user asks about older WP support |
| `references/e2e-testing.md` | Playwright setup, block render tests, visual regression, a11y scans, CI integration. When user asks about automated browser tests or visual regression |
| `references/i18n.md` | All i18n functions, plural forms, context strings, JS translations, .pot generation, RTL. During Phase 9 (i18n) or when multilingual questions arise |
| `references/troubleshooting.md` | Symptom→cause→fix for all common FSE/block-theme failures; WP-CLI cheat sheet; environment checklist. When user reports a problem with a generated theme; always cross-link from Step 5 |
| `references/page-builder-migration.md` | Elementor, Divi, WPBakery, Beaver Builder migration playbooks; element→block mapping tables; 9-step general workflow. When the source site uses a page builder |

Of the upstream project only `references/` is imported: no `commands/`, `templates/` or `examples/`. Generate
starter files from `references/file-structure.md` and `references/methodology.md`.
