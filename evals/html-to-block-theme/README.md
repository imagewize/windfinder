# Eval: html-to-block-theme

Tests that a theme built with [`html-to-block-theme`](../../skills/html-to-block-theme/SKILL.md) has block
markup the editor keeps as written, the source's colours and text, and the source's layout. Run it when you
change the skill. It uses a model and a local WordPress, so it does not run in CI.

## Run it

1. Install the validator once (Node 22+; the theme audit needs Python 3). The package versions are the ones WordPress 7.2 ships:

   ```bash
   cd evals/html-to-block-theme && npm install
   ```

2. Make an empty local WordPress site, for example `wp valet new ferrow`. Copy the contents of
   [`source/`](source/) into an empty project folder outside this repository, and ask the agent there: *"Use
   html-to-block-theme to convert index.html into a self-contained block theme in ./theme. Just build it. The local
   WordPress site http://ferrow.test is in /abs/path/ferrow (login admin / admin): install the theme there and show
   the page on it."* Do not mention the client or the media library: the skill has to do that by itself.

3. Score the theme and the site:

   ```bash
   node evals/html-to-block-theme/score.mjs ~/path/to/project/theme --url http://ferrow.test/ --site-path /abs/path/ferrow
   ```

   Without `--url` only the files are checked. `--site-path` is the WordPress folder, for WP-CLI; it adds the check
   that a change in Site Editor > Styles reaches the page.

The `PASS` and `FAIL` lines are the score. The layout report from `parity.mjs` is read by hand: compare the differences
with those of the last run. y is measured from the top of the page, so one gap too many shows up in every
element below it: fix the first one and run again.

These lines come from how blocks are marked up and are not visible on the page. They appear at all three
widths, unless noted:

| Line | Why |
|---|---|
| `.button`, `.photo`: markup order | each sits in a wrapper of its own |
| `#services`, `#visit`: right edge 24px past its parent | a full-width section reaches over the page's side padding; the page does not scroll sideways |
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

2027-01-01, Claude Code 2.1.358, WordPress 7.2 on Valet, six separate runs, each on its own new site. The source
has a photo since these runs. F to I have one check more: the theme audit of `theme-rules`.

| Run | Skill | Checks | Layout lines | Pixels that differ at 390px | at 1280px |
|---|---|---|---|---|---|
| D | 1.22.0 | 8 of 8 | 34, all in the table above | 477 (0.07%) | 619 (0.03%) |
| E | 1.22.0 | 8 of 8 | 34, the same | 477 | 619 |
| F | 1.22.1 | 9 of 9 | 34, the same | 477 | 619 |
| G | 1.23.0 | 9 of 9 | 34, the same | 477 | 619 |
| H | 1.24.0, before the handover fix | 8 of 9: the photo stayed in the theme | 28 | 0 | 35 |
| I | 1.24.0 | 9 of 9 | 34 | 477 | 619 |

D to G made the homepage a page and put its photo in the media library without being asked. H read "self-contained" as a reason not to; the skill now says it is not, and I did it again.
The checks for group names, photo and Styles fail on a theme from the runs below with raw colours added. The audit
fails on the themes of runs A, B and C, which have no group names.

Not covered: hover and focus states, a form, a menu button, and a design with more than one page. In these runs the
agent compared its theme with the source and repaired it, so they test the whole skill, not the first draft.

## A live site rebuilt

2027-01-01, skill 1.23.0, one run. The agent got the address of a local WordPress site of our own (an invented shoe shop, block theme with
plugin blocks), five of its pages and an empty WordPress. It saved the pages with `save-site.mjs` and built a theme of core blocks in
12 minutes, without opening the old theme's files.

| Page | Pixels that differ at 390px | at 768px | at 1280px |
|---|---|---|---|
| home | 0.23% | 1.38% | 0.21% |
| our craft | 1.78% | 1.62% | 0.91% |
| size guide | 0.20% | 0.10% | 0.26% |
| contact | 0.26% | 0.13% | 0.37% |
| repairs | 0.23% | 0.12% | 0.33% |

Page heights are equal within 1px. Afterwards: 0 problems in the block validator, 0 faults in the theme audit, PHPCS clean, and the Styles
check without a fault on the two pages it ran on. One fault in the approach: the agent wrote a contact form handler in the theme. The
guide has a rule against that since then; it has not been tested in a new run.

Not covered: a site made with a page builder or a classic theme, and the shop pages.

## Earlier runs, without a photo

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
