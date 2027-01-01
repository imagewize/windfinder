# Eval: wp-project-setup

Tests that a [`/wp-project-setup`](../../skills/wp-project-setup/SKILL.md) run produces the project it
promises: the folder with the brief, `AGENTS.md`, a `PROMPTS.md` with no leftover placeholders and all
nine status-table rows, a `setup.yml` with the confirmed choices, `INITIAL-PROMPT.md`, the photo scripts,
a first commit on `main`, and — with `--url`/`--site-path` — a local site that answers 200 with the plugins
active. Run it when you change the skill, before a release, or to compare models.

The full run uses a model and a local Valet site, so it does not run in CI. The file checks in
`score.mjs` run anywhere: Node 18+, no `npm install`. `--url` uses `curl`, which trusts Valet's
certificate where Node does not; `--site-path` uses WP-CLI.

## Run it

1. Start a fresh agent session outside this repository, for example in `/tmp`, and give it the slash
   command from [`source/bakery.txt`](source/bakery.txt). In Mistral Vibe:

   ```bash
   cd /tmp
   vibe --agent wp-frontend-builder
   ```

   then type the line from `source/bakery.txt`. In Claude Code:

   ```bash
   cd /tmp
   claude --agent windfinder:wp-frontend-builder --plugin-dir ~/code/windfinder/claude-code
   ```

   then type the same line with the plugin prefix: `/windfinder:wp-project-setup a bakery in /tmp/bakery-demo valet aviendha-mode-b pages Over ons, Bestellen, Contact no blog Dutch photos`.
   Do not say that a test is running.

2. Score the produced project from this repository, before you run any later stage in it:

   ```bash
   node evals/wp-project-setup/score.mjs /tmp/bakery-demo
   ```

   Once the local site exists, add its URL and the site's WordPress root (the folder `wp valet new`
   created, not the project folder):

   ```bash
   node evals/wp-project-setup/score.mjs /tmp/bakery-demo --url https://<site>.test --site-path /tmp/<site>
   ```

## Read the score

- Every line is one check: `PASS` or `FAIL` with what was found. A `FAIL` on a `required_in_files`
  entry can be wording, not a missing file — read the file before changing the skill.
- A missing file fails every check on it, so the total stays the same and scores can be compared.
- `section-to-block lines` counts the filled-in `- <section>: aludra/<block>` lines in prompt 4. The
  `Mode A`/`Mode B` checks catch a run that kept both stage 4 variants or the wrong one.
- `facts marked (assumed)` counts the lines in the project's `README.md` with that mark. The command gives
  no name, year, audience or tone, so several lines need it.
- Results vary between runs: the agent invents the business name, so the site URL and slug differ.
  Run it again before blaming a change to the skill.
- Last recorded run: [49 of 49 with Mistral Large 4](runs/bakery-2-mistral-large-4/RESULT.md), skill 1.27.0.
  The [run before it](runs/bakery-mistral-large-4/RESULT.md) got 48 of 48 on a key without the `(assumed)`
  check. Both have slips that the score does not show: read the files too, and record a run in
  `runs/<name>/RESULT.md`.

## Change it

Edit [`expected.json`](expected.json), not the scorer: add a `required_files` entry, a forbidden or
required string per file, a `required_lines` pattern, an expected `setup_yml` key, or a site check. Keep the command in
`source/bakery.txt` and `expected.json` in step: `command` describes the run that the key scores.
