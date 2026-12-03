---
name: vibe-project-prep
description: "Prepare a repository for an agent session: clean-tree and branch prep, then audit the user and project Vibe config.toml and recommend a minimal permission baseline by project type (theme, plugin, Trellis, shared host). Flags over-broad allowlist entries, missing denylist items, stale skill_paths and a project allowlist that silently replaces the user one. Use when starting a branch, onboarding a new project to Vibe, or after changing ~/.vibe/config.toml."
user-invocable: true
metadata:
  version: "1.1.0"
  source: "github.com/imagewize/windfinder skills/vibe-project-prep"
---

# Vibe project prep

Two jobs, in order: put the repository on a clean working branch, then check that the
agent's permission settings fit the project. The skill reads and recommends. It never edits
`~/.vibe/config.toml` or a project `.vibe/config.toml` without the user approving the exact
change, and it never prints secrets from either file.

## 1. Branch prep

Run these as separate plain commands and read each result.

1. `git status` — the tree must be clean. If it is not, stop and show the user what is
   dirty; do not stash or discard.
2. `git branch --show-current` — if already on a work branch, ask whether to continue on it.
3. `git fetch` then `git pull --ff-only origin main` (use the repo's default branch).
4. `git switch -c <type>/<short-name>` with the repo's convention (`feat/`, `fix/`, `docs/`).
5. Read the repository's `AGENTS.md` or `CLAUDE.md` for commit rules, changelog and release
   rules, and report the ones that affect this branch (for example "no AI attribution",
   "record every change in CHANGELOG.md").

## 2. Settings audit

Read, with the file-reading tool, in this order: the user config (`~/.vibe/config.toml`),
then `.vibe/config.toml` in the project if it exists. Do not read `.env` files.

### Facts to hold in mind

- A project `.vibe/config.toml` is merged over the user one, but **a list key such as
  `[tools.bash] allowlist` is replaced, not appended**. A project file that lists three
  entries removes every entry from the user file. Any project-level allowlist must restate
  the baseline, or be left out so the user list applies.
- The `denylist` is checked before the `allowlist`.
- `denylist_standalone` refuses bare interpreters (`python3`, `bash`, `sh`) so the agent
  cannot route around the allowlist with `python3 -c`.
- The shell tool checks every path written in a command against the outside-workdir
  boundary. Directories are opened with `vibe-path:directory_recursive:<abs path>` entries.
  On macOS both `/tmp` and `/private/tmp` need an entry.
- `max_write_bytes` and `max_read_bytes` are accepted by the schema but ignored at runtime.
  Flag them if present.
- Config edits apply live or with `/reload`.

### Checks

Report each as OK, WARN or FIX with the exact key and entry:

1. **Stale `skill_paths`.** Each entry must resolve to a real directory.
2. **Broad entries.** `wp *`, `ssh`, `npx`, `node`, `rm`, `curl`, `composer`, `npm run`
   execute arbitrary things. WARN, and say what holds each in check (denylist items, a
   separate tool permission, production reached only through another tool).
3. **Denylist gaps.** Expect at least: `sudo`, `rm -rf` (and `-fr`, `-Rf`),
   `git push --force` and `-f`, `git reset --hard`, `git clean -f`, `git branch -D`,
   `chmod -R`, `dd if=`, `shutdown`, `reboot`. Report which are missing.
4. **Standalone interpreters.** `denylist_standalone` should include `python`, `python3`,
   `bash`, `sh`.
5. **Secret files.** `[tools.read_file] denylist` should cover `.env`, `**/*.pem`,
   `**/id_rsa*`, `**/.ssh/**`, `**/.aws/**`, `**/*credentials*`, `**/*secret*`.
6. **Opened directories.** Never all of `~/.vibe` (it holds API keys). Prefer the session
   scratchpad parent `~/.vibe/logs/session/unified` and exact entries for single files.
7. **External tools.** MCP tools reaching client or production systems belong at
   `permission = "ask"` in that project's file, not `"always"`.
8. **Project allowlist replacement.** If the project file sets an allowlist, compare it to
   the user list and report how many user entries it drops.
9. **Dead keys.** Deprecated or ignored keys that produce startup warnings.

### Stalls and timeouts (from the log)

`~/.vibe/logs/vibe.log` is where API-side stalls show up. Read it with grep, never print the whole
file:

```bash
grep "Retrying model completion" ~/.vibe/logs/vibe.log
grep -c "ClassifierTimeout" ~/.vibe/logs/vibe.log
```

- `StreamStalledError` — no model output within `api_timeout` seconds — blocks the session for
  that whole time. With `api_timeout = 720.0` one stall costs 12 minutes; a value around 120–180 s
  makes a stall cost 2–3 minutes instead. The risk of a lower value is slow long generations, so
  the value stays the user's decision.
- HTTP 520 and 504 from in front of the API retry on a flat 30 s backoff (520) or under 1 s (504)
  and surface as 502-style errors in the UI. `ReadError`/`ConnectError` drops retry on their own.
- `smart_approve` `ClassifierTimeout` events (10 s each) are harmless: they only add approval
  latency while the API is degraded.

The full write-up is in `docs/install.md` ("Stalls, timeouts and retries").

### Baseline by project type

Recommend only what the project's work needs. Use placeholders (`/Users/user-name/...`,
`example.com`); never copy real hostnames or client paths into a recommendation that will be
committed.

| Project type | Add on top of read-only defaults |
|---|---|
| Block theme | `php -l`, `npx phpcs` or `vendor/bin/phpcs`, `npm run`, `node`, `magick`, `wp option get`, `wp plugin list`, `wp theme list` |
| Plugin | the theme set plus `composer`, `vendor/bin/phpunit`, `wp plugin list` |
| Trellis / Bedrock | the plugin set plus `trellis vm shell`; Trellis, SSH and deploy commands stay at `ask` |
| Shared-host client site | read-only `wp` subcommands only, SSH at `ask`, no deploy commands allowlisted |
| Docs or marketing | read-only git and file commands, `gh pr` read commands, no `npm`/`composer` |

### Demo-flow allowlist

When the project is a demo or client theme set up with `demo-project-setup`, also recommend the
commands the flow repeats on every run: the sentinel run in the theme folder (`npm run validate`
there), `wp rewrite flush`, `wp plugin install`, `wp plugin activate`, the seed script in the
project's `scripts/`, and the read-only `wp post` / `wp term` / `wp option get` calls. Entries
must stay plain single commands: no shell loops, no command substitution, no credentials on the
command line. Destructive commands (`--force` deletes, a DB reset) stay off the list. A project
allowlist replaces the user one (see the facts above), so the proposed project file restates the
user baseline plus these entries.

## 3. Report

Output in this shape:

1. Branch: name, base commit, clean or not, rules found.
2. Findings table: severity, key, entry, why, suggested change.
3. A proposed project `.vibe/config.toml` only when the project needs settings the user
   file lacks. State that it replaces list keys, and include the full baseline in it.
4. Ask which changes to apply. Apply only those, back up the file first with `cp`, and
   re-read it to confirm it still parses.

## Do not

- Do not suggest `permission = "always"` for a shell tool.
- Do not allowlist `python3`, `bash` or `sh` standalone.
- Do not widen an entry to remove a single prompt; add the narrow command instead.
- Do not put secrets, real hostnames or SSH users in any file this skill proposes.
