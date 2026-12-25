---
name: project-preflight
description: "Check that this machine has the tools a WordPress project needs before work starts, and show the result: one table with every check (OK, WARN, MISSING, NOT CHECKED or SKIPPED), the install command for what is missing, and a verdict (Ready, Ready with gaps, Not ready). Checks only what the chosen environment (Valet, DDEV, Trellis, existing site) and base theme need: Node, Chrome, WP-CLI, PHP, Composer, a database server, starter theme checkouts. Read-only, installs nothing. Use before a new demo, theme or plugin project, on a new machine, when picking up an existing project, or when the user asks whether everything is installed. demo-project-setup runs it in step 1."
user-invocable: true
allowed-tools:
  - read_file
  - bash
metadata:
  version: "1.0.0"
  source: "github.com/imagewize/windfinder skills/project-preflight"
---

# Project preflight

Shows whether this machine is ready for a project, before any work starts. It reads and reports: it
installs nothing, starts no services and writes no files.

## 1. What to check for

Two choices decide which checks apply:

- **Environment:** `valet`, `ddev`, `trellis` or `existing`.
- **Base theme:** `aviendha-mode-b`, `winespring-mode-b`, `core-blocks-mode-a` or `elayne-child`. A
  plugin, or a theme that already exists, has none.

Take them from the first source that has them: the skill that called this one, the user's request, the
project's `setup.yml`. Otherwise look at the project folder: `.ddev/` means `ddev`, `trellis/` means
`trellis`. Still unknown: run the checks for every project, mark the others SKIPPED ("not chosen yet")
and say so. Do not guess a choice.

## 2. Run the checks

Run only the rows that apply, one plain command per call. "Blocks setup" says whether the project's
folder and local site can be made without the tool.

| Applies to | Check | Good when | Needed for | Blocks setup | Install (macOS) |
|------------|-------|-----------|------------|--------------|-----------------|
| every project | `git --version` | prints a version | repository, commits | yes | `xcode-select --install` |
| every project | `node --version` | 22 or later | page review, photo search | no | `brew install node` |
| every project | `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --version` | prints a version | screenshots, contact sheets | no | `brew install --cask google-chrome` |
| every project | `php --version` | prints a version | PHP checks | no | `brew install php` |
| every project | `composer --version` | prints a version | coding standards | no | `brew install composer` |
| `valet` | `valet --version` | prints a version | local site | yes | `composer global require laravel/valet`, then `valet install` |
| `valet`, `existing` | `wp --version` | prints a version | local site | yes | `brew install wp-cli` |
| `valet` | `wp package list --fields=name` | lists `aaemnnosttv/wp-cli-valet-command` | `wp valet new` | yes | `wp package install aaemnnosttv/wp-cli-valet-command:@stable` |
| `valet` | `mysqladmin ping` | `mysqld is alive` | site database | yes | `brew install mariadb`, then `brew services start mariadb` |
| `ddev` | `ddev --version` | prints a version | local site | yes | `brew install ddev/ddev/ddev` |
| `ddev` | `docker info` | shows a server | local site | yes | a Docker provider such as OrbStack or Docker Desktop |
| `trellis` | `trellis --version` | prints a version | local site | yes | `brew install roots/tap/trellis-cli` |
| `aviendha-mode-b` | `ls -d ~/code/aviendha` | exists | block theme | no | `git clone https://github.com/imagewize/aviendha.git ~/code/aviendha` |
| `winespring-mode-b` | `ls -d ~/code/winespring` | exists | block theme | no | `git clone https://github.com/imagewize/winespring.git ~/code/winespring` |
| `aviendha-mode-b`, `winespring-mode-b` | `ls -d ~/code/aludra` | exists | blocks, prompts | yes | `git clone https://github.com/imagewize/aludra.git ~/code/aludra` |
| `elayne-child` | `ls -d ~/code/elayne` | exists | parent theme | no | `git clone https://github.com/imagewize/elayne.git ~/code/elayne` |
| GitHub repository asked for | `gh auth status` | logged in | repository on GitHub | no | `brew install gh`, then `gh auth login` |

On Linux or Windows, name the missing tool and leave the macOS command out. The Chrome path differs
there too: on Linux check `google-chrome --version` or `chromium --version`.

## 3. Read each result

| Result | When |
|--------|------|
| OK | the check passed; give the version when there is one |
| WARN | the tool is there but not usable as it is: too old, not running, not logged in, or it stops for a password |
| MISSING | `command not found`, `No such file or directory`, or the package is not in the list |
| NOT CHECKED | the check applies but could not run, for example because access to the folder was denied |
| SKIPPED | the check does not apply; give the reason |

An error is not always MISSING:

- `valet --version` that stops at `sudo: a password is required`: WARN, Valet is installed. The user
  runs `valet trust` once in their own terminal. It covers only Homebrew's `bin/valet`; when
  `which -a valet` shows a Composer copy first, call the Homebrew path in full.
- `mysqladmin ping` or `docker info` that cannot connect: WARN, start the server or Docker first.
- Only Chromium installed: OK for `html-page-review` with `CHROME=<path>`, WARN for contact sheets.

Report only what a command printed in this session. A check that applies but did not run is NOT CHECKED,
never OK, MISSING or SKIPPED: give the user the command to run themselves.

## 4. Show the result

Always show the full table, also when everything passed, so the user sees what was checked:

```
Preflight: valet, aviendha-mode-b

| Check | Result | Needed for |
|-------|--------|------------|
| git | OK, 2.50.1 | repository, commits |
| Node 22+ | WARN, 20.11.0 is too old | page review, photo search |
| Valet | OK, 4.9.0 | local site |
| Aludra | MISSING | blocks, prompts |
| DDEV, Docker, Trellis | SKIPPED, environment is valet | – |

To fix:
1. Aludra (blocks setup): git clone https://github.com/imagewize/aludra.git ~/code/aludra
2. Node 22+ (needed for page review): brew install node

Verdict: Not ready
```

Skipped checks may share a row. Leave "To fix" out when there is nothing to fix, and list what blocks
setup first. End with exactly one verdict:

- **Ready** – every check that applies is OK.
- **Ready with gaps** – setup can go on, but something is missing, not checked or has a warning. Name the
  stage that needs it.
- **Not ready** – a check that blocks setup is MISSING or NOT CHECKED, or has a WARN that stops it (no database server,
  Docker not running). The `valet` password warning alone does not block: only HTTPS needs it.

Then:

- **Not ready:** stop, also when the user asked for no questions. After the user fixes it, run only the
  failed checks again and show the updated table.
- **Existing repository in Mistral Vibe:** say that `vibe-project-prep` checks the branch and the
  permission settings, which this skill does not.

## Do not

- Do not install, upgrade, start or log in to anything yourself: give the user the command.
- Do not print the contents of `.env` files, tokens or credentials.
