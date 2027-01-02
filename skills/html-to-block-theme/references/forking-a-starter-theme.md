# Forking a Starter Theme (e.g. Aviendha) for a Client Theme

When a conversion should start from an existing starter theme instead of an empty folder — on the
Imagewize stack that is **Aviendha** (`~/code/aviendha`, a GitHub template repository) — fork it
and rename it. Never ship a client theme that still calls itself `aviendha`.

## Which starter: Aviendha or Winespring

| Brief | Start from | Why |
|---|---|---|
| Brochure, portfolio, service, blog | **Aviendha** (`~/code/aviendha`) | General starter, no store templates |
| Online shop (WooCommerce) | **Winespring** (`~/code/winespring`) | Same lineage, focused on stores: WooCommerce block templates, three style variations (`store`, `skincare`, `twilight`), six page patterns, and `winespring/` already offered to Waygate |

Everything below applies to both: read `winespring` wherever the text says `aviendha`, and run the
rename on the Winespring copy. Leave Winespring's guarded WooCommerce code (`function_exists()` checks) in place
rather than stripping it. Winespring ships only six
patterns, so for a larger page library pair the fork with Aludra, or add patterns of your own under
the fork's slug prefix and extend the `waygate_pattern_prefixes` filter in its `functions.php`.
Never run anything inside `~/code/winespring` itself either.

## 1. Create the fork

- Preferred: on GitHub, **Use this template → Create a new repository** for Aviendha, then in the
  new repo run **Actions → "Rename theme from template" → Run workflow**. GitHub fires no workflow
  event at template creation, so this one step is manual. Review and merge the PR it opens.
- Working locally: run the fork script. It copies the starter without its build output, renames
  every identifier and the logo files, resets the version to `1.0.0` and fails when an old name is left
  in the code. It reads the starter and writes only to the folder the prompt names; that folder must be
  new or empty:

  ```bash
  node <this skill's folder>/scripts/fork-theme.mjs --from=/abs/aviendha --to=/abs/project/theme-acme --name="Acme" --description="Block theme for Acme."
  ```

  The slug comes from the name; pass `--slug=` for another one. This replaces section 2. Go on with
  sections 3 and 4, which are still done by hand.

  Then check that the fork has everything the starter has. Run both and compare the lists:

  ```bash
  ls -A ~/code/aviendha
  ls -A <new-theme-dir>
  ```

  Only `.git`, `node_modules`, `vendor` and sentinel logs may be missing. A fork without
  `package.json` cannot run sentinel, one without `composer.json` / `phpcs.xml` cannot run PHPCS,
  and one without `AGENTS.md` / `CLAUDE.md` loses the instructions for the next agent — the script
  stubs `CLAUDE.md`, but `AGENTS.md` and `.agents/` must still be rewritten by hand (step 3).

**Never run anything inside `~/code/aviendha` itself** (no `npm install`, no sentinel, no edits).
It is the upstream starter. Tools write logs into the folder they run in, and those files end up in
the starter repository.

## 2. Rename every mechanical identifier

`fork-theme.mjs` has done this. Follow the steps below only when the script cannot run.

`aviendha` / `Aviendha` → the new slug / name, everywhere except the lineage docs in step 3:

- CSS class prefixes and keyframes: `aviendha-header`, `aviendha-eyebrow`, `aviendha-header-edge`, …
- PHP namespace and function prefix: `aviendha_*`, `Aviendha\…`
- Text domain (`Text Domain: aviendha`, `load_theme_textdomain( 'aviendha' )`)
- PHPCS prefix rule in `phpcs.xml(.dist)`
- Composer and npm package names (`composer.json`, `package.json`)
- Logo filenames in `assets/logos/` (`aviendha-rose-*.svg`) and every reference to them
- `languages/` text-domain files

Do it in this order, one plain command per step. Bulk in-place edits (`sed -i` pipelines, `xargs`,
shell loops) get blocked by repo command rules and session approval systems, so use the editor's
exact-string replace, one expression at a time.

1. **List the affected code files with one grep.** Cover php, css, html, json, xml and js; exclude
   the lineage docs (`CHANGELOG.md`, `README.md`, `readme.txt`) and the instruction files
   (`AGENTS.md`, `CLAUDE.md` — rewritten in step 3, not renamed), `node_modules` and `vendor`.
   Keep the list as command output; do not redirect it into a temp file inside a compound command.

   ```bash
   grep -rli "aviendha" --include="*.php" --include="*.css" --include="*.html" --include="*.json" --include="*.xml" --include="*.js" --exclude="CHANGELOG.md" --exclude="README.md" --exclude="readme.txt" --exclude="AGENTS.md" --exclude="CLAUDE.md" --exclude-dir=node_modules --exclude-dir=vendor <new-theme-dir>
   ```

