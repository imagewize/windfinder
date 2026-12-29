---
name: wp-project-setup
description: "Start a new WordPress theme project or demo the way the toolbox runs them: a project folder with the brief in README.md, an image credits table, a PROMPTS.md with one ready-to-paste prompt per stage for Mistral Vibe or Claude Code (brief to HTML/CSS prototype, review, review notes, block-theme conversion in Mode A or Mode B with Aviendha + Aludra, design pass, secondary pages, blog templates), a local Laravel Valet site with the required plugins, a first commit and optionally a private GitHub repository. After the user downloads the photos, a follow-up run resizes them, checks them by eye on a contact sheet, fills the credits from the Unsplash filenames, lets the user choose the design from three mock-ups and fits the prototype prompt to them. Use when the user wants to start a new demo, client theme or HTML-to-block-theme project, asks for a PROMPTS.md or prompt plan, or asks to set up the folder, local site and repository before building, or says the photos have been added."
user-invocable: true
allowed-tools:
  - read_file
  - write_file
  - bash
  - ask_user_question
metadata:
  version: "1.25.1"
  source: "github.com/imagewize/windfinder skills/wp-project-setup"
---

# WP project setup

Everything that has to exist before the first build run: a folder with the brief, the photos and
their credits, a `PROMPTS.md` that holds the prompt for every stage, a working local WordPress site
and a first commit. The build itself is not part of this skill. It ends by telling the user which
command and which prompt start stage 1.

`SKILL_DIR` below stands for the absolute path of this skill's folder (for example
`~/code/windfinder/skills/wp-project-setup`). The templates are in `SKILL_DIR/assets/`.

## When to use

- A new demo or client theme: "set up a demo for a bakery", "start a new theme project".
- The user wants a prompt plan (`PROMPTS.md`) for the stages from brief to block theme.
- The user wants the folder, the Valet site and the repository set up before any building.
- The photos have been downloaded into `images/` after the set-up: run step 7 only.

Not for changing an existing theme or for running the build stages: those are separate runs with
`wp-frontend-builder`, using the prompts this skill writes.

## Slash-command arguments

The skill is `user-invocable`, so both tools start it as a slash command whose trailing words are
the brief — no prompt to write or read:

- Mistral Vibe: `/wp-project-setup <arguments>`. The first user message is the literal
  `/wp-project-setup <arguments>` text; parse the arguments from it.
- Claude Code: `/windfinder:wp-project-setup <arguments>` (the arguments reach the skill and
  stay visible in the first user message).

Arguments are plain words in this order; every later one may be left out and gets its default:

1. Type of site (required), e.g. `a garden design company`. For a landing page say
   `landing page for <offer>` instead.
2. `in <project folder>`, e.g. `in ~/code/garden-demo` (required).
3. Environment: `valet`, `ddev`, `trellis` or `existing` (default: detect and propose, as in step 1).
4. Base theme: `aviendha-mode-b`, `winespring-mode-b`, `core-blocks-mode-a` or `elayne-child`
   (default: propose, as in step 1).
5. `pages <comma list>` or `pages none`, e.g. `pages Over ons, Diensten, Contact`
   (default: propose about, services and contact; none for a landing page).
6. `blog <title>` or `no blog` (default: no blog).
7. Language, e.g. `Dutch` (default: English).
8. Visuals: `photos` or `drawings` (default: `photos`, added after setup).
9. `repo owner/name` for a private GitHub repository (default: none; step 5 asks).

Example: `/wp-project-setup a garden design company in ~/code/garden-demo valet aviendha-mode-b pages Over ons, Diensten, Contact blog Nieuws Dutch photos`

Fill the step 1 table from the arguments. With arguments given, ask only when a required value
is missing — the type of site, the project folder, or the site path and URL for `existing`;
otherwise state each default you applied as an assumption in the one message and go on. The folder
check in step 1 still applies: a folder that already holds a project stops the run. A
`repo owner/name` argument counts as the approval step 5 would ask for: create the private
repository and push without asking again.

With no arguments, use the guided mode below.

To see the prompt as text instead of running the setup (a plain session, a chat app), use
Option A or B in `docs/start-a-site.md`.

## Guided mode

For a user who wants to give the details but not write a prompt. Use it when the skill is started
with no arguments, or when the user asks to be guided or asked. Never use it when the user asked for
no or minimal questions, and not for the step 7 follow-up run.

Ask in three short rounds and wait for the answer to each. Use the tool's own question dialog when
there is one, and offer choices where the options are fixed; otherwise ask in plain text, numbered.
Skip what the user already told you. Say once, at the start, that "you decide" is a valid answer to
every question except the type of site: then choose a value and mark it as an assumption.

1. **What and where:** the type of site (for a landing page: the one offer), and the project folder
   (suggest one that does not exist yet). Then run the folder check of step 1 before the next round.
2. **The business:** name and place, what it does, audience, the one or two main actions, tone, and
   reference sites with what to take from each.
3. **The site:** other pages, blog, language, photos or drawings, and a private GitHub repository or
   not. Detect the environment and base theme first (step 1) and offer the detected value as the
   recommended choice.

Then show the finished brief in one message: every field of the step 1 table, with the values you
chose yourself marked "(assumed)". Ask for an OK or corrections, and write no file before the OK. A
repository the user named counts as the approval step 5 would ask for; on "you decide" the answer is
no repository.

With photos, say in the brief that they come after the set-up, in a second run (step 7) that also
offers three design mock-ups to choose from. Do not ask for an Unsplash key yet: its place, the
project's `.env`, does not exist before step 2.

## Rules

