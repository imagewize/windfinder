# The editor against the front end

`/ABS/SKILL/DIR` is this skill's folder, as in `SKILL.md`.

## The WordPress editor against the front end: `editor-parity.mjs`

A block can pass validation and still look broken in the editor. `editor-parity.mjs` opens a template
in the Site Editor (or a page with `--post ID`), sets the canvas to each width, and compares every
section with the front end: the gap above it, its size, and the elements inside it.

```bash
node /ABS/SKILL/DIR/editor-parity.mjs https://site.test/ --template my-theme//front-page
node /ABS/SKILL/DIR/editor-parity.mjs https://site.test/about/ --post 42 --widths 1280 --screenshot /tmp/html-page-review/about
```

It logs in with `WP_USER` and `WP_PASS`, from the environment or a `.env` in the current folder. Use it
on a local or test site only. It never saves. Many lines in one section usually have one cause, so start with the
first. Two differences are normal: a form shortcode shows as a text field, and empty fields show
placeholders. By default it lists differences over 16px and over 8% of the element's size, and says per
section how many smaller ones it left out. Add `--exact` to list everything over 1px. Causes and fixes are in `html-to-block-theme/references/troubleshooting.md`,
"Editor Parity Gap".

## CSS that never reaches the editor: `editor-css.mjs`

A rule that needs `.entry-content`, or a class from `body_class()` such as `.home` or `.single`, does
nothing in the editor, even when the stylesheet is loaded there. `editor-css.mjs` lists those rules. It
reads the theme's files, so it needs no site, login or browser:

```bash
node /ABS/SKILL/DIR/editor-css.mjs /ABS/THEME
```

It leaves out a rule when the same element has a selector that does match in the editor. Judge each
line that is left: a reading-progress bar or a sticky footer is for the front end only and can stay.
Run it before `editor-parity.mjs`, which only sees the templates and pages you point it at.