2. **Apply the renames most-specific first**, each as its own exact-string replace over that list:
   - `Aviendha\` (with the backslash) → the new namespace, e.g. `ScarpaClassica\`
   - `aviendha_` → `new_slug_` (PHP function prefix)
   - `aviendha-` → `new-slug-` (CSS class prefixes, text domain, slugs, logo filenames in references)
   - bare `aviendha` → `new-slug` (composer and npm package names, URIs)
   - `Aviendha` → the new display name, only in display strings, by hand afterwards (step 4)
3. **Rename the logo files** with `mv` so they match the renamed references.
4. **Rewrite the `style.css` header by hand**: Theme Name, Description, Version `1.0.0`, and one
   lineage comment, `Forked from the Aviendha starter theme`.
5. **Verify.** This grep must return nothing except that one lineage comment:

   ```bash
   grep -rni "aviendha" --include="*.php" --include="*.css" --include="*.html" --include="*.json" --include="*.xml" --include="*.js" --exclude="CHANGELOG.md" --exclude="README.md" --exclude="readme.txt" --exclude="AGENTS.md" --exclude="CLAUDE.md" --exclude-dir=node_modules --exclude-dir=vendor <new-theme-dir>
   ```

   Prose hits in doc comments count. Every identifier, slug, class, text domain and package name
   must be gone.

Keep renames sequential, never parallel, so a `git add` cannot race a `git commit`.

## 3. Lineage docs keep the name; instruction files get rewritten

Two different kinds of files ship with the starter, and they are treated differently:

- **Lineage docs** — `CHANGELOG.md`, `README.md`, `readme.txt`, `LICENSE.md`. Do NOT rename inside
  them; they should still name Aviendha as the theme's lineage. But reset the version to `1.0.0`
  in `style.css`, `readme.txt`, `package.json` and `CHANGELOG.md`.
- **Instruction files** — `AGENTS.md`, `CLAUDE.md`, `.agents/`. Agents load these, so the starter's
  copy must not survive the fork: a `CLAUDE.md` that says the theme ships no patterns, or that
  describes the starter's demo site and release steps, sends a later session down the wrong path.
  `fork-theme.mjs` replaces `CLAUDE.md` with a short stub that imports `AGENTS.md`, and **fails
  while `AGENTS.md` or `.agents/` still contain the starter's name** — rewrite them for the fork
  before building: the fork's own paths, demo site, spacing budget, release steps and code-review
  rules. `.agents/code-review.md` is rewritten the same way, not kept from the starter. A lineage
  note ("Forked from the Aviendha starter theme") belongs in the README and `style.css`, never in
  an instruction file.

## 4. Hand-finished bits the rename cannot do

- Rewrite `AGENTS.md` and `.agents/` for the fork (step 3) — `fork-theme.mjs` fails while they still name the starter
- `style.css` header: Theme Name, Theme URI, Description, Tags
- Replace `screenshot.png` and redraw the logo mark in `assets/logos/`
- Give the fork its own palette in `theme.json` (or a `styles/*.json` variation) from the source
  design's locked tokens
- Add a `patterns/` directory if the conversion needs patterns — then validate every pattern
  with the wp-pattern-sentinel harness already wired in `package.json` (step 5 below)
- Version `style.css` by file time, not theme version: in `functions.php`, the `wp_enqueue_style()`
  for `get_template_directory_uri() . '/style.css'` takes
  `(string) filemtime( get_template_directory() . '/style.css' )` as its version. With the theme
  version the URL never changes while you work, the browser keeps the old file, and a correct fix
  looks broken. (Aviendha's `woocommerce.css` enqueue already does this.)
- When the fork lives in a subfolder of a demo or project repository, its `.github/workflows/` do
  not run: GitHub only reads workflows from the repository root. Run phpcs and sentinel locally and
  say so in the PR, or copy the workflows to the root with `working-directory` set to the fork.

## 5. Validate every pattern with wp-pattern-sentinel (already in `package.json`)

Aviendha ships no patterns itself, but its `package.json` carries the
`@imwz/wp-pattern-sentinel` dependency and the `validate` / `validate:file` / `validate:new`
scripts, so the fork inherits a working browser-based pattern validator the moment it adds a
`patterns/` directory. **Use it — do not re-invent pattern checking, and do not rely on
`wp pattern validate` alone:** its PHP `parse_blocks()` pass never runs Gutenberg's
JavaScript `save()` serializer, so issues only the JS serializer produces (class ordering,
attribute defaults like a block's own `align`, auto-injected styles) pass that check but
still fail block validation in the real editor. Sentinel catches those by launching a real
browser, logging into WP admin, inserting the pattern into a draft page, saving it, and
reading back the actual validation/content-mismatch result.

Setup once per fork, **in the fork's own directory** (never in `~/code/aviendha`, see step 1),
then run **after every batch of pattern edits, not just once at the end** (see "Batch fixes
between runs" below):

```bash
cd <new-theme-dir>
npm install
npm run setup                                  # npx playwright install chromium, once

npm run validate                               # sentinel --log patterns/ — whole directory
npm run validate:file -- patterns/hero.php     # sentinel — single file
npm run validate:new                           # only patterns changed since the last run
```

On the Imagewize stack, prefer the `--trellis` form against the real Trellis VM demo install
— never a standalone `--url`, since the demo VM is the WordPress instance the patterns are
actually exercised against (swap `--subsite` for the fork's own subsite slug):

```bash
sentinel --trellis --trellis-dir=$HOME/code/imagewize.com/trellis \
  --site=demo.imagewize.com --subsite=<new-slug> patterns/                # everything
sentinel --trellis --trellis-dir=$HOME/code/imagewize.com/trellis \
  --site=demo.imagewize.com --subsite=<new-slug> patterns/my-pattern.php   # single file
```

**Local Valet site.** `wp valet new` always provisions the admin user `admin` with password
`admin`. Either pass `--url=https://<site>.test --user=admin --pass=admin`, or (preferred, since
credentials on the command line can trip a session's approval system) put `WP_URL`, `WP_USER` and
`WP_PASS` in a `.env` in the directory sentinel runs from. Sentinel reads it automatically, so you
pass only the paths. Add `.env` to the fork's `.gitignore` and never commit it.

**One run for patterns and parts.** A fork also ships template parts (`parts/*.html`), and their
blocks can fail validation while `patterns/` passes (seen on a fork: `footer.html` and
`header-dark.html`). Pass both directories in one run instead of one run per directory, and use
`--concurrency` (see the sentinel README); add `--cache` on re-runs after a pattern change:

```bash
node_modules/.bin/sentinel --log --concurrency=6 patterns/ parts/
```

Each run takes 40–60 s, so start it as a **background process** and keep working. When it
finishes, read the whole output and the exit code: the `Passed: N / Failed: 0` summary plus the
`sentinel-*.log.json` is the evidence for the gate (`verification-before-completion` applies).

**Background and parallel work.**

- Any check over ~30 s (sentinel, a full PHPCS run, screenshot rounds at 1440 and 390) runs in the
  background while you continue with file work. Read the result before claiming the gate passed.
- Independent read-only passes (code review of the fork diff, security scan, `html-page-review`
  measurements) can run as subagents in parallel with the build agent, each given only the
  context it needs.
- Never run two writes to the same files at once. Sequence commits: `git add`, then
  `git commit`, never in parallel.
- Tool hygiene while a run is in flight: copy process IDs from the tool output, never retype
  them, and use the edit tool, not `sed`, for values containing `|` (see
  [the tool-hygiene note](../../../docs/install.md#tool-hygiene-edit-tool-process-ids-signatures)
  in `docs/install.md`).

**Batch fixes between runs.** A run takes 40–120 s, so one run per edit multiplies the wait and a
fix for one failure can break another. Collect all findings first — sentinel output, PHPCS,
`html-page-review` notes, code review — fix them in one pass, then start one background sentinel
over `patterns/ parts/`. Do not start a second run until the first has been read in full; after a
failure, fix every failure from that run before re-running.

**Failures seen on forks.**

- `fontSize` preset attributes fail on WP 7.x (deprecated serialization). Write
  `"style":{"typography":{"fontSize":"var:preset|font-size|x-small"}}` or drop the attribute.
- An empty `wp:navigation` block falls back to the page list. Give it a `ref` or explicit links.

The full list of serialization gotchas — wrong form, right form, sentinel symptom — is in
`block-serialization-gotchas.md` in this directory; read it before writing patterns or parts.

Sentinel writes a `sentinel-<timestamp>.log.json` into the current directory on every run. Add
`sentinel-*.log.json` to the fork's `.gitignore` before the first run, so the logs are never
committed.

Sentinel validates against a real WordPress, so the site it uses must have every plugin the
patterns need active. For a Mode B theme that is Aludra (see `references/composing-with-aludra.md`),
otherwise every `aludra/*` block fails.

## 6. Connect the fork to a site and verify

Activate the renamed theme on the local WordPress from `references/local-environment.md`
(Valet for client/shared-hosting sites, Trellis VM for pro sites):

```bash
# Valet
ln -s <new-theme-dir> "$HOME/code/<site>/wp-content/themes/<new-slug>"   # or cp -r for a one-off copy
wp theme activate <new-slug> --path="$HOME/code/<site>"
# Trellis: theme lives at ~/code/<site>/site/web/app/themes/<new-slug>
trellis vm shell --workdir /srv/www/<site>/current -- wp theme activate <new-slug> --path=web/wp
```

Use `$HOME`, not `~`, in `--path=`: the shell does not expand `~` after `=`, so
`--path=~/code/<site>` points at a folder literally named `~`.

A symlink keeps the site in step with the repository while you work. Copy instead when the site
must not change while the theme is being edited.

Then confirm: `wp theme list` shows the new name as active, no `aviendha` string remains in the
active theme's code files, the front page renders, and `debug.log` stays clean with `WP_DEBUG` on.
