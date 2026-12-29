# Step 3, only when needed

Step numbers, `SKILL_DIR` and file paths mean the same as in `SKILL.md`.

## HTTPS

The check in step 3 printed `000`, or `home` starts with `http://`.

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

## Playwright and previewing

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
