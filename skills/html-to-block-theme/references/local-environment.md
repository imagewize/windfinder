# Local WordPress Environment for Preview & Verification

A generated theme is verified on a real local WordPress, not by reading files. Pick the setup that
matches where the site will live in production and what the machine can run — ask the user when
unclear. Default to Valet on macOS for client work, and to DDEV on Windows and Linux or wherever
Valet is not installed:

| | Option A — Laravel Valet (macOS default) | Option B — Trellis / Bedrock VM | Option C — DDEV (Docker; Windows, Linux, any OS) |
|---|---|---|---|
| Best for | Client sites that move to shared hosting, on a Mac | Pro/managed sites deployed with Trellis (e.g. Hetzner), like imagewize.com | Shared-host and FTP-only client sites on a machine without Valet; pinning PHP and DB to match the host |
| Local URL | `http://<site>.test` | `http://<site>.test` | `https://<site>.ddev.site` |
| WP root | `<parked-dir>/<site>/`, theme in `wp-content/themes/` | `~/code/<site>/site/web/wp`, theme in `site/web/app/themes/` (host files sync into the VM) | the project folder, theme in `wp-content/themes/` |
| WP-CLI | `wp <cmd> --path=<parked-dir>/<site>` | `cd ~/code/<site>/trellis && trellis vm shell --workdir /srv/www/<site>/current -- wp <cmd> --path=web/wp` | `ddev wp <cmd>` from the project folder (no `--path`) |
| Production path | Upload to the client's shared host | `cd ~/code/<site> && trellis deploy production <site>` (deploys from GitHub) | Upload to the client's shared host |

## Option A — Laravel Valet + WP-CLI (default for client sites)

```bash
valet park ~/code                  # once, if ~/code is not parked yet
cd ~/code
wp valet new <site-name>           # creates a WordPress install, served at http://<site-name>.test
wp valet new <site-name> --bedrock # same, but with the Bedrock structure (web root web/, themes in web/app/themes/)
```

Install and activate the generated theme:

```bash
cp -r <theme-slug> ~/code/<site-name>/wp-content/themes/
wp theme activate <theme-slug> --path="$HOME/code/<site-name>"
wp rewrite flush --hard --path="$HOME/code/<site-name>"
```

Use `$HOME`, not `~`, inside `--path=`: the shell does not expand `~` after `=`.

Useful Valet commands: `valet isolate php@8.x` pins the PHP version to match the target host,
`valet secure <site-name>` adds HTTPS, `valet links` lists the parked sites.

## Option B — Trellis / Bedrock VM (pro sites)

```bash
cd ~/code/<site>/trellis
trellis vm start                   # Lima VM (not Vagrant)
trellis vm shell --workdir /srv/www/<site>/current -- wp theme list --path=web/wp
# the theme is edited on the host at ~/code/<site>/site/web/app/themes/<slug> and syncs in
trellis vm shell --workdir /srv/www/<site>/current -- wp theme activate <slug> --path=web/wp
```

Production changes (nginx config, deploys) run via `trellis provision` / `trellis deploy` from the
Trellis directory or project root, never inside `shared/source/`.

## Option C — DDEV (Docker, any OS)

Needs Docker (Docker Desktop, Colima or OrbStack on macOS; Docker Desktop with WSL2 on Windows;
Docker Engine on Linux) and DDEV from <https://ddev.com/get-started/>. On macOS:
`brew install ddev/ddev/ddev` (the formula is in DDEV's own tap, not in core Homebrew). Run
`mkcert -install` once if DDEV asks to trust its local certificate authority.

**New site:**

```bash
mkdir <site-name> && cd <site-name>
ddev config --project-type=wordpress --php-version=8.2 --database=mariadb:10.11 --docroot=. --project-name=<site-name>
ddev start
ddev wp core download
ddev wp core install --url=<primary URL from ddev describe> --title="<Site>" --admin_user=admin --admin_password=admin --admin_email=admin@example.com --skip-email
```

DDEV writes `wp-config-ddev.php` (database credentials, and `WP_HOME` / `WP_SITEURL` taken from the
project URL) and includes it from `wp-config.php`, so nothing is edited by hand. Use the URL that
`ddev start` prints: the login is `admin` / `admin` as on a Valet site.

**Existing site (shared-host client, update rounds):**

```bash
rsync -a --exclude=wp-config.php user@example.com:public_html/ <site-name>/   # code, plugins, themes and uploads; never the host's wp-config.php
cd <site-name>
ddev config --project-type=wordpress --php-version=<host PHP> --database=mariadb:<host version> --docroot=. --project-name=<site-name>
ddev start
ddev import-db --file=dump.sql.gz            # or dump.sql
ddev wp search-replace 'https://example.com' "<ddev primary URL>" --all-tables --precise
```

`ddev import-files --source=<dir>` loads an uploads folder from a separate location. A dump comes
from `ssh user@example.com 'mysqldump --single-transaction DBNAME' > dump.sql`, with the database
credentials in a file on the server, never on the command line.

**Pin the versions to the host.** `php_version` and `database` in `.ddev/config.yaml` (set by the
flags above) make the sandbox match production whatever PHP the machine itself has: in testing the
host ran PHP 8.5 and `ddev exec php --version` printed 8.2. Check with `ddev exec php --version`
and the `database:` line in `.ddev/config.yaml`, then compare with the host's.

**Install the theme and run commands:**

```bash
cp -r <theme-slug> wp-content/themes/
ddev wp theme activate <theme-slug>
ddev wp rewrite flush --hard
ddev describe          # URLs, ports and database credentials
ddev stop              # frees the ports; the project folder and database stay
```

**Gotchas seen when testing (DDEV 1.25.6, macOS):**

- If another web server holds ports 80 and 443 (Valet does), DDEV picks other router ports and
  puts them in the URL, for example `http://<site>.ddev.site:30000` and `https://…:30001`. Always
  take the URL from `ddev describe`; do not type `https://<site>.ddev.site`. Alternatively stop
  Valet (`valet stop`) while a DDEV project runs.
- `WP_HOME` and `WP_SITEURL` come from the DDEV URL, so the site loads even before a
  `search-replace`, but URLs stored in post content and options still need it.
- Keep Node tooling (Playwright for `wp-ops update-snapshot`, `npm` for a theme build) outside a
  project whose docroot is the project root, or in the theme folder, so `node_modules` does not
  land in the WordPress tree. `update-snapshot` finds Playwright in the folder it runs from.
- A site on a plain `http://` DDEV URL is fine for `wp-ops update-snapshot` and `update-compare`;
  they only need a reachable URL.

## Verification on the local site (every option)

1. Theme activates with `WP_DEBUG` on and `debug.log` stays empty
2. Front page renders visually matching the source HTML — check at 390px and desktop widths
3. All patterns appear in the Site Editor inserter under their categories
4. No "unsupported block" warnings in the editor; browser console clean
5. `npx phpcs --standard=WordPress-Extra .` exits 0 in the theme directory

Then run the full `references/validation-checklist.md`.