- **One command per call.** No `&&`, `;`, pipes, loops, `$(…)` or shell variables. Write absolute
  paths in full (`/Users/<user>/code/…`): `~` does not expand after `=`, as in `--path=~/…`. `cd`
  does not carry over between calls, so every command takes its target as a path argument
  (`--path=`, `--in=`, `git -C`).
- **Never invent image URLs.** Unsplash (or any stock) photo IDs made up by a model give broken
  images. Photos come from the user's own download, or from `scripts/fetch-photos.mjs` (step 7),
  which takes them from real search results on Unsplash (needs a key) or Openverse (no key).
- **The Unsplash key stays in the project's gitignored `.env`.** Never write it into a repository
  file, a prompt, the report or a command line. Only the user puts it in `.env`; you never ask
  for it in chat.
- **No real client data in the toolbox.** Everything specific to the project goes into the
  project folder, never into this skill.
- **AGENTS.md on day one.** The project `AGENTS.md` is written in step 2, filled in once and
  updated as guardrails are learned — never reconstructed from memory after a failed run. Whatever
  theme this demo's build later creates (an Elayne child theme, a standalone fork or a new block
  theme) gets the theme-docs trio written at creation: `AGENTS.md`, `README.md`, `CHANGELOG.md`
  (see `elayne-pattern-generator/references/child-theme-docs.md`).
- **Never run anything inside the starter theme (`~/code/aviendha`) or edit the Aludra checkout.**
  Tools write logs into the folder they run in.
- **Ask before anything outward-facing:** creating a GitHub repository and pushing.
- **PROMPTS.md is the record of what ran.** In the same session that completes a stage, update that
  stage's Outcome and Commit cells in the status table and its `Result:` line in the project's
  `PROMPTS.md`. A row left at "Not run yet" after the work landed misleads the next reader.
