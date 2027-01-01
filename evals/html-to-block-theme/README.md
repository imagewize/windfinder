# Eval: html-to-block-theme

Tests that a theme built with [`html-to-block-theme`](../../skills/html-to-block-theme/SKILL.md) has block
markup the editor keeps as written, the source's colours and text, and the source's layout. Run it when you
change the skill. It uses a model and a local WordPress, so it does not run in CI.

## Run it

1. Install the validator once (Node 22+). The package versions are the ones WordPress 7.2 ships:

   ```bash
   cd evals/html-to-block-theme && npm install
   ```

2. Copy [`source/index.html`](source/index.html) into an empty project folder outside this repository, and
   ask the agent there: *"Use html-to-block-theme to convert index.html into a self-contained block theme in
   ./theme. Just build it."*

3. Score the theme. Add `--url` once it is active on a local site, with the home page showing it:

   ```bash
   node evals/html-to-block-theme/score.mjs ~/path/to/project/theme --url http://ferrow.test
   ```

The file checks pass or fail. The layout report from `parity.mjs` is read by hand: compare the differences
with those of the last run.

## The validator on its own

```bash
node evals/html-to-block-theme/validate.mjs path/to/theme/templates path/to/theme/parts
node evals/html-to-block-theme/validate.mjs --markdown skills/html-to-block-theme/references
```

It reports invalid blocks, and blocks the editor accepts but rewrites on save. The second kind matters: a
group whose `style=""` was removed counts as valid and loses its `layout` setting on the next save. Markup in
an old form is reported too, even when nothing visible changes. Blocks of other plugins are skipped.

When a new WordPress release ships, set `package.json` to that release's npm tag (`npm view
@wordpress/block-library dist-tags`). The latest packages are ahead of any released WordPress.

## Last recorded run

2027-01-01, skill 1.21.1, Claude Code 2.1.358, file checks only: 4 of 5. Block markup failed on two groups
(`patterns/services.php`, `patterns/visit.php`) that have an `id` in the HTML and no `anchor` in the block
comment: the editor adds the setting on save, and nothing is lost. The run was told there was no local WordPress,
so the layout has not been compared yet.
