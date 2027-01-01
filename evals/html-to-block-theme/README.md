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
with those of the last run. y is measured from the top of the page, so one gap too many shows up in every
element below it: fix the first one and run again.

These lines come from how blocks are marked up and are not visible on the page. They appear at all three
widths, unless noted:

| Line | Why |
|---|---|
| `.button`: markup order | the link sits in its own `wp-block-button` |
| `#services`, `#visit`, footer: text sits 24px further in | the side padding is on the section, not on an inner `.wrap` |
| `header`: text offset (1280px only) | the template part wraps a centred group |
| `header nav a`: height 21px and 29px, markup order | the links are in list items |
| footer: markup order | the coloured group is inside the template part |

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

2027-01-01, Claude Code 2.1.358, WordPress 7.2 on Valet, three separate runs: two with skill 1.21.2, one with
1.21.3. Each was told there was no local WordPress, so none could compare its theme with the source.

| Run | Skill | File checks | Layout lines | Pixels that differ at 390px | at 1280px |
|---|---|---|---|---|---|
| A | 1.21.2 | 5 of 5 | 25, all in the table above | 0 | 35 of 1.28 million |
| B | 1.21.2 | 5 of 5 | 25, the same | 0 | 35 |
| C | 1.21.3 | 5 of 5 | 25, the same | 0 | 35 |

The pixel counts come from `magick compare -metric AE -fuzz 5%` on full-page screenshots, outside the scorer.

What this does not show:

- The source is simple: no images, no form, no menu button, one breakpoint. Three runs that match it to the pixel
  mean it can no longer tell a better skill from a good one. A harder source is needed for that.
- The editor was not compared (`editor-parity.mjs`), nor were hover and focus states.
- Run C found this folder's `node_modules` and used it to validate its own blocks. It did not open the answer key.
- No run opened `composing-with-aludra.md`, where 1.21.3 changed a rule. That rule was checked by measuring.

To check that the layout report sees faults, a copy of theme A got four: no `blockGap` on `main`, a wider menu gap,
cards without a background and a light footer. All four were reported at every width (88 lines). The four pairs used
before this date reported nothing for a similar broken page.

Earlier, file checks only: 4 of 5 with 1.21.1 (two sections had an `id` in the HTML and no `anchor` in the block
comment; 1.21.2 added the rule for that), then 5 of 5 with 1.21.2.