- **Keep the initial prompt.** Write the verbatim prompt that started this run to
  `INITIAL-PROMPT.md` at the project root and keep it in the first commit, so the project records
  how it was started — including choices the templates cannot reconstruct, such as `--unsecure` or
  a private repository. (europa-demo kept its starter prompt this way by asking for the file in
  the initial prompt: [INITIAL-PROMPT.md](https://github.com/imagewize/europa-demo/blob/main/INITIAL-PROMPT.md).)
  After the guided mode the prompt alone says almost nothing: add the confirmed brief below it, under
  the heading `## Confirmed brief`, with the "(assumed)" marks.
- **Tool hygiene.** Use the edit tool, not `sed`, for values containing `|`, quotes or `$`; pass
  long values via files, not inline quoting; copy process IDs from the tool output, never retype
  them; check a tool's signature before its first call in a session (the
  [tool-hygiene note](../../docs/install.md#tool-hygiene-edit-tool-process-ids-signatures) in
  `docs/install.md`).

## setup.yml

One file at the project root records the choices that decide which commands and skills apply. The
skill drafts it in step 1 from the machine and the brief, the user confirms it, and later steps and
sessions read it. This section is the only place the allowed values are listed, so other skills
that read the file point here.

| Key | Allowed values | Read by |
|-----|----------------|---------|
| `environment` | `valet`, `ddev`, `trellis`, `existing` | step 3; the project files' site URL and commands |
| `base_theme` | `aviendha-mode-b` (fork of Aviendha, Aludra blocks), `winespring-mode-b` (fork of Winespring for a WooCommerce shop, Aludra blocks), `core-blocks-mode-a` (standalone, core blocks only), `elayne-child` | step 2 (`{{THEME_MODE}}`, the prompt 4 variant) |
| `pages` | list of page titles, such as `[Over ons, Diensten, Contact]`, or `[]` | step 2 (`{{PAGES}}`, stage 6) |
| `blog` | title of the blog index, such as `Nieuws`, or `false` | step 2 (`{{BLOG_NOTE}}`, stage 7) |

Only keys that a skill reads belong here. Deploy target and site type are not keys yet: add each
when a skill branches on it.

A project that already has a `setup.yml` keeps it: read it, do not ask again, and change a value
only when the user says so.

## Step 1 — Collect the brief

Started with no arguments: collect these fields with the guided mode above. Started from a pasted
prompt: ask once, in one message, for what is missing. If the user asked for minimal questions, fill
the gaps with stated assumptions and go on.

| Field | Example | Used in |
|-------|---------|---------|
| Project folder | `~/code/bakery-demo` | everything |
| Name and place (invented for demos) | Bakkerij Lindeboom, Utrecht | README, prompts |
| What they do, size, founded | family bakery, 12 people, since 1987 | brief |
| Audience | neighbourhood customers, office caterers | brief |
| Main actions (1–2) | "Order a cake", "Visit the shop" | brief, sections |
| Tone and language | warm, plain Dutch | brief |
| Page and sections | homepage: header, hero, … footer. A landing page only when the user asks for one or the brief has one offer and one action; a business site with a single page is a homepage | prompt 1 |
| Other pages, and a blog or not | Over ons, Diensten, Contact; blog "Nieuws"; or none. A landing page: none, unless the user names pages. Not given: propose about, services and contact, and a blog only when the brief mentions news or articles | `setup.yml`, prompts 6 and 7 |
| Forms and their fields | order form: name, email, date, … | prompt 1, contact section |
| References: URL **and what to take from each** | `example.com`: full-bleed photos, name-only captions | prompt 1 |
| Visuals | own photos in `images/`, or inline SVG drawings | prompt 1 |
| Design-system categories to search | Food & Beverage | prompt 1 |
| Local environment | `valet`, `ddev`, `trellis` or `existing` (see "setup.yml") | `setup.yml`, step 3 |
| Build mode and base theme | Mode A (core blocks), Mode B (Aviendha fork + Aludra blocks) or an Elayne child theme | `setup.yml`, prompt 4 |
| Local site name and theme slug | `lindeboom-demo`, `lindeboom` | setup, prompt 4 |
| GitHub repository (optional) | `<owner>/bakery-demo`, private | step 5 |

**Folder check.** As soon as the project folder is known, and before any file is written, look at
what is in it:

```bash
ls -A <project-dir>
```

- **"No such file", or empty:** go on.
- **Only `images/`, `.env`, `INITIAL-PROMPT.md` or `.DS_Store`:** the user prepared the folder. Go
  on and keep what is there.
- **Anything else** (`.git`, `README.md`, `PROMPTS.md`, `index.html`, a theme folder): it already
  holds a project, and step 2 would overwrite its files. Stop, also in a run without questions: say
  what you found and ask for another folder, or whether to go on in this one. If the user chooses
  this folder, keep every existing file and write only the ones that are missing. When the photos
  were just added to a project this skill set up, run step 7 instead.

**Environment and base theme: detect, then confirm.** Do not ask these cold. Check what the
machine has, propose a value for each, and let the user change it:

```bash
valet --version
ddev --version
```

An error about a `sudo` password still means that Valet is installed. One answer decides: Valet found means propose `valet`; only DDEV found, `ddev`; both, ask; neither,
ask whether a site exists already (`existing`) or Docker can be installed. A Trellis project is
`trellis` and the user says so. For the base theme propose `aviendha-mode-b` unless the brief is an online shop (`winespring-mode-b`: Winespring is Aviendha focused on WooCommerce, forked the same way) or a
plain core-block page (`core-blocks-mode-a`) or the user names Elayne (`elayne-child`). State both
as assumptions in the one message; a run that must start without questions uses them as stated.

**Tool check.** Once the environment and base theme are known, and before any file is written, load
`project-preflight` and run it for those two choices. Show its table and verdict to the user, also when
everything is OK. "Not ready": stop until the user has fixed it, also in a run without questions.
"Ready with gaps": go on, and repeat the gaps in the step 6 report. When the skill is not available,
say that the tools were not checked.

A reference URL alone is not enough: write down what to take from it (layout traits, density,
photo treatment) and that its name, logo, layout and copy are not copied. The build agent may not
be able to fetch the site, and a JavaScript-heavy page often comes back almost empty.

**Photos come after the set-up.** The usual order is: this run sets up the project, the user then
downloads the photos into `images/`, and a short follow-up run (step 7) fills in the credits and
fits prompt 1 to the photos. So an empty or missing `images/` folder is normal, not a problem.
Still look before writing anything, because the user may have added photos already:

```bash
ls <project-dir>/images
```

- **Folder missing or empty, visuals are photos:** take "photos come later". Prompt 1 keeps the
  photo rule, `images/CREDITS.md` lists exactly which photos are needed (how many, which
  orientation, for which section), and the report gives the step 7 prompt.
- **Photos already there:** handle them now as in step 7.
- **No photos at all** (the user said drawings): prompt 1 gets the drawings rule (inline SVG or CSS
  compositions), and there is no step 7.

## Step 2 — Create the folder and files

Only after the folder check in step 1: `mkdir -p` gives no error when the folder already exists.

```bash
mkdir -p <project-dir>/images
git init -b main <project-dir>
```

Then write these files with `write_file`, filled from the brief:

| File | From | Notes |
|------|------|-------|
| `.gitignore` | `assets/gitignore.txt` | as is |
| `AGENTS.md` | `assets/AGENTS.template.md` | the session contract: paths, spacing budget, tooling guardrails; a session without it re-derives these by trial and error |
| `README.md` | `assets/README.template.md` | the brief; the `ux-designer` review reads it |
| `images/CREDITS.md` | `assets/CREDITS.template.md` | header only; one row per photo |
| `PROMPTS.md` | `assets/PROMPTS.template.md` | see below |
| `setup.yml` | `assets/setup.template.yml` | the confirmed environment and base theme; project root, next to `README.md` |
| `INITIAL-PROMPT.md` | written from this session's first prompt | the verbatim starter prompt, after the guided mode with the confirmed brief below it; committed with the first commit |

When the project uses photos, also copy the resize script:

```bash
mkdir -p <project-dir>/scripts
cp SKILL_DIR/scripts/resize-images.sh <project-dir>/scripts/resize-images.sh
```

It resizes every image in `images/` to at most 1600px wide in place (macOS `sips`;
`MAX_WIDTH=2000` to change the limit). Also copy the photo search script (step 7 explains when it
is used; it needs no key to sit in the project):

```bash
cp SKILL_DIR/scripts/fetch-photos.mjs <project-dir>/scripts/fetch-photos.mjs
```

**Filling the templates.** Replace every `{{…}}` placeholder:

| Placeholder | Filled with |
|-------------|-------------|
| `{{NAME}}`, `{{THEME_SLUG}}`, `{{SITE}}` | the name, theme slug and Valet site name |
| `{{ENVIRONMENT}}`, `{{BASE_THEME}}` | the values confirmed in step 1, spelled as in "setup.yml" above |
| `{{PAGES}}`, `{{PAGES_YAML}}` | the pages as `Over ons, Diensten, Contact`; in `setup.yml` as `[Over ons, Diensten, Contact]`. No other pages: `[]`, and delete stage 6 and its table row |
| `{{BLOG_NOTE}}`, `{{BLOG_YAML}}` | with a blog: "The blog index is called Nieuws; the site is in Dutch." and `Nieuws`. Without: "This site has no blog: check only the 404, search and page templates." and `false` |
| `{{ENV_LABEL}}` | `Laravel Valet`, `DDEV`, `Trellis VM` or `existing local site` |
| `{{SITE_URL}}` | `https://<site>.test` for Valet; the URL `ddev describe` prints for DDEV; the site's own URL otherwise |
| `{{ENV_NOTE}}` | Valet: "`wp valet new` provisions HTTPS by default (pass `--unsecure` for plain HTTP), so no `valet secure` is needed: the site runs at `{{SITE_URL}}`, login `admin` / `admin`. When the parent folder is not parked (`valet paths`), the site needs `valet link` from its own folder, or Valet answers with its 404 page." Other environments: one or two sentences from the matching option in `html-to-block-theme/references/local-environment.md` (DDEV: `ddev start`, `ddev wp`, the router ports) |
| `{{THEME_MODE}}` | what `theme-{{THEME_SLUG}}/` is: `an Elayne child theme`, `a fork of ~/code/aviendha`, `a fork of ~/code/winespring` or `a standalone block theme` |
| `{{PROJECT_DIR}}`, `{{PROJECT_FOLDER_NAME}}` | `~/code/bakery-demo`, `bakery-demo` |
| `{{SITE_DIR}}`, `{{SITE_DIR_ABS}}` | `~/code/lindeboom-demo` and the same path written out in full, `/Users/<user>/code/lindeboom-demo` (the second goes inside `--path=`, where `~` does not expand; no `$HOME`, the agent may not expand variables) |
| `{{SITE_PLUGINS}}` | `, with Aludra and Contact Form 7`, for a shop `, with WooCommerce, Aludra and Contact Form 7`, or empty |
| `{{SITE_COMMANDS}}` | the step 3 commands as run, one per line |
| `{{SETUP_OUTCOME}}` | what step 3 to 5 produced, for example "Site returns 200, Aludra and CF7 active" |
| `{{MODE_LABEL}}` | `Mode A, core blocks`, `Mode B, Aviendha + Aludra` or `Mode B, Winespring + Aludra + WooCommerce` |
| `{{PAGE}}`, `{{WHAT_FOR}}` | `homepage` or `landing page`, `a family bakery` |
| `{{PAGE_RULE}}` | homepage: "This is a homepage, not a landing page." Landing page: "This is a landing page: one offer (<offer>), one audience (<audience>), one primary action (<action>). Load landing-page (from the gleeman toolbox, https://github.com/imagewize/gleeman) for its structure and copy; if it is not installed, say so and continue with the rules here. Use only proof that the brief gives: no invented testimonials, logos, numbers or guarantees. Leave out a section that has no content without them. Repeat the primary action; no other links than anchors on the page and the legal pages." |
| `{{SUMMARY}}` | one sentence: what is built, in which mode |
| `{{BRIEF_BULLETS}}` | the brief as `- Label: text` lines, references with what to take from each and "do not copy its name, logo, layout or copy" |
| `{{SECTIONS}}` | the sections in order, forms with their fields |
| `{{VISUALS_RULE}}` | photos: "Images: use only the files in images/ (credits in images/CREDITS.md), as <img> with width, height, alt text and loading=\"lazy\" except the hero. No url() backgrounds, no external image URLs." Drawings: "Use inline SVG line drawings or CSS compositions, so the file needs no images." |
| `{{DESIGN_CATEGORIES}}` | one to three category names from `design-system-library`'s `design-systems/catalog.md` (`## Fashion & Apparel` and so on). A category that a recent project used is fine: `{{AVOID_RULE}}` keeps the agent from taking the same system from it |
| `{{FONT_AND_COLOUR_RULE}}` | the user's wishes, plus "fonts open-licence and available as woff2 (Fontsource or Google Fonts), so the block theme can bundle them". Name a font only when the user did: a font you suggest here is the font every run picks |
| `{{AVOID_RULE}}` | the designs of recent projects, see "Recent designs" below. Nothing to avoid: remove the placeholder |
| `{{IMAGE_NEEDS}}`, `{{IMAGE_INSTRUCTIONS}}` | how many photos, which orientations, for which sections |
| `{{SECTION_BLOCK_MAP}}` | Mode B only, see below |

**Recent designs.** Left alone, an agent picks the same fonts and the same hero for every project.
Look at what the neighbouring projects used, before you write the new `PROMPTS.md`.
`<projects-dir>` is the folder that `<project-dir>` is in:

```bash
grep -n "^| 1 |" <projects-dir>/*/PROMPTS.md
```

"No such file" or "no matches found" means there are no earlier projects: remove the placeholder.

- Use only rows of a stage 1 that has run and picked a design. Skip "Not run yet" and projects
  without a prototype, such as an Elayne child theme.
- With more than four left, use the four whose `index.html` was committed last:
  `git -C <projects-dir>/<project> log -1 --format=%as -- index.html`.
- The Outcome cell holds `Design: …; Fonts: …; Hero: …`. In an older project a part can be missing:
  look for it in the text under stage 1 of that file, then in the font tokens and the first section
  of its `index.html`. Leave out what you cannot find; do not guess.

Fill `{{AVOID_RULE}}` with the names you found, each font on its own and not as a pair (two projects
can share a heading font and differ in the body font):

> Variety: recent projects already used the following, so choose something else. Design systems or
> anchors: Savor, Muuto. Fonts: Fraunces, Hanken Grotesk, Literata. Hero: full-bleed photo with the
> text at the bottom. What the brief asks for always wins, and a repeat is allowed when it clearly
> fits best: then add "Repeat: <reason>" to the Outcome cell.

Leave out anything the user asked for in this brief. Write design names only, never the names of the
other projects or clients. The starter theme and Aludra are shared by every Mode B project on
purpose: they are not something to vary.

**Shop (`winespring-mode-b`).** The Mode B texts in the template name Aviendha. Write Winespring and
`~/code/winespring` there instead, and in prompt 4 replace "no WooCommerce mini-cart or account
blocks" with "keep the mini-cart and account blocks". Add to its checks: every category in the menu
shows its products, and a product can be added to the cart.

Keep exactly one of the two stage 4 variants (Mode A or Mode B) and delete the other. In Mode A,
also delete the "Starter and plugin" paragraph between the Mode B markers in stage 0. Then delete
all marker and guidance comments (`<!-- … -->`). In Mode B, fill the section-to-block list from the
blocks that exist. Read Aludra's generated block catalog, `~/code/aludra/docs/catalog.md`: one
entry per block with its description, style variations, the background it starts on, its parts and
the patterns that show it. Fall back to the listings when the checkout has no catalog yet:

```bash
ls ~/code/aludra/blocks
ls ~/code/aludra/patterns ~/code/aludra/patterns-dev
```

Write one line per section, indented two spaces, as `  - <section>: aludra/<block> or
aludra/<block> (see <pattern>.php)`, for example
`  - campaign strip: aludra/carousel (see carousel-portfolio-showcase.php)`. A pattern from
`patterns-dev/` keeps its folder: `(see patterns-dev/stat-rail-light.php)`. Read
`html-to-block-theme/references/composing-with-aludra.md` for which block suits which section, and
only name blocks and patterns that the catalog or the `ls` shows.

Match the layout the brief and the references ask for, not only the section name. The hero is the
usual trap:

| The brief asks for | Use | Not |
|--------------------|-----|-----|
| Heading and text beside a photo or drawing | `aludra/hero-split` (`section-hero-split.php`) | |
| A full-bleed photo with text over it | `aludra/hero-photo` (`section-hero-photo.php`, Aludra 2.45+; with overlay None and the text below the photo on phones for a light photo, 2.48+); for several rotating photos, `aludra/carousel` with `aludra/slide` + `core/cover` (`carousel-hero-carousel.php`) | `aludra/hero-split` (the photo sits beside the text) or `aludra/hero-banner` (text only, no image) |
| Text only, no image | `aludra/hero-banner` (`section-hero-banner.php`) | |

When the brief leaves the hero open, stage 1 chooses it. Write the hero line in the section-to-block
list with the candidates and "whichever matches the hero in index.html".

Check a block's own description before relying on it for an image:

```bash
grep -n "description" ~/code/aludra/blocks/<block>/src/block.json
```

Then check that no placeholder or template comment is left:

```bash
grep -n -e "{{" -e "<!--" <project-dir>/AGENTS.md <project-dir>/PROMPTS.md <project-dir>/README.md <project-dir>/images/CREDITS.md <project-dir>/setup.yml
```

It must print nothing. (`INITIAL-PROMPT.md` is not in the list: it holds the verbatim starter
prompt, which may itself contain those sequences.)

**Photos already in `images/`, or a site with drawings?** Handle the photos as in step 7 and choose the
design (step 7, point 6) before the first commit. Otherwise
leave the credits table empty below its header, with the list of photos still needed above it.

## Step 3 — Local site

Read `environment` from `<project-dir>/setup.yml` and follow only its branch:

- `valet`: the commands below.
- `ddev`: Option C in `html-to-block-theme/references/local-environment.md`, then skip the rest of
  this step. Use the URL `ddev describe` prints wherever the later steps say `https://<site>.test`,
  and `ddev wp` for WP-CLI (`--path` is not needed).
- `trellis`: Option B in that reference; skip the rest of this step.
- `existing`: skip the site creation; ask for the site path and URL, and fill `{{SITE_DIR}}` and
  `{{SITE_URL}}` from them.

Commands from the other branches do not appear in the project files.

The rest of this step is the Valet branch.

```bash
wp valet new <site> --in=<parent-dir>
```

This creates `<parent-dir>/<site>` with HTTPS (`--unsecure` gives HTTP) and an `admin` / `admin`
login for the local site. The HTTPS part needs `sudo`, so it can fail and leave an HTTP site: see
"HTTPS" below. Then make Valet serve it. Valet serves
only folders in its parked paths and links:

```bash
valet paths
```

If `<parent-dir>` is not listed, the site needs a link, or Valet answers with its own 404 page.
`valet link` only links the current directory, so either ask the user to run
`cd <parent-dir>/<site>` and `valet link <site>` in their terminal, or create the same symlink
`valet link` makes, in the Sites folder that `valet paths` printed:

```bash
ln -s <parent-dir>/<site> <valet-sites-dir>/<site>
```

**HTTPS.** Check that the site answers over HTTPS and which address WordPress stored:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://<site>.test/
wp option get home --path=<parent-dir>/<site>
```

`000` means there is no certificate. Secure the site by name:

```bash
valet secure <site>
```

If that asks for a password (`sudo: a terminal is required`), ask the user to run `valet trust` once
in their own terminal; Valet then runs without one. The rule covers only Homebrew's
`bin/valet`. When the password is still asked for, `which -a valet` shows a Composer copy first: call
the Homebrew path in full, `/opt/homebrew/bin/valet secure <site>` on Apple silicon.

A certificate does not change the addresses in the database. If `home` still starts with `http://`,
export the database first when the site has content worth keeping, then replace them. `guid` stays as
it is: it is an identifier, not a link.

```bash
wp db export <backup-dir>/<site>-before-https.sql --path=<parent-dir>/<site>
wp search-replace http://<site>.test https://<site>.test --all-tables --skip-columns=guid --path=<parent-dir>/<site>
```

**Pretty permalinks**, for every site and before any link is checked:

```bash
wp rewrite structure '/%postname%/' --path=<parent-dir>/<site>
```

With plain permalinks WordPress answers every unknown path, such as `/shop/` or `/contact/`, with
the homepage and status 200, so broken links look as if they work.

**Plugins for Mode B** (Aludra, and Contact Form 7 when a section has a form):

```bash
wp plugin install contact-form-7 --activate --path=<parent-dir>/<site>
ln -s <aludra-dir> <parent-dir>/<site>/wp-content/plugins/aludra
wp plugin activate aludra --path=<parent-dir>/<site>
```

The symlink makes the site run the Aludra working copy, so a block fix shows on the next page load
and the build agent copies markup from the same version the site runs. Two consequences to tell
the user: a change made through the site's plugin folder lands in the Aludra repository, and a
stale build breaks the site, so check that the blocks are built (`ls <aludra-dir>/blocks/hero-banner`
shows a `build` folder). Prefer `wp plugin install aludra` when the user wants the released
version instead.

**WooCommerce**, when `base_theme` is `winespring-mode-b` or the brief sells products online.
Winespring brings the store templates, not the plugin: without it there is no shop, category or cart.

```bash
wp plugin install woocommerce --activate --path=<parent-dir>/<site>
wp option update woocommerce_currency EUR --path=<parent-dir>/<site>
wp rewrite flush --path=<parent-dir>/<site>
```

Activation creates the shop, cart, checkout and account pages; do not create them by hand. Then add
the categories and a few products from the brief. Each command prints the new ID, which goes into
the next one:

```bash
wp wc product_cat create --name="Accessories" --slug=accessories --user=admin --porcelain --path=<parent-dir>/<site>
wp media import <project-dir>/images/<file>.jpg --title="Leather belt" --alt="Chestnut leather belt" --porcelain --path=<parent-dir>/<site>
wp wc product create --name="Leather Belt" --type=simple --status=publish --regular_price=89 --categories='[{"id":<category-id>}]' --images='[{"id":<image-id>}]' --user=admin --porcelain --path=<parent-dir>/<site>
```

Photos not there yet: create the products without `--images` and add them in step 7 with
`wp wc product update <product-id> --images='[{"id":<image-id>}]' --user=admin`. Every category the
menus link to needs at least one product. If `wp option get woocommerce_coming_soon` prints `yes`,
visitors see a placeholder: set it to `no`. An "option does not exist" error is fine.

Check a category by what the page is, not by its status:

```bash
curl -s -o /tmp/<site>-category.html https://<site>.test/product-category/accessories/
grep -o "tax-product_cat term-[a-z0-9-]*" /tmp/<site>-category.html
```

It must print `tax-product_cat term-accessories`. Nothing printed means WooCommerce is inactive, the
category is missing or permalinks are plain.

**Check:**

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://<site>.test/
wp plugin list --path=<parent-dir>/<site> --fields=name,status,version
```

The first must print `200`. Fix a `404` (missing link) before going on. Once the header and footer
exist, request every internal path they link to as well: each needs a page, or the link goes.

**Playwright for screenshots (render checks, `wp-ops update-snapshot`).** Check the theme's own
`package.json` first: `grep -i playwright <theme-dir>/package.json`. An upstream theme usually
has none, and it is not ours to edit. Add it to the project's own repo (the child theme or demo
folder) as a dev dependency, never to the upstream theme:

```bash
npm install -D playwright --prefix <project-dir>
npx --prefix <project-dir> playwright install chromium
```

Add `node_modules/` and `snapshots/` to the project `.gitignore`. `wp-ops update-snapshot` looks for
Playwright next to its own script or in the current directory and fails with "Playwright not found"
otherwise, so run it from `<project-dir>`. Valet's self-signed HTTPS certificate is fine for
`update-snapshot` (tested Dec 1, 2026).

**Preview the prototype over HTTP, not `file://`.** Some tools refuse `file://` (Playwright's
browser tools block it), and a page opened from disk behaves differently from a served one. Serve
the project folder on a local port while you work on `index.html`:

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory <project-dir>
```

Then open `http://127.0.0.1:8765/index.html`. Run it in the background and stop it when you are
done; `--bind 127.0.0.1` keeps it off the network. Tell the user to allowlist that exact command
(`"python3 -m http.server 8765 --bind 127.0.0.1"`), not `python3`. For screenshots and
measurements `html-page-review/measure.mjs` takes `file://` directly and needs no server.

## Step 4 — First commit

```bash
git -C <project-dir> add -A
git -C <project-dir> commit -m "chore: set up <name> demo with brief and prompts"
```

Check `git -C <project-dir> status --short` first and look at any file you did not write (a
script or photos the user added) before committing it. No AI attribution in the commit message.

## Step 5 — GitHub repository (only when asked)

Ask for the owner and whether the repository is private (default: private). Then:

```bash
gh repo create <owner>/<repo> --private --source=<project-dir> --remote=origin --push
```

Photos from Unsplash may be committed to a private repository; for a public one, check the
licence of every image and keep `CREDITS.md` complete. CC BY and CC BY-SA photos (Openverse) need
their credit in either case.

## Step 6 — Report

- the folder, the files written and the commit
- the local URL and the plugin list
- the photos found and what is still missing (orientations, credits)
- the preflight verdict from step 1, and each gap with the stage that needs it
- what comes next. Say that the user has not seen a design yet: the step 7 run shows three mock-ups
  to choose from before stage 1. When `references/design-choice.md` says to skip them, say why.
  - **Photos come later:** the list of photos to download (how many, orientation, section, about
    1600px wide, Unsplash's own download names kept), then the step 7 run in a fresh session:

    ```bash
    cd <project-dir>
    vibe --agent wp-frontend-builder                  # Mistral Vibe
    # claude --agent windfinder:wp-frontend-builder   # Claude Code: run this line instead
    ```

    Give only the line for the tool this run is in (Claude Code when the skill was loaded as
    `windfinder:wp-project-setup`), or both when unsure.

    ```
    Load wp-project-setup. Photos added to images/: fill in CREDITS.md, fit prompt 1 to the photos and commit.
    ```

    Also say that the agent can search for the photos instead, with the "Or let the agent search"
    prompt in stage 0 of `PROMPTS.md`. Openverse needs no key; for Unsplash the user first puts
    `UNSPLASH_ACCESS_KEY=<key>` in `<project-dir>/.env` themselves, never in a prompt.

    Say plainly that stage 1 waits until one of these two runs is done.
  - **Photos in place or no photos:** the same command, then paste prompt 1 from `PROMPTS.md`.
    Each stage is a fresh session with the agent its section names; after each run, fill in its
    Result line and the table at the top.

## Step 7 — Photos added (follow-up run)

Run when the user has downloaded the photos into `images/` after the set-up, or in step 2 when
they were there already. Read `PROMPTS.md`, `README.md` and `images/CREDITS.md` first.

**0. No photos yet?** Offer to search for them instead of waiting for manual downloads, and wait for
a yes. There are two sources, chosen per need:

| Source | Use it for | Needs | Licence |
|--------|------------|-------|---------|
| `unsplash` | mood photos: hero, people, materials, food | `UNSPLASH_ACCESS_KEY` in `<project-dir>/.env`; a demo key allows 50 requests per hour | Unsplash License, no credit required |
| `openverse` | a real place, building or event | no key, but only 10 searches a day | CC0, public domain, CC BY or CC BY-SA; the last two need a visible credit on the site |

`grep -c UNSPLASH_ACCESS_KEY <project-dir>/.env` prints a count and never the key. Without a key, say
so in one line, offer Openverse for the needs it suits and give the manual list from step 6 for the rest.

Write `<project-dir>/scripts/photo-needs.json` from the "photos still needed" list in
`images/CREDITS.md`: a JSON array with one entry per slot (`use`; a concrete `query` taken from the
brief; `orientation` landscape, portrait or squarish; `source`, default `unsplash`; optional
`candidates`, default 8). Check that `photo-candidates/` is in the project's `.gitignore`. Then search:

```bash
node <project-dir>/scripts/fetch-photos.mjs search <project-dir>/scripts/photo-needs.json
```

This puts nothing in `images/`. It saves previews and a numbered contact sheet in
`<project-dir>/photo-candidates/`, reads the key from `.env` itself (do not pass it) and refuses to run
when `.env` is not in `.gitignore`. Take one screenshot of the sheet, with a window height of about
300 × rows + 60 × needs (4 photos per row):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --hide-scrollbars --window-size=1280,2400 --screenshot=<project-dir>/photo-candidates/sheet.png file://<project-dir>/photo-candidates/sheet.html
```

Open it and choose by tile number; open a pick's own preview (`photo-candidates/<number>.jpg`) when the
tile is too small to judge. The first result is often not the right one, and Openverse also returns
maps, scans and drawings. When this session cannot see images (point 4), ask the user to open
`sheet.html` and name the numbers. Download only the chosen ones:

```bash
node <project-dir>/scripts/fetch-photos.mjs get 3 12 17
```

It saves them in `images/` and prints a `CREDITS.md` row for each, with the photographer, source page
and licence: use those rows in point 3. A new search replaces the candidates and their numbers, so
download first, then search again with a better query, with only the open needs in the file. A need that
stays without a good photo goes to the user for manual download. When all needs are covered:

```bash
rm -r <project-dir>/photo-candidates
```

**A photo of a real place** may only be named as that place when its source page says so. **CC BY and
CC BY-SA** photos need the maker, the licence and a link on the site itself, near the photo or in a
credits line: add that to prompt 1. An edited CC BY-SA photo keeps that licence. Openverse does not
check licences, so open the source page of every photo you use from it.

**1. Resize**, if the project has the script:

```bash
<project-dir>/scripts/resize-images.sh
```

**2. List sizes** in one call per format (a glob is fine, it is not a loop):

```bash
file <project-dir>/images/*.jpg
```

Each JPEG line shows width x height; run it again with `*.png` or `*.webp` if those exist. Portrait
is taller than wide, landscape wider than tall.

**3. Credits from the filenames.** Unsplash names a download
`<photographer-name>-<photo-id>-unsplash.jpg`. The photo ID is always the last 11 characters before
`-unsplash` and may itself contain `-` or `_`: in `rafaella-mendes-diniz-AoL-mVxprmk-unsplash.jpg`
the ID is `AoL-mVxprmk` and the photographer is Rafaella Mendes Diniz. Write one row per photo:

| File | Orientation | Use | Photographer | Source page | Licence |
|------|-------------|-----|--------------|-------------|---------|
| `rafaella-mendes-diniz-AoL-mVxprmk-unsplash.jpg` | portrait | featured models | Rafaella Mendes Diniz | https://unsplash.com/photos/AoL-mVxprmk | [Unsplash License](https://unsplash.com/license) |

Capitalise the name from the filename; it may lose accents or a surname particle, so tell the user
to check names that look odd. For any other file without a row from `fetch-photos.mjs`, leave
Photographer, Source page and Licence empty and list it in the report: never guess a name or an ID. Remove the
"photos still needed" list once every need is covered, or shorten it to what is still missing.

**4. Look at the photos.** Orientation alone is not enough: a landscape photo of a man with a phone
is not a bakery hero. And looking is easy to get wrong: on the first real run the agent scrolled a
contact sheet in four slices, reported that it had checked every photo, and still described most of
them wrongly (it called a row of cupcakes "bread and butter on a work table" and made it the hero).
The likeliest cause: that session ran a model without image support (in Vibe, no
`supports_images = true` in its `[[models]]` entry), so no image ever reached it and it described
photos it had not seen. Scrolling in slices may have added to it.

**First, can this session see images?** If you do not know which model the session runs, ask the
user. Read its `[[models]]` entry in `~/.vibe/config.toml`. Without `supports_images = true`, do
not build the sheet: write "uses by orientation only, not checked by eye" above the credits table,
assign by orientation, and tell the user to run this step again after switching with `/model` to a
model that has it (for example Mistral Large 4 or Medium 3.5). A screenshot tool that returns an error or
"too large to process" also means you did not see it.

With image support, build the sheet so a photo cannot be mixed up with its neighbour:

- Write `<project-dir>/contact-sheet.html` with `write_file`: a grid of 4 columns, one `<figure>`
  per photo, `<img src="images/<file>">` 300px wide and 220px high with `object-fit: contain`, and
  a large tile number (1, 2, 3 …) plus the filename as `<figcaption>` directly under each image.
- Below the grid, a numbered list: tile number, filename.
- Take **one** screenshot of the whole sheet, not slices. Each row of 4 is about 210px high, so set
  the window height to about 210 × rows + 200 (2400 fits 32 photos). Absolute paths; on Linux the
  binary is `google-chrome` or `chromium`:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --hide-scrollbars --window-size=1400,2400 --screenshot=<project-dir>/contact-sheet.png file://<project-dir>/contact-sheet.html
```

Open the PNG with `read_file`. Prefer it to browser tools: the headless screenshot needs no
extension and shows the whole sheet at once, and a browser-tool screenshot reaches the model the same
way, so it needs the same image support. Describe each tile by its number first, then
look the filename up in the list; never describe a filename from memory. Before writing the
credits, look again at every photo you are about to name as a primary (hero, first card, workshop,
about, shop front) and confirm its description matches. Then delete both files:

```bash
rm <project-dir>/contact-sheet.html <project-dir>/contact-sheet.png
```

If neither way shows you the images, say so plainly: write "uses by orientation only, not checked
by eye" above the credits table, and ask the user to look at the photos before stage 1. Never
describe a photo you have not seen; an Unsplash URL slug is a hint, not a check.

**5. Assign a use** to each photo from what it shows, its orientation and the sections in prompt 1
(landscape for the hero and wide strips, portrait for cards). Put the subject in the Use column
("cake card — layered cream cake"). Name one primary photo per section and the rest as alternates;
mark a photo that fits no section as "spare — <why>" so the build skips it. If an orientation or a
subject the sections need is missing, say which, and adjust prompt 1 instead of asking for photos
that are not there (for example: build the campaign strip from portrait crops, or shorten it).

**6. Choose the design.** Follow `references/design-choice.md`: three mock-ups from systems that suit this
type of site, with the project's own photos and matching open-licence fonts; the user picks one. That file
says when to skip it. Wait for the choice before you go on.

**7. Fit prompt 1.** Write the chosen design into it. Name the hero file and the primary photo per section in it. Check the hero
block in prompt 4 against the hero photo: a full-bleed photo needs `core/cover` or the hero
carousel, not `aludra/hero-split` (see the table in step 2), so fix that line too. Check that no
placeholder is left, as in step 2.

**8. Commit:**

Check `git -C <project-dir> status --short` first (the contact sheet and the mock-ups must not be in it), then stage only
the photos, the credits and the prompts (a folder argument, not `-A`, so nothing else slips in):

```bash
git -C <project-dir> add images PROMPTS.md
git -C <project-dir> commit -m "chore: add photos and credits"
```

Push only if the project has a remote and the user asked for it.

**9. Report** the chosen design and fonts, the primary photo per section, the spares and why, whether the photos were checked by
eye, the names to check, any missing orientation or subject, and how prompts 1 and 4 changed, then
the command and prompt 1 for stage 1. Ask the user to open the primaries before stage 1: the build
writes alt text and picks crops from these descriptions, so a wrong one ends up on the page.

## Files

| File | What it is |
|------|------------|
| `assets/PROMPTS.template.md` | Stage plan with prompts 1–8, a status table and "why it is written this way" notes, Mode A and Mode B variants for stage 4 |
| `assets/AGENTS.template.md` | Project `AGENTS.md`: paths, section rhythm budget, tooling guardrails, review and commit rules |
| `assets/README.template.md` | Project README holding the brief |
| `assets/CREDITS.template.md` | Image credits table |
| `assets/gitignore.txt` | `.gitignore` for a theme project (node_modules, vendor, sentinel logs, mock-ups) |
| `references/design-choice.md` | How to choose the design from three mock-ups (step 7, point 6) |
| `scripts/resize-images.sh` | Resizes `images/` to at most 1600px wide (macOS `sips`) |
| `scripts/fetch-photos.mjs` | Optional: searches Unsplash (with an `UNSPLASH_ACCESS_KEY` in the project's `.env`) and Openverse (no key), makes a numbered contact sheet, and downloads only the chosen photos into `images/` (step 7) |

A filled-in example of this setup, with every run recorded, is the
[Architect Demo `PROMPTS.md`](https://github.com/imagewize/architect-demo/blob/main/PROMPTS.md).
