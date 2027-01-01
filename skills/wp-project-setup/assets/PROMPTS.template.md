# Prompts

Every prompt used in this demo, in the order they ran, with the agent, the outcome and the commit.
Copy a prompt as-is to repeat a run, or adapt it for a new client. The approach follows
[`architect-demo/PROMPTS.md`](https://github.com/imagewize/architect-demo/blob/main/PROMPTS.md).

When a stage completes, update its row in the table below (Outcome and Commit) and its `Result:`
line in the same session: this file is the record of what has actually run, and a row left at
"Not run yet" after the work landed misleads the next reader.

The Outcome of stage 1 always starts with the design that was chosen, in this form (semicolons, no
`|`, which would split the table cell):
`Design: <system or anchor>; Fonts: <heading font> + <body font>; Hero: <image or not, text position>`.
The set-up of a later project reads it, so that the next site does not get the same design.

Each run starts a fresh session in this folder with the agent named in its step, in Mistral Vibe
or in Claude Code with the windfinder plugin; every step shows the exact command for both, then
the prompt to paste. The model notes name Vibe models; in Claude Code any current Claude model can
look at screenshots.

```bash
cd {{PROJECT_DIR}}
vibe --agent <agent>                  # Mistral Vibe
# claude --agent windfinder:<agent>   # Claude Code: run this line instead
```

| # | Step | Agent | Outcome | Commit |
|---|------|-------|---------|--------|
| 0 | Setup: folder, images, local site, plugins | `wp-frontend-builder` with `wp-project-setup` | {{SETUP_OUTCOME}} | – |
| 1 | Build from brief | `wp-frontend-builder` | Not run yet | – |
| 2 | Review the built page | `ux-designer` | Not run yet | – |
| 3 | Apply review notes | `wp-frontend-builder` | Not run yet | – |
| 4 | Convert to a block theme ({{MODE_LABEL}}) | `wp-frontend-builder` | Not run yet | – |
| 5 | Design pass against `index.html` | `wp-frontend-builder` | Not run yet | – |
| 6 | Secondary pages: {{PAGES}} | `wp-frontend-builder` | Not run yet | – |
| 7 | Blog and other templates | `wp-frontend-builder` | Not run yet | – |
| 8 | Speed check | `wp-frontend-builder` | Not run yet | – |

## 0. Setup

Done with the `wp-project-setup` skill. The verbatim prompt that started this project is in
[INITIAL-PROMPT.md](INITIAL-PROMPT.md), kept from the first commit. To repeat the setup by hand:

**Images.** {{IMAGE_INSTRUCTIONS}}
Use only downloaded files, never made-up stock URLs: the agent invents photo IDs, which give broken
images, and the theme needs local files anyway. Keep Unsplash's own download names: the follow-up
run reads the photographer and photo ID from them. After adding the photos, start a fresh session
and paste:

```
Load wp-project-setup. Photos added to images/: fill in CREDITS.md, fit prompt 1 to the photos and commit.
```

It resizes the photos, writes one `images/CREDITS.md` row per photo and fits prompt 1 to them.

**Or let the agent search.** It looks on [Unsplash](https://unsplash.com/) for mood photos and on
[Openverse](https://openverse.org/) for real places, makes a numbered contact sheet and downloads only
the chosen photos. Openverse needs no key. For Unsplash, put the Access Key of a free
[Unsplash app](https://unsplash.com/oauth/applications) in `{{PROJECT_DIR}}/.env` yourself, as
`UNSPLASH_ACCESS_KEY=<key>`, never in a prompt; `.env` is already in `.gitignore`. Then start a
fresh session and paste this instead:

```
Load wp-project-setup and run step 7. No photos yet. Yes, search for the photos listed in images/CREDITS.md with scripts/fetch-photos.mjs, choose from the contact sheet by eye, download only those, fill in the credits, fit prompt 1 to the photos and commit.
```

To choose yourself, add "show me the contact sheet and wait for my numbers". Look at the result before
stage 1.

**Local site.** {{ENV_LABEL}}{{SITE_PLUGINS}}:

```bash
{{SITE_COMMANDS}}
```

{{ENV_NOTE}}

<!-- MODE B START -->
**Starter and plugin.** In `~/code/aludra`, run `npm run build --workspaces --if-present` if the
build looks stale. In `~/code/aviendha`, delete any `sentinel-*.log.json` files and check that
`git status` is clean.
<!-- MODE B END -->

## 1. Build from brief

Agent: `wp-frontend-builder`

**Model:** Mistral Large 4, or another model whose `[[models]]` entry in `~/.vibe/config.toml` has
`supports_images = true`, so the agent can look at its own screenshots. A text-only model such as
GLM 5.3 checks the page by measuring, not by looking; then look at the result yourself, or let
stage 2 do it.

```bash
cd {{PROJECT_DIR}}
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Then paste this prompt:

```
Read AGENTS.md in this folder first: paths, the section rhythm budget and the tooling guardrails apply to every run in this project.

Build the {{PAGE}} for {{WHAT_FOR}} as one self-contained index.html with embedded CSS.

Brief:
{{BRIEF_BULLETS}}
"(assumed)" marks a fact that the client has not confirmed. Use the fact, but never put the mark on the page.

{{PAGE_RULE}} Sections: {{SECTIONS}}.

{{VISUALS_RULE}}

Minimal questions: state your assumptions at the top of your reply, then build.

Design: load design-system-library and check the {{DESIGN_CATEGORIES}} categories for a fitting system; adapt it, never copy a brand. If none fits, load frontend-design and pick one anchor. {{FONT_AND_COLOUR_RULE}} {{AVOID_RULE}} Lock the tokens as --wp--preset--* custom properties. One <section> per future block pattern, marked with HTML comments. Mobile-first, accessible. Under 1024px the links collapse behind a menu button; the button (two lines, three lines or the word Menu), its place and the open menu follow this design, not a standard hamburger. Run the no-ai-design-slop gate before you hand off.

Checks before you report done: measure the page with html-page-review/measure.mjs at 1440 and 390 — every section boundary stays inside the rhythm budget in AGENTS.md (the two adjoining paddings together ≤ 112px at 1440, ≤ 64px at 390), one padding layer per section. A spacing value you did not measure is "expected", not a fact: report the numbers.

When done, update stage 1 in PROMPTS.md: its Result line, and its Outcome cell starting with "Design: <system or anchor>; Fonts: <heading font> + <body font>; Hero: <image or not, text position>" (semicolons, no | character).
```

Why it is written this way:
- **A concrete brief:** a name, an audience and the main actions keep the copy specific.
- **The kind of page named:** a homepage serves several goals, a landing page one. Without the rule the
  agent narrows a homepage to one conversion goal.
- **References with what to take from each:** a URL alone gives the agent nothing to work with
  when the site cannot be fetched, and naming the traits keeps it from copying the site.
- **Local images only:** no broken or made-up URLs, no `url()` backgrounds for the Cover block to
  untangle, and the same files go into the theme.
- **Recent designs named:** without the names, the agent falls back on the same fonts and hero every
  time. The starter theme and block plugin are shared between projects on purpose.
- **Measured spacing:** sections that pad themselves at the top of the scale are the
  most-expensive fix in review. The budget is checked with `measure.mjs`, not by eye, and lives in
  the project `AGENTS.md` so later stages inherit the same numbers.

Result: _not run yet._

## 2. Review the built page

Agent: `ux-designer`, with the `html-page-review` skill. It writes numbered notes to `REVIEW.md`
and does not edit the page.

**Model:** this stage is a look, so it needs image support: Mistral Large 4 or another model with
`supports_images = true` (switch with `/model` if the session runs a text-only model), then paste
the prompt. Vibe asks to read `probe.html` and `frame.html` from the toolbox, outside this folder:
"Allow for remainder of this session" is fine (Claude Code asks the same; allow it). A good run measures with the probe and takes one
screenshot per width through `frame.html`, and reports "Visual pass: done". "Not done" means the
model could not see the screenshots: switch model and run it again. If it calls Chrome with
`--window-size=390` directly, stop it.

```bash
cd {{PROJECT_DIR}}
vibe --agent ux-designer                  # Mistral Vibe
# claude --agent windfinder:ux-designer   # Claude Code: run this line instead
```

Then paste this prompt:

```
Load html-page-review and review index.html against the brief in README.md.
```

Reviewing a page that needs a login (wp-admin, a staging site behind SSO)? Load `real-browser-control`
(from the [gleeman](https://github.com/imagewize/gleeman) toolbox) and run the review through the
user's real Chrome instead — see the "Real-browser reviews" note in `html-page-review`.

Result: _not run yet._

## 3. Apply review notes

Agent: `wp-frontend-builder`. Keep each run to a few notes, then compare and commit.

**Model:** the model with image support from stage 1, so it can check the edits by eye: ask for
screenshots at 390 and 1440px through `html-page-review/frame.html` at the end of the session.

```bash
cd {{PROJECT_DIR}}
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Then paste this prompt:

```
Read index.html and REVIEW.md. Apply review notes 1–3 to index.html. Don't edit REVIEW.md. When done, list per note what you changed.
```

```bash
git diff                                  # compare with the last version
git commit -am "design: <what changed>"   # keep this run
git restore index.html                    # throw this run away
```

Result: _not run yet._

<!-- MODE B START -->
## 4. Convert on Aviendha + Aludra

Agent: `wp-frontend-builder`, with `html-to-block-theme`.

**Model:** Mistral Large 4: a full conversion needs its 1M context, and its image support lets it
compare the screenshots of `index.html` and the site section by section. Ask for that comparison
before you accept the report. On a text-only model, "what still differs" comes from measurements
only, however confident the report sounds: switch with `/model` for the comparison.

Run it on a branch:

```bash
cd {{PROJECT_DIR}}
git switch -c feat/block-theme
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Then paste this prompt:

```
Load html-to-block-theme and work in Mode B (Aviendha fork + Aludra blocks). Read references/forking-a-starter-theme.md, references/composing-with-aludra.md and references/mobile-navigation.md before writing any file.

Create theme-{{THEME_SLUG}}/ in this repository as a fork of ~/code/aviendha for {{NAME}} and build the homepage from aludra/* blocks, one pattern per section. Before you write a pattern, give a table with one row per section: Aludra block or core blocks, the pattern you copy, and a one-line reason:
- Fork: run html-to-block-theme/scripts/fork-theme.mjs with --name="{{NAME}}" and --slug={{THEME_SLUG}}, as the reference describes; it copies, renames and checks. Lineage docs keep naming Aviendha; version 1.0.0. Add sentinel-*.log.json to .gitignore. Run npm and sentinel only inside theme-{{THEME_SLUG}}/, never inside ~/code/aviendha.
- Palette: give theme.json only the colour slugs the Aludra blocks read (list them with the grep in composing-with-aludra.md), each with a value taken from index.html's :root (node <html-page-review folder>/design-tokens.mjs file://{{PROJECT_DIR}}/index.html prints them as presets). Report the mapping, and check it on the live site with design-tokens.mjs <prototype> <live> and one --map per deliberate rename.
- Fonts: bundle the fonts from index.html as woff2 in theme-{{THEME_SLUG}}/assets/fonts/ and register them with theme.json fontFace.
- patterns/section-<name>.php: one pattern per <section> of index.html, copy verbatim, so that stage 6 can reuse them. patterns/homepage.php holds only the wp:pattern references, in order. Scope design-layer rules to .{{THEME_SLUG}}-sections on the sections' parent, never to a front-page class. For every section, check the block in ~/code/aludra/docs/catalog.md, copy its markup from the named pattern in ~/code/aludra/patterns/ or patterns-dev/ and change only the content:
{{SECTION_BLOCK_MAP}}
  Do not hand-build a section with core/group + CSS when an aludra block fits. Use core blocks only when none fits (a gap), or when the design overrides the block's frame, heading style and grid all three (the exception in composing-with-aludra.md). When one missing option causes most of a section's CSS, keep the block and name the option in the report; do not change Aludra.
  Inline SVG drawings go in aludra/svg with "file" pointing at theme-{{THEME_SLUG}}/assets/svg/<name>.svg and a "label" when the drawing carries meaning, never in a core/html block (it loses its content in the editor since WordPress 7.1).
- Copy the images from images/ into theme-{{THEME_SLUG}}/assets/img/ and reference them with get_theme_file_uri(). Then copy assets/theme-images/images.php from the html-to-block-theme skill folder to theme-{{THEME_SLUG}}/inc/images.php, require it from functions.php, set its @package, and run the skill's scripts/theme-image-sizes.sh on theme-{{THEME_SLUG}}/assets/img. Commit the 800/ and 1200/ copies. Without this a phone downloads the 1600px files.
- Point the front page template at the pattern.
- Design layer, in this order: block style variations first, then theme.json (radius, shadows, buttons, headings, links, eyebrows), then header and footer parts rebuilt from index.html (header navigation overlayMenu mobile, footer navigation never; no WooCommerce mini-cart or account blocks, no "Start a project" button), and only then the remaining gaps in one block at the end of style.css headed "/* {{NAME}} design layer */", one comment per rule naming the section. Set blogname to "{{NAME}}" with wp option update.
- Site: {{SITE_DIR}} ({{ENV_LABEL}}{{SITE_PLUGINS}}). Symlink theme-{{THEME_SLUG}}/ to wp-content/themes/{{THEME_SLUG}} and activate it. Use --path="{{SITE_DIR_ABS}}", never ~ after =.
- README.md and readme.txt in the theme state which plugins must be installed; add the dismissible admin notice from ~/code/winespring/inc/plugin-recommendations.php.
- AGENTS.md and CHANGELOG.md for the fork are written on creation (the docs-trio conventions in elayne-pattern-generator/references/child-theme-docs.md): the fork is an independent theme, not a child theme, so it needs its own contract and changelog, not Aviendha's. Patterns keep this repo's section rhythm budget, measured against the spacing scale the fork's theme.json defines.
- Parity gate before the first sentinel run: measure index.html (file://) and the live site with html-page-review/measure.mjs at 1440 and 390 — content width, section padding sums, side margins, element boxes — list the differences as numbered notes, fix every note in one pass, and only then start the sentinel. Sentinel never runs while known differences are unfixed.
- Editor gate, after sentinel passes: html-page-review/editor-css.mjs theme-{{THEME_SLUG}}/ lists CSS that never matches in the editor; fix each rule that is not meant for the front end only. Then html-page-review/editor-parity.mjs {{SITE_URL}}/ --template {{THEME_SLUG}}//front-page, with WP_USER and WP_PASS set. Every section has the front end's layout in the Site Editor; only form shortcodes and placeholders may differ. A fault inside an Aludra block is reported for Aludra, not worked around in the theme.
- Checks, one command per call: php -l every PHP file; composer install and vendor/bin/phpcs --standard=phpcs.xml . in theme-{{THEME_SLUG}}/; sentinel with --url {{SITE_URL}} --user admin --pass admin as one background run over patterns/ parts/ per batch of changes, never after every single edit — collect all findings (sentinel, phpcs, review notes) first, fix them in one pass, run once, and read the whole result before the next run (forking-a-starter-theme.md step 5); the aviendha grep; the aludra block-name check; the rendered front page containing a wp-block-aludra-* wrapper for every block used; screenshots of index.html and the site at 1440px and 390px, compared section by section (390px through html-page-review/frame.html, which shows the page in an iframe at the exact width; never --window-size=390, headless Chrome on macOS stops at 500px). Confirm git -C ~/code/aviendha status shows nothing new.
- Report: the section-to-block table (block or core blocks, source pattern copied, style variation, reason), the gaps and exceptions, block options that are missing, the palette mapping, the design-layer line count in total and per section, and per section what still differs from index.html.
```

Why it is written this way:
- **Mode B named up front:** without it the agent slides into a core-block conversion
  (architect-demo run 11).
- **A table before building:** the choice between a block and core blocks is cheap to correct in a table and
  expensive in a finished theme.
- **Copy markup from Aludra's own patterns:** the blocks are static, so their wrapper must match
  `save()` exactly. Copying a working pattern is the fastest way to pass sentinel.
- **SVG in `aludra/svg` with a file:** in the boekhandel demo all ten `core/html` blocks with inline
  SVG failed sentinel on WordPress 7.1 and the drawings had to move behind a shortcode.
- **Design layer in the same run:** in architect-demo run 11b the palette was ported but the look
  stayed Aviendha's (pill buttons, shadows, dark bands). Variations, then `theme.json`, then parts,
  then CSS fixes that in order of cost.
- **Header menu named explicitly:** run 11c lost the hamburger menu when it rebuilt the header.
- **Screenshots compared:** sentinel and the block checks pass on a page that looks nothing like
  the source; only a visual comparison shows the difference.
- **Parity gate before the first sentinel run:** differences that pass sentinel still cost a fix
  round each when they surface after the theme is live; measuring both sides first batches them
  into one pass.
- **Editor gate:** on one demo every pattern passed sentinel and the site matched the prototype, but in
  the Site Editor the hero photo was a thumbnail behind the text and two sections were stacked.

Result: _not run yet._
<!-- MODE B END -->

<!-- MODE A START -->
## 4. Convert to a block theme

Agent: `wp-frontend-builder`, with `html-to-block-theme`.

**Model:** Mistral Large 4: a full conversion needs its 1M context, and its image support lets it
compare the screenshots of `index.html` and the site section by section. Ask for that comparison
before you accept the report. On a text-only model, "what still differs" comes from measurements
only, however confident the report sounds: switch with `/model` for the comparison.

Run it on a branch:

```bash
cd {{PROJECT_DIR}}
git switch -c feat/block-theme
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Then paste this prompt:

```
Load html-to-block-theme and work in Mode A (standalone conversion from core blocks). Read references/mobile-navigation.md before writing any file.

Convert index.html into a block theme in theme-{{THEME_SLUG}}/ for {{NAME}}: theme.json v3 from the --wp--preset--* tokens in index.html, the fonts bundled as woff2 in assets/fonts/ with fontFace, one pattern per <section> with the copy verbatim, a front page template that uses them, and header and footer parts rebuilt from index.html (header navigation overlayMenu mobile, footer navigation never). Copy the images from images/ into theme-{{THEME_SLUG}}/assets/img/ and reference them with get_theme_file_uri(). Then copy assets/theme-images/images.php from the html-to-block-theme skill folder to theme-{{THEME_SLUG}}/inc/images.php, require it from functions.php, set its @package, and run the skill's scripts/theme-image-sizes.sh on theme-{{THEME_SLUG}}/assets/img. Commit the 800/ and 1200/ copies. Without this a phone downloads the 1600px files. Prefer core blocks; put what theme.json cannot express in one commented block in style.css. Write the theme's AGENTS.md and CHANGELOG.md on creation (the docs-trio conventions in elayne-pattern-generator/references/child-theme-docs.md). Patterns keep index.html's section rhythm budget.
Site: {{SITE_DIR}} ({{ENV_LABEL}}). Symlink theme-{{THEME_SLUG}}/ to wp-content/themes/{{THEME_SLUG}} and activate it. Use --path="{{SITE_DIR_ABS}}", never ~ after =.
Checks, one command per call: php -l every PHP file, WP_DEBUG with an empty debug.log, no block validation errors in the editor, section boundaries measured with html-page-review/measure.mjs against the budget in this repo's AGENTS.md, screenshots of index.html and the site at 1440px and 390px compared section by section (390px through html-page-review/frame.html, which shows the page in an iframe at the exact width; never --window-size=390, headless Chrome on macOS stops at 500px), the mobile menu opened at 390px.
Report: the section-to-pattern table, the CSS line count, and per section what still differs from index.html.
```

Result: _not run yet._
<!-- MODE A END -->

## 5. Design pass against `index.html`

Agent: `wp-frontend-builder`, on a branch per round, so each diff shows only that round's changes.
Two kinds of rounds, never mixed: first a compare round that only reports, then apply rounds with
the numbers you pick from the report, one point per difference. Start each round in a fresh
session.

**Model:** the model with image support from stage 4, for the fixes and the before and after
comparison.

```bash
cd {{PROJECT_DIR}}
git switch -c feat/design-compare
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Compare round, paste this prompt:

```
Load html-to-block-theme and html-page-review. Compare {{SITE_URL}} with index.html section by section and report the differences. Do not edit any file in this run.

Measure with html-page-review/measure.mjs (in the html-page-review skill folder) on file://{{PROJECT_DIR}}/index.html and the site at 1440 and 390: boxes, font sizes, colours, spacing, and the open mobile menu with --click. Take --screenshot --full of both at both widths. Compare the tokens WordPress serves (curl the site, grep the --wp--preset-- definitions) with index.html's :root.

Per section, one numbered line per difference: width, what index.html shows, what the site shows, and the file it likely comes from. Look first for causes several differences share (a token, a theme.json setting). End with the list sorted by how visible each difference is, unsure ones marked.
```

Apply round (new branch, fresh session), paste this prompt with the numbers you picked:

```
Apply round, edits first, then checks. After each point, mark its todo done before you start the next. No shell variables (write every path in full), one heavy command per call, JSON with jq, `cd <dir> && git …` (never git -C). Measure each point with html-page-review/measure.mjs on index.html and the site at 1440 and 390, before and after; a value you did not measure is "expected".

1. <difference, the numbers on both sides, and the fix you want>
2. ...

Fix each point with a block style variation or theme.json first; use the design-layer block in style.css only for what is left, with one comment per rule. Checks: jq empty theme.json (if changed), phpcs, sentinel with --url/--user/--pass, then one table per point: index vs site, before and after.
```

The todo instruction belongs in the prompt: in the bakery demo the same rule in the agent profile
was skipped in two rounds out of three.

Result: _not run yet._

## 6. Secondary pages

Agent: `wp-frontend-builder`, with `html-to-block-theme`. One run for all pages, after the homepage is
approved: they reuse its sections, so a later change to the homepage design would have to be made twice.
There is no HTML prototype per page.

```bash
cd {{PROJECT_DIR}}
git switch -c feat/secondary-pages
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Then paste this prompt:

```
Load html-to-block-theme and read references/secondary-pages.md. Build these pages in theme-{{THEME_SLUG}}/ and on {{SITE_URL}}: {{PAGES}}.

Start with the page table (sections, source of each, missing facts), then go on without waiting. Reuse the homepage's section patterns first; split patterns/homepage.php into sections if it is still one file. No HTML prototypes. Take facts only from README.md (leave its "(assumed)" marks out of the copy); what is missing gets the "to confirm" label from the brief.
Update the header and footer menus to the new pages. Do not overwrite a page that already has content.
Build all pages first, then run the checks of the reference once for the whole batch, fix everything in one pass and run them once more. Report as the reference describes.
```

Result: _not run yet._

## 7. Blog and other templates

Agent: `wp-frontend-builder`, with `html-to-block-theme`. {{BLOG_NOTE}}

```bash
cd {{PROJECT_DIR}}
git switch -c feat/blog-templates
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Then paste this prompt:

```
Load html-to-block-theme and follow section 4 of references/secondary-pages.md for theme-{{THEME_SLUG}}/ on {{SITE_URL}}. {{BLOG_NOTE}}

Check every template that visitors can reach at 1440 and 390, look at the screenshots, and look for leftover starter text. Fix everything in one pass and check once more. List the demo posts you added, so they can be deleted before launch.
```

Result: _not run yet._

## 8. Speed check

Agent: `wp-frontend-builder`, after the pages and templates exist, on the built block theme (not on
`index.html`). First a round that only reports, then an apply round with the numbers you pick, each
in a fresh session.

```bash
cd {{PROJECT_DIR}}
git switch -c perf/speed-check
vibe --agent wp-frontend-builder                  # Mistral Vibe
# claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
```

Report round, paste this prompt:

```
Load html-page-review and read its "Speed check of the built site" section. Do not edit any file in this run.

Run perf.mjs on {{SITE_URL}}/, on one other page and on one blog post if the site has a blog, one page per call. Read html-to-block-theme/references/asset-optimization.md for the causes.

Report one numbered line per finding: page, the number, the file or setting that causes it, the fix and what it could break. Put findings that share a cause in one line. Separate what the theme can fix from what comes from WordPress, a plugin or the server. End with the list sorted by gain.
```

Apply round, paste this prompt with the numbers you picked:

```
Load html-page-review. Apply these findings of the speed check, one at a time, and mark each todo done once it is measured with perf.mjs before and after:

1. <finding and the fix you want>
2. ...

No fix may change how a page looks. After the last one, take full-page screenshots at 1440 and 390 before and after and look at them, and run perf.mjs three times on each changed page. Report one table per page: LCP, layout shift, total KB, before and after. Say what could only be measured on the deployed site.
```

After the deploy, run PageSpeed Insights on the live URL: the local numbers leave out the server, the cache and the network.

Result: _not run yet._
