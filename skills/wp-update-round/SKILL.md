---
name: wp-update-round
description: "Use when running a WordPress update round — orchestrating before/after screenshots, diff comparisons, human approval, and production deployment for plugins, themes, or core updates. Works with Trellis/Bedrock sites and shared-host client sites using the wp-ops screenshot commands and per-site update manifests."
user-invocable: true
license: MIT
metadata:
  version: "1.3.2"
  source: "github.com/imagewize/windfinder skills/wp-update-round (Imagewize, MIT)"
---

# WordPress Update Round

> **Model note:** Update rounds involve running shell commands against live servers. Always verify commands before executing, and never proceed without explicit user approval for destructive or production-affecting operations.

Setup (requirements, manifest fields, example files, a dry run for a new site): [README.md](README.md).

Complete workflow for running WordPress updates safely: before/after screenshots, pixel diff comparison, human review, and production deployment. Uses `wp-ops update-snapshot` and `wp-ops update-compare` from the [wp-ops](https://github.com/imagewize/wp-ops) toolkit.

## When to use

- Running plugin, theme, or core updates on a WordPress site
- Managing updates for Trellis/Bedrock sites (Composer-based)
- Managing updates for shared-host client sites (wp-admin/WP-CLI)
- Creating a repeatable, auditable update process
- Generating before/after compare pages for client communication

**Not for:** Incident response (use `incident` from [warder](https://github.com/imagewize/warder)), general site audits (use `wordpress-plugin-audit`), or continuous deployment automation.

## Prerequisites

1. **wp-ops installed:** `brew install imagewize/tap/wp-ops` (v5.42.0 or later)
2. **Per-site manifest:** each site has an `update-manifest.yml` (see below) with host type, PHP/MySQL versions, URLs, SSH access, pages, masks and a skip list
3. **Playwright:** `update-snapshot` finds it next to its own script or in the current directory, otherwise it stops with "Playwright not found". Add it to the project repo (`npm install -D playwright && npx playwright install chromium`; check the theme's `package.json` first, and never add it to an upstream theme) and run wp-ops from that folder
4. **ImageMagick 7:** `brew install imagemagick` (for pixel diff)

## Two ways to call wp-ops

- **CLI:** `wp-ops <command> ...` — commands resolve by bare name (`wp-ops db-pull`, `wp-ops update-snapshot`). `wp-ops <command> --help` for flags.
- **MCP tools** (when the wp-ops MCP server is connected). Sites and environments come from the wp-ops site registry; environment keys are `development`, `staging`, `production`.
  - `wp_cli` — `site`, `env`, `args` as separate argv tokens **without** the leading `wp` and without `--path`, e.g. `wp_cli(site="example.com", env="production", args=["plugin","list","--update=available","--format=json"])`. Commands outside the read-only allowlist need `confirm: true`, only after the user approved that exact command.
  - `ssh_command` — `site`, `env`, `command` (a string), same `confirm` rule.
  - `db_backup` (`site`, `env`) streams a database export to the local machine; `db_pull` / `files_pull` sync production into development.
  - Catalog commands without their own tool (such as `update-snapshot`) run through `command_run(command="update-snapshot", args=[...])`.

`wp_cli` is an MCP tool, not a CLI command: there is no `wp-ops wp_cli`.

## Method

An update round follows this sequence. Each step is a separate command; work through them in order and stop at every approval point.

### 0. Preflight: read the manifest, list available updates

Read the site's `update-manifest.yml` first: host type, skip list, pages, masks, cache plugin.

**Trellis/Bedrock (Composer).** `composer.json` lives in the Bedrock `site/` directory, not the Trellis directory — for a `repo_subtree_path` site it is the subtree root itself (`composer_dir` in the manifest is relative to the repo root):
```bash
cd /path/to/project/site
composer outdated --direct
composer audit        # advisories for the locked packages; re-run after any update and keep the output in the round notes
```

**Shared host (WP-CLI over SSH).** `cd` into the WordPress root (or pass `--path`), since a non-interactive SSH session starts in the home directory:
```bash
ssh user@example.com 'cd ~/public_html && wp plugin list --update=available --format=json'
ssh user@example.com 'cd ~/public_html && wp theme list --update=available --format=json'
ssh user@example.com 'cd ~/public_html && wp core check-update --format=json'
```
MCP equivalent: `wp_cli(site="example.com", env="production", args=["plugin","list","--update=available","--format=json"])`.

Drop everything on the skip list. Flag **major version updates** (x.0.0), WooCommerce updates, page-builder updates, and anything with database migrations. These get manual review regardless of the screenshot result.

**Shared host with no SSH and no WP-CLI (FTP-only).** You cannot list pending updates from the server; the wp-admin "N updates available" badge is the only live count and cannot be read headlessly. Reconcile versions by reading the files themselves: for each plugin resolved locally (`wp plugin list --fields=name,version`), download its entry file over FTP (a few KB each), parse the `Version:` header, and diff the two sides — plus `wp-includes/version.php` (core) and the active theme's `style.css`. Also check **activation parity**: a plugin active on production but inactive in the sandbox (or sandbox-only mu-plugins like a mail catcher) is invisible to local testing — record the divergence, because no local screenshot will exercise it. Update counts that differ between environments ("14 there, 13 here") are normal once licence-locked, inactive, or one-side-only plugins are named by the probe.

### Fast path — one semver-safe package, no before-shots

If the round is exactly one minor/patch package whose changelog shows no migration and no security-relevant change, skip the local sync and the before/after screenshot steps (1–6) and run the short round instead.

**Never for WordPress core** (`roots/wordpress` in Composer, or `wp core update` on a shared host), at any bump size. A core release changes rendering for every page and is routinely security-relevant, so a core round always takes the local before/after layout check (steps 3 and 5; the step-1 production sync may be skipped only if the local database is already current) plus the step-9 production compare. `curl -sI` returning 200 proves the site is up — it says nothing about whether the layout survived:

1. **Apply locally** (step 4) and smoke-test: `curl -sI <local_url>/` must return 200.
2. **Back up production when the host has no atomic rollback** — on shared hosts the step-7 backup is mandatory even for one minor plugin. Trellis code rolls back atomically, so only a migration triggers a DB backup there.
3. **Deploy** (step 8). Run `trellis deploy` as a background process and poll its output — the on-server `composer install` regularly takes 10–15+ minutes (longer on aarch64), so never block on a short command timeout. Shared hosts: apply over `wp_cli`/`ssh` with `confirm: true` after approval.
4. **Verify with WP-CLI and a production layout check.** `wp_cli(site, env="production", args=["plugin","list","--update=available","--format=json"])` (or the theme/core equivalent) must no longer list the package, and `curl -sI https://example.com/` must return 200 (run the step 5b HTTPS check too). Then run the step-9 production-vs-local compare: `update-snapshot` production and local with the round's pages and masks, `update-compare` the two. Both sides run the updated code, so expect 0.000% apart from content drift — a flagged shot is something that died visually and no status check could see it.
5. **Record the round** (step 10), including the `composer audit` line and, for Trellis, the release ID from the deploy output.

Anything beyond that — several packages at once, a major bump (x.0.0), WooCommerce, a page builder, anything with a database migration, or a WordPress core update — takes the full path below.

### 1. Sync local environment

Your local copy must match production in code AND data, **including uploads**: a media file missing locally shows up as a change once it arrives.

**Trellis/Bedrock:**
```bash
wp-ops db-pull example.com production      # SSH, with URL search-replace
wp-ops files-pull example.com production   # uploads
```
(`wp-ops database-pull` is the Ansible-playbook variant of the DB pull.) MCP: `db_pull`, `files_pull`.

**Shared host (local sandbox: Valet, or DDEV on Windows, Linux and any machine without Valet).** Stream the dump to your machine; never write it to the client's server, and never put the database password on the command line (other users on a shared host can read it from the process list):
```bash
cd ~/code/site-sandbox
# DB credentials stay in a file on the server, e.g. ~/.my.cnf with a [client] section
ssh user@example.com 'mysqldump --single-transaction DBNAME' > dump.sql
wp db import dump.sql
wp search-replace 'https://example.com' 'http://example.test' --all-tables --precise
rsync -az user@example.com:public_html/wp-content/uploads/ wp-content/uploads/
```

On **DDEV** (set-up in `html-to-block-theme/references/local-environment.md`, Option C) the same steps run through `ddev`, from the project folder: `ddev import-db --file=dump.sql.gz`, `ddev wp search-replace 'https://example.com' '<URL from ddev describe>' --all-tables --precise`, `ddev import-files --source=<uploads dir>`. Use the URL `ddev describe` prints, which can carry a port when Valet or another server holds 80/443. Every later `wp …` command becomes `ddev wp …`. `wp-ops update-snapshot` runs on the host against that URL, from a folder that has Playwright (outside the WordPress tree).

Verify PHP parity:
```bash
ssh user@example.com 'php --version'               # production
php --version                                      # local (pin with: valet isolate php@8.x, or php_version in .ddev/config.yaml)
ddev exec php --version                            # DDEV container
trellis vm shell -- php --version                  # Trellis (Lima) VM
```

### 2. Pages and masks from the manifest

`update-snapshot` doesn't read the manifest; pass its `pages` and `mask` as flags. Either keep a `pages.txt` next to the manifest:

```txt
# One path per line; "name|/path/" sets the file name; # starts a comment
home|/
service|/our-service/
post|/blog/a-recent-post/
contact|/contact/
shop|/shop/
product|/shop/product/test-product/
cart|/cart/
checkout|/checkout/
```

or join the manifest lists into `--pages=/,/shop/,/contact/` and `--mask=.cookie-button,.latest-posts`. Use the same pages and masks for every run in the round.

For WooCommerce sites, always include cart and checkout. For sites with forms, include the form page.

### 3. Before screenshots

```bash
wp-ops update-snapshot http://example.test \
  --out=snapshots/before \
  --pages-file=pages.txt \
  --mask=".cookie-button,.latest-posts"
```

Default viewports are desktop (1920×1080) and mobile (390×844); add `--viewports=desktop,tablet,mobile` for tablet. Each page is scrolled through and its images decoded before capture, so two runs of an unchanged page are pixel-identical. Writes PNGs and `manifest.json` (HTTP status, page size, error per shot). Exits 1 if a capture fails or a page returns 400+.

Mask anything that changes on every load (rotating testimonials, "latest posts", countdowns). On WooCommerce product pages the related-products block rotates on every load (`ORDER BY RAND()`) — mask `section.related.products` from the first run or expect false flags. The Contact Form 7 CAPTCHA is masked by default (`--no-default-mask` to keep it). `--timeout` (default 60s) caps each capture.

### 4. Apply updates locally

**Trellis/Bedrock** (in `site/`):
```bash
composer update vendor/package --with-dependencies
```
If a Sage theme was updated, rebuild it **on the host** (the Trellis VM usually has no Node/npm), or the local site may 500:
```bash
cd web/app/themes/<theme>
composer install
npm install && npm run build
```

**Shared host** (local sandbox):
```bash
cd ~/code/site-sandbox
wp plugin update plugin-name --version=X.Y.Z
wp theme update theme-name
```

**Licence-bound plugins (EDD/upgrade APIs).** A premium plugin's update server often refuses a sandbox domain (the package URL embeds the licensed site) — `wp plugin update` fails with "Unauthorized" even though wp-admin offers the update. Get the exact zip from the vendor account and install it, so the local round still tests the real artifact:
```bash
wp plugin install ~/Downloads/plugin-x.y.z.zip --force
```
Then record that production takes the same update through wp-admin (or the vendor's updater), where the licence is valid.

For many updates, apply them in batches and run step 5 after each batch, so a change can be traced to the batch that caused it.

### 5. After screenshots + diff

```bash
wp-ops update-snapshot http://example.test \
  --out=snapshots/after \
  --pages-file=pages.txt \
  --mask=".cookie-button,.latest-posts"

wp-ops update-compare snapshots/before snapshots/after \
  --out=snapshots/compare-local \
  --title="example.com update, local"
```

This writes `snapshots/compare-local/index.html` (with `before/`, `after/`, `diff/`) — a self-contained compare page, flagged shots first. It does not open it. `--fuzz` (default 15%) sets the per-pixel color tolerance; `--threshold` (default 0.5%) is the changed-pixel share that flags a shot. Exits 1 when a shot is over the threshold or missing.

**Reading the diff:**
- **0.000%:** Nothing visible changed
- **Block of red:** Content/structure changed — investigate
- **Size changed + widespread red:** Page got taller/shorter; the change is at the first red area from the top
- **Scattered small red:** Animation, carousel, or lazy element not masked — add to `--mask` and re-capture both runs
- **Same page flags on every batch, no clear cause:** prove or rule out rotation before investigating the plugins. Shoot the *unchanged* page twice, seconds apart, and compare the two runs (`update-snapshot` + `update-compare` on the pair) — a similar magnitude on identical code means the page rotates on its own (WooCommerce related products do), not that anything regressed. Mask the rotating block; if the mask arrives after the round's before-shots, re-capture the before set with the mask so every run in the round is comparable.

**Important:** Screenshots only prove the page *looks* the same. They do NOT prove functionality (checkout, contact forms). Prove the order flow with `wp-ops checkout-check`, which walks shop > product > cart > checkout and can place a real local test order with an email oracle:
```bash
wp-ops checkout-check http://example.test \
  --product=/product/test-item/ \
  --category=/product-category/example/ \
  --place-order \
  --mailhog=http://localhost:8025 \
  --cleanup --wp="wp" --wp-dir=~/code/site-sandbox
```
On order-form-shaped shops (no product grid on the shop page — the shop is a landing page and products live under category archives) pass `--product`/`--category` explicitly. Quote-style or configurator products usually cannot be automated; leave those for one manual pass at the review gate (step 6).

### 5b. HTTPS and mixed-content check (production, after deploy)

Screenshots do not show an insecure resource that a browser quietly blocks. After any production round, and after any change to SSL, `WP_HOME`/`WP_SITEURL` or search-replace, check what the server actually serves:

```bash
# 1. Which certificate does the server present for this host? (-servername needed for SNI)
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -issuer -subject -dates

# 2. Does the chain verify without -k? Expect 200.
curl -sS -o /dev/null -w "%{http_code}\n" https://example.com/

# 3. Any http:// resources left in the HTML of each page in pages.txt?
for p in $(cat pages.txt); do
  echo "== $p"
  curl -sSL "https://example.com$p" \
    | grep -o -i -E "(src|href|action|poster|data-src|srcset)=[\"']http://[^\"' ]+" \
    | grep -v -E "w3\.org|schema\.org" | sort -u
done
```

Empty output from check 3 means no mixed content in the HTML. It does not see resources that CSS or JS load later, so on a page that changed, also open it with the browser's console (Playwright `page.on("console")` or Chrome DevTools) and look for "Mixed Content" messages. Fixes: `wp search-replace 'http://example.com' 'https://example.com' --all-tables --precise` (dry run first), or correct the theme/plugin that hard-codes http. A "connection reset by peer" on 1 or 2 right after an SSL change usually means the web server is still reloading; retry in a few minutes before changing anything.

### 6. Human review (approval gate)

```bash
open snapshots/compare-local/index.html
```

For each flagged shot, decide:
- **Looks fine:** Visual difference is acceptable (e.g., version number in footer)
- **Needs investigation:** Unexpected change — check what updated
- **Block:** Visual breakage — do not proceed to production

Write a one-line note summarizing the review, e.g. "WooCommerce 8.6.1 → 8.7.0, Contact Form 7 6.2.4.1 → 6.2.5. All pages 0.000%."

For major updates or any doubt, test functional paths manually: submit the contact form, add a product to the cart and reach checkout, run a gateway test. `checkout-check --place-order` (step 5) already proves the plain checkout flow on the sandbox; spend the manual pass on what it cannot cover — configurator/quote-style products, hosted-payment flows, and (with the client's OK after deploy) one real contact-form submission on production.

**Do not continue to step 7 without the user's explicit go-ahead.**

### 7. Back up production

**Trellis/Bedrock:** code rolls back atomically with `trellis rollback`, but the database does not. Take a DB backup when any update runs migrations (WooCommerce, page builders, major versions):
```bash
wp-ops db-backup example.com production
```
MCP: `db_backup(site="example.com", env="production")`.

**Shared host:** there is no atomic rollback. Always take both before applying (fill in the date and time in the file names), and confirm the files exist locally:
```bash
ssh user@example.com 'mysqldump --single-transaction DBNAME' > backups/example.com-YYYY-MM-DD-HHMM.sql
ssh user@example.com 'tar -czf - -C public_html wp-content/plugins wp-content/themes' > backups/example.com-code-YYYY-MM-DD-HHMM.tar.gz
```

### 8. Apply to production

**Trellis/Bedrock:**
```bash
git add site/composer.json site/composer.lock
git commit -m "Update plugin-name to X.Y.Z, theme-name to A.B.C"
git push                                   # Trellis deploys from the remote
trellis deploy production example.com    # background it; see the fast-path note on duration
```

Capture the deploy output line `main@<sha> deployed as release <timestamp>` — the release timestamp is what `trellis rollback` steps back through, and it belongs in the round log (step 10).

**Shared host:**
```bash
ssh user@example.com 'cd ~/public_html && wp plugin update plugin-name --version=X.Y.Z'
ssh user@example.com 'cd ~/public_html && wp theme update theme-name'
```
MCP: `wp_cli(site="example.com", env="production", args=["plugin","update","plugin-name","--version=X.Y.Z"], confirm=true)` — only after approval.

Then purge the page cache named in the manifest (from the cache plugin's admin bar or its own WP-CLI command, if installed) and run `wp cache flush` for the object cache.

Purging is not enough when the cache plugin also **combines or minifies CSS/JS** (WP Rocket minify, Autoptimize): it keeps serving asset files built from the *old* plugin versions after the update. Verify rather than assume — pull the live HTML, take a minified CSS URL from it, and check the response's `last-modified` is **after** the deploy time (a fresh cache key or new file size is the tell). Serving stale minified CSS against updated plugin markup produces broken UI with no error anywhere: real case, a 19-day-old cached GDPR-plugin stylesheet served against new markup made the cookie banner unreadable after an otherwise verified round.

### 9. Production verification

Compare production against **local after**, not against before — the question is "is live the same as what I tested?":

```bash
wp-ops update-snapshot https://example.com \
  --out=snapshots/prod \
  --pages-file=pages.txt \
  --mask=".cookie-button,.latest-posts"

wp-ops update-compare snapshots/after snapshots/prod \
  --out=snapshots/compare-prod \
  --title="example.com update, production"
```

On a matching stack, expect 0.000% on every shot. A non-zero diff usually means:
- Page cache wasn't flushed
- Different PHP/MySQL versions between local and production
- Content changed between testing and deployment

**Trellis rollback** (code, seconds, no restore needed):
```bash
trellis rollback production example.com
```
Restore the DB backup from step 7 only if a migration ran.

**Shared-host rollback:** restore the step-7 backups:
```bash
ssh user@example.com 'mysql DBNAME' < backups/example.com-YYYY-MM-DD-HHMM.sql
ssh user@example.com 'tar -xzf - -C public_html' < backups/example.com-code-YYYY-MM-DD-HHMM.tar.gz
```

### 10. Record the round

Append to the site's update log. For Trellis/Bedrock, the commit message is part of the record. For clients, send the compare page or key screenshots.

```markdown
## 2026-11-04 Update Round
- **Site:** example.com
- **Host:** Trellis
- **Updates:** WooCommerce 8.6.1 → 8.7.0, Contact Form 7 6.2.4.1 → 6.2.5
- **Local diff:** 0.000% all pages
- **Production diff:** 0.000% all pages
- **Duration:** 28m (local test: 12m, deploy: 2m, prod check: 5m, review: 9m)
- **Release:** `20261110074323` — Trellis release timestamp from the deploy output (Trellis hosts only)
- **Audit:** `composer audit` result after the update (Composer ≥ 2.4 runs it automatically on `composer update`)
- **Rollback:** `trellis rollback production example.com`
```

## The update-manifest.yml

Each site has a manifest that tells the round how to run. Ready-to-copy examples (placeholders — keep real hosts, users and skip lists in your own private manifests, never in this skill):

- [`examples/update-manifest.trellis.yml`](examples/update-manifest.trellis.yml) — Trellis/Bedrock site
- [`examples/update-manifest.shared.yml`](examples/update-manifest.shared.yml) — shared-host site
- [`examples/update-pages.txt`](examples/update-pages.txt) — page list for `--pages-file`

The shared-host example, inline:

```yaml
site: example.com
host: shared              # trellis | shared
webserver: apache
php: "8.4"
mysql: "8.0"
local: ~/code/example-sandbox
local_url: http://example.test
prod_url: https://example.com
ssh: user@example.com
wp_root: public_html      # WordPress root on the server, relative to the SSH home
skip: [page-builder, page-builder-woocommerce]   # never auto-update
cache: wp-rocket          # purge after update
pages: [/, /products/, /about/, /contact/, /shop/, /cart/]
mask: [.cookie-button, .latest-posts]
```

Optional fields: `pages_file` (a page list file instead of `pages`), `composer_dir` and `theme_build` (Trellis: where Composer runs and which theme to rebuild), `snapshots` and `backups` (where a round writes its folders), `rollback` (the exact rollback command).

The skill uses it to:
- Pick the host-specific commands (Trellis vs shared host)
- Build `--pages`/`--pages-file` and `--mask` for every snapshot run
- Leave skipped packages out of the round
- Get the SSH target and WordPress root for shared hosts
- Know which cache to purge

## Where manifests live

Keep manifests in a private location, e.g. `~/code/site-manifests/<site>/update-manifest.yml`, and copy or symlink them into each sandbox. For Trellis sites, `.vibe/update-manifest.yml` in the project works too — but only for **one site per repo**. When a repo hosts several sites as subtrees (`repo_subtree_path`, e.g. one Trellis repo serving both a flagship site and an `aseonomics/` subtree), the repo-root `.vibe/` belongs to the flagship site; keep the subtree sites' manifests in `~/code/site-manifests/<site>/` or at `<subtree>/.vibe/update-manifest.yml`. Remember `composer_dir` is relative to the repo root — the subtree root for subtree sites, not `site/`.

## Notes

- **Pull DB and uploads before step 3.** A missing image in local uploads shows up as a change once it arrives from production.
- **Parity:** pin PHP locally (`valet isolate php@8.x`, or `php_version` and `database` in `.ddev/config.yaml`) and match the host's MySQL/MariaDB version. Web server differences (Nginx vs Apache) rarely matter in practice.
- **No resizing:** tall pages stay full resolution; view them in the compare page, not in tools that downscale.
- **WooCommerce checkout:** screenshots of checkout need a test product/cart state. Build that against a demo store before relying on it.

## References

- [wp-ops update snapshot commands](https://github.com/imagewize/wp-ops/tree/main/scripts/updates) — the screenshot and diff scripts, flags and capture rationale
- [wp-ops README](https://github.com/imagewize/wp-ops#readme) — full wp-ops documentation
