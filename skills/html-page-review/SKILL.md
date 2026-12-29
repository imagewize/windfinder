---
name: html-page-review
description: "Review a rendered static HTML/CSS page the way a designer would (also the parity check of a prototype or mockup against the live theme or CMS build of the same page): render it in headless Chrome at phone, tablet and desktop widths, measure layout faults (overflow, overlapping text, labels crossing drawings, unbalanced columns, empty sides, alignment outliers, tall sticky headers, section padding sums against the project's rhythm budget, small text and tap targets, form labels beside or misaligned with their fields), then judge it against the brief and its own design system. Writes numbered, fixable review notes to REVIEW.md and never edits the page. Also the speed check of a built site (perf.mjs: LCP, layout shift, page weight, fonts, jQuery, image sizes). Use after a page is built or changed, before the next round of change requests."
user-invocable: true
allowed-tools:
  - read_file
  - write_file
  - bash
metadata:
  version: "1.13.0"
  source: "github.com/imagewize/windfinder skills/html-page-review"
---

# HTML Page Review

Review a built page, not its code diff. The builder of a page checks its own work mechanically
(contrast, tags, tokens) and cannot judge it: a label that crosses a drawing, a column left half
empty or a centred block in a left-aligned system all pass those checks. This skill renders the
page, measures what can be measured, looks at what has to be judged, and writes notes the builder
can apply one by one.

You review. You do not fix. Never edit the page under review.

## Inputs

- **The page:** usually `index.html` in the project root. Ask for the path if there are several.
- **A second page for a parity check:** when the same page exists twice — a `file://` prototype
  and a live theme URL — pass both. `measure.mjs` takes either form; measure each at the same
  widths and diff the numbers box by box (the probe is `file://`-only). This is the parity gate
  before the first sentinel run in the demo flow (`wp-project-setup`, stage 4).
  `parity.mjs` does the diff for you: `node /ABS/SKILL/DIR/parity.mjs <prototype> <live>
  --widths 390,820,1280 --pair '.card|.card'` lists horizontal scroll, heading count, text and
  font-size, weight and line-height differences, per width, and for every selector pair you
  name also position and paint: x offset, y offset inside its section (a reordered block), markup
  order, text colour, background colour, the offset of the text inside its box (a label at the
  top of its tap target) and containment (a right edge passing its parent's content edge or its
  grid cell, e.g. a content-box input overlapping the next field). Section heights are not
  evidence of a match: a pair with equal boxes can still sit in another place, in another order
  or in another colour. A section is a `section`, `header`, `footer`, `.alignfull` inside `main`
  or a child of `main`; when one page wraps its bands in plain divs, name them on both pages
  with `--section 'section, .band'`. `evals/html-page-review/` in the toolbox runs the gate on a
  fixture with seven planted faults and fails when one is not reported, or when the reference
  page compared with itself shows a difference.
  It starts Chrome once per page and width, so name all pairs in one run. Read each
  line as a question, not a fault: a container that is a little wider, an accordion left open or
  a heading class added on purpose will show up. Write the ones that are wanted into REVIEW.md
  so the next round does not raise them again. `probe.html` cannot read a live `https://` page, so the
  probe findings come from the prototype only; for the live page use `measure.mjs` and `parity.mjs`.
  On a block theme the section wrappers are not direct children of `.wp-block-post-content`: find
  them with one `measure.mjs --all --select 'main .alignfull'` run before the rhythm check.
- **The brief:** what the page is for, who it is for and the main action. Look in `README.md`,
  `BRIEF.md` or the conversation. Without a brief you can review layout and consistency, but say
  in the review that brief fit was not checked.
- **Earlier review notes:** if `REVIEW.md` exists, read it first, so you can say which earlier
  points are now fixed and do not repeat them.

## Step 1: Measure with the probe

`/ABS/SKILL/DIR` below is this skill's folder, written as an absolute path. In Claude Code it is
the base directory shown when the skill loads; in Vibe it is the `skill_paths` entry in
`~/.vibe/config.toml` plus `/html-page-review` (for example
`/Users/you/code/windfinder/skills/html-page-review`). Read it there; never search the home
folder for `probe.html` or `measure.mjs`.

`probe.html` in this skill's directory loads the page in an iframe at a given width, measures it
and prints JSON. Run it once per width with headless Chrome. Use absolute `file://` paths.

Chrome binary:
- macOS: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (quote the path)
- Linux: `google-chrome` or `chromium`

One command per width, for 390 (phone), 768 (tablet) and 1440 (desktop):

```
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=6000 --dump-dom "file:///ABS/SKILL/DIR/probe.html?target=file:///ABS/PROJECT/index.html&w=390&h=844"
```

The output is a small HTML document whose `<pre id="result">` holds the JSON: `findings`, each
with `kind`, `where` (section and heading) and `detail`, plus `page_height` and a `sections` map.
`--allow-file-access-from-files` is required; without it the probe reports an error with a hint.

The probe only reads `file://` pages: a live site (`https://…`) in its iframe is cross-origin, so
the probe cannot look inside it. For a live site, an element after a click (an open mobile menu)
or a hover colour, use `measure.mjs` below.

### Real-browser reviews (logged-in pages)

Headless Chrome has no session. When the page under review needs a login — wp-admin views, a
staging site behind SSO — load the `real-browser-control` skill (now in the
[gleeman](https://github.com/imagewize/gleeman) toolbox; add its `skill_paths` entry to use it)
and run the same measure and screenshot steps through the user's real Chrome (local MCP server +
MV3 extension). Confirm the extension is installed and connected first: `chrome://extensions` →
Developer mode → Load unpacked `~/code/real-browser-mcp/extension/`, green dot in the toolbar.
The full install steps live in gleeman's `skills/real-browser-control/SKILL.md`; do not duplicate
them here. Prefer headless for plain public pages.

### Measuring a live site, a click or a hover: `measure.mjs`

`measure.mjs` in this skill's directory starts its own headless Chrome (throwaway profile, deleted
on exit), sets the exact viewport width (390px works, no 500px floor), loads the page with the
cache off, optionally clicks or hovers an element, and prints JSON per selector: the box (`x`, `y`,
`w`, `h`, `right`, `bottom`), whether it is visible and hovered, its classes, and computed styles.
It also reports `scrollWidth` and `horizontalScroll`. Node 22 or later, no npm packages; it only
reads the page. Run it as one command, with the absolute path:

```
node /ABS/SKILL/DIR/measure.mjs https://site.test/ --width 390 --click '.wp-block-navigation__responsive-container-open' --select '.is-menu-open .wp-block-navigation-item__content' --all --props background-color,box-sizing,padding
node /ABS/SKILL/DIR/measure.mjs https://site.test/ --width 1440 --hover 'header .wp-block-button__link' --select 'header .wp-block-button__link' --props background-color,transition
node /ABS/SKILL/DIR/measure.mjs file:///ABS/PROJECT/index.html --width 390 --click '.nav-toggle summary' --select '.nav-toggle .site-nav a' --all
```

`--select` repeats; `--all` reports every match instead of the first; `--props` replaces the
default style list; `--wait` sets the pause after a click (600ms). Run the same command on the
source `index.html` and on the site, and compare the numbers: that is the evidence for "matches"
or "differs". Use it, never a DevTools script of your own, `node -e` or `python3`. The user
allowlists the scripts by their path, so they run without a prompt. (`chrome.mjs` is their shared
helper; it is not run directly.) Each item also reports its section's box, containment (whether
its right edge passes its parent's content edge or its grid cell), the offset of its text inside
its box and its index among its siblings — the fields `parity.mjs` compares beyond size.

### The WordPress editor against the front end: `editor-parity.mjs`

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

### CSS that never reaches the editor: `editor-css.mjs`

A rule that needs `.entry-content`, or a class from `body_class()` such as `.home` or `.single`, does
nothing in the editor, even when the stylesheet is loaded there. `editor-css.mjs` lists those rules. It
reads the theme's files, so it needs no site, login or browser:

```bash
node /ABS/SKILL/DIR/editor-css.mjs /ABS/THEME
```

It leaves out a rule when the same element has a selector that does match in the editor. Judge each
line that is left: a reading-progress bar or a sticky footer is for the front end only and can stay.
Run it before `editor-parity.mjs`, which only sees the templates and pages you point it at.

### Design tokens: `design-tokens.mjs`

`design-tokens.mjs` reads the custom properties a page defines on `:root`. With one URL it prints them as
proposed `theme.json` settings. With two it checks the prototype's tokens against the values the live
WordPress site serves:

```
node /ABS/SKILL/DIR/design-tokens.mjs file:///ABS/PROJECT/index.html
node /ABS/SKILL/DIR/design-tokens.mjs file:///ABS/PROJECT/index.html https://site.test/ --map 'color/secondary=tertiary'
```

Values are resolved in Chrome at 390, 820 and 1440 (`--widths` changes that), so `1.0625rem` equals
`17px`, and a fixed size that WordPress made fluid shows up. Font families compare by their first
family only. The comparison sorts every token:

- **Same name, different value:** CSS copied by name gets the wrong value. Fix `theme.json`, or, when
  the rename is deliberate, use the slug it names and confirm it with `--map`.
- **Missing:** neither the name nor the value is on the site. Add it, or leave it when the build does
  not need it.
- **Same value under another name:** fine; use the new name in the design layer.

It exits 1 while something is left to judge and 0 when nothing is. It only sees tokens: a size written
directly in a CSS rule is not checked, and neither is where a token is used. `parity.mjs` and
`measure.mjs` cover the rendered result.

What the finding kinds mean, and how far to trust them:

| Kind | Meaning | Trust |
|------|---------|-------|
| `horizontal-overflow` | The page scrolls sideways at this width | Certain |
| `tall-sticky-header` | A sticky or fixed header takes more than 12% of the screen | Certain |
| `text-overlap` | Two text elements' boxes intersect | High; confirm it is not an intended overlay |
| `svg-label-crossing` | Text in a drawing crosses a shape | Possible: a diagonal line's box is larger than the line |
| `unbalanced-columns` | A column's content fills under 60% of its row's height | Possible: may be intended whitespace |
| `empty-side` | Desktop: a section's content ends before 65% of its width | Possible: may be intended |
| `alignment-outlier` | A centred text block on a mostly left-aligned page | High for consistency; judge whether it is deliberate |
| `small-text` | Text under 12px | Certain; judge if it is legible captions or a problem |
| `small-tap-target` | A link or control under 24×24px, not inline in running text | Certain against WCAG 2.2 target size |
| `missing-accessible-name` | An image or drawing with no text alternative | Certain |
| `form-label-misaligned` | A text field whose label is not above it, starts on a different left edge, or whose field is under 95% of its container's width | High; a deliberate inline or two-column form is the only reason to drop it. Run it at 1440 and 390: inline labels often only show on desktop |

"Possible" findings need a second look before they become review notes. Drop the ones that are
deliberate and consistent with the rest of the page.

### Section rhythm check (measured, always)

Padding at the top of a spacing scale is the most expensive class of design fix: it survives
contrast checks and validator passes and needs a review round per shrink. Measure it; do not
eyeball it. Both the wrapper selector and the budget come from the project when they exist — read
its `AGENTS.md` first; its budget wins over the defaults here:

- Default budget: the top and bottom paddings meeting at a section boundary stay within **112px
  together at 1440 and 64px at 390**; a single section pads at most 80px per side unless it is a
  hero or banner band.

Measure the computed padding of the section wrappers (`--all` reports every match; on a block
theme select the outer `alignfull` groups, on a prototype the `<section>` elements):

```
node /ABS/SKILL/DIR/measure.mjs file:///ABS/PROJECT/index.html --width 1440 --all --select 'section' --props padding-top,padding-bottom,margin-top,margin-bottom
```

Add the bottom padding of each section to the top padding of the next and compare with the budget.
Write one note per page listing the boundary sums that exceed it, each with the two sections, the
measured numbers, the file the padding comes from (a pattern file, a style preset) and, on a block
theme, the spacing preset slug to drop one step. Measured sums inside the budget are "checked and
fine"; do not flag generous whitespace that the page uses deliberately and consistently — the
budget catches only the outliers.

## Step 2: Look at the page

**Preferred: `measure.mjs --screenshot`.** One command per width gives a PNG at exactly that width,
after web fonts have loaded and lazy images have been scrolled into view and decoded, for a
`file://` prototype and a live `https://` site alike, and optionally after a click (an open menu):

```
node /ABS/SKILL/DIR/measure.mjs file:///ABS/PROJECT/index.html --width 390 --screenshot /tmp/html-page-review/page-390.png --full
node /ABS/SKILL/DIR/measure.mjs https://site.test/ --width 1440 --screenshot /tmp/html-page-review/site-1440.png --full
node /ABS/SKILL/DIR/measure.mjs https://site.test/ --width 390 --click '.wp-block-navigation__responsive-container-open' --screenshot /tmp/html-page-review/site-390-menu.png
```

`--full` captures the whole page height. Add `--select` to get the numbers from the same run. A
`frame.html` screenshot of a live site can come out without any text (the web fonts miss Chrome's
virtual-time budget) and leaves lazy images below the fold blank; `measure.mjs` does not. Slice the
PNG as described below.

**Fallback, when `node` 22+ is not available:** take a screenshot per width through `frame.html` in this skill's directory, which shows the page
in an iframe at the exact width. Do not set the width with `--window-size` alone: headless Chrome
on macOS will not make its window narrower than 500px, so `--window-size=390,…` lays the page out
at 500px and the screenshot cuts off its right side. The hamburger, the end of a headline and a
second button then seem to be missing or overflowing when they are not. Keep the window at least
500px wide; the page fills the left `w` pixels. Use the `page_height` from the probe as `h` and as
the window height to capture the full page:

```
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --allow-file-access-from-files --virtual-time-budget=6000 --window-size=600,9400 --screenshot=/tmp/html-page-review/page-390.png "file:///ABS/SKILL/DIR/frame.html?target=file:///ABS/PROJECT/index.html&w=390&h=9400"
```

For 768 and 1440, use a window wider than `w` (for example 800 and 1460).

Keep `--force-prefers-reduced-motion`: animated SVG images (`<img src="…svg">` with CSS animation
inside the file) stay frozen at their first frame in a headless screenshot, so cards would show
blank. With the flag, a drawing that respects reduced motion shows complete. Keep
`--virtual-time-budget`: without it Chrome captures before entrance animations finish, and
drawings show half-drawn. A tall window also stretches elements sized in `vh` (full-screen
heroes). Judge those from the probe numbers, not from the screenshot.

To view a tall screenshot section by section, slice it with one `magick` command per screenshot,
and one command per call: chained in one call, the slices of four 9,000px screenshots took longer
than Vibe's default 30-second shell timeout and were killed. Write each path in full; a `C=/tmp/…`
shortcut and `$C` ask for approval every time.
A crop with a size and no offset cuts the whole image into numbered tiles, and the `.jpg` name
converts them in the same step, so no loop or second pass is needed. `-resize 1100x` scales the
desktop tiles down in the same command: in Mistral Vibe a 1440px-wide image does not come through
inline, so the model sees nothing. Create the folder first with
`mkdir -p`. For a 390px shot through `frame.html`, first crop to the page's `w` pixels to drop the
white margin:

```
magick /tmp/html-page-review/page-1440.png -crop 1440x900 +repage -resize 1100x -quality 82 /tmp/html-page-review/seg/page-1440-%02d.jpg
magick /tmp/html-page-review/page-390.png -crop 390x+0+0 +repage -crop 390x844 +repage -quality 82 /tmp/html-page-review/seg/page-390-%02d.jpg
```

Use `magick`, not `convert` (the ImageMagick 6 name, which an allowlist for `magick` does not
cover), and no `python3`/PIL or shell loop for image work: each of those asks for approval.

If you can view images, open each screenshot and do the visual pass below. If you cannot, say so
in the review, rely on the probe, and list the screenshot paths so a human can do the visual pass.

You may not be able to tell from the inside. In Mistral Vibe, images only reach the model when its
`[[models]]` entry in `~/.vibe/config.toml` has `supports_images = true`; a model without it gets
no image, or an error such as "too large to process", and can still write a confident description.
So check before the visual pass: ask the user which model the session runs if you do not know, and
read its entry in `~/.vibe/config.toml`. Without `supports_images = true`, the visual pass is "not
done": never describe a screenshot you did not receive, and tell the user to switch with `/model`
to a model that has it (for example Mistral Large 4 or Medium 3.5) and run the review again.

## Step 3: Judge

Measurement finds faults. These need judgement; check each one:

1. **Brief fit.** Does the page serve the stated audience and lead to the main action? Are the
   sections the brief asked for all there, in a sensible order? Is the tone right?
2. **Consistency with its own system.** Every page locks a system: alignment (left or centred),
   grid, spacing scale, type scale, accent colour use. Flag what breaks it, such as a centred block
   in a left-aligned page, an accent used for body text, or a spacing value off the scale. Section
   paddings that sit at the top of the scale and stack into 200px-plus gaps are the section rhythm
   check in step 1 — always measured, never judged by eye.
3. **Composition per section.** Empty areas that read as unfinished rather than calm, text
   centred vertically against a column it should align with, drawings or images that read as
   stray marks, sections with no visual weight next to dense ones.
4. **Copy and facts.** Wrong or doubtful facts: place names, districts, dates, numbers, claims.
   You may not know local facts for certain. Flag them as "verify", never as errors you assert.
   Also flag placeholder-like copy, and contact details (domains, phone numbers) that may belong
   to a real third party.
5. **Phone experience.** Reading order, what is visible above the fold, header height, tap
   targets, long words breaking the layout.
   Navigation: under the desktop breakpoint there must be a hamburger or equivalent toggle, not a
   nav row that wraps. Flag a missing one as a review note (see
   `html-to-block-theme/references/mobile-navigation.md`).
6. **Generic AI-design defaults.** If the `no-ai-design-slop` skill is available, apply its removal
   test. Do not repeat its catalogue here.

Do not re-check what the builder already verifies mechanically (contrast ratios, tag balance,
token names) unless the probe or the screenshots show a problem.

## Step 4: Write REVIEW.md

Write the review to `REVIEW.md` in the project root with `write_file`. Replace an earlier review;
the git history keeps it. Use this format:

```markdown
# Review: <page> (<date>)

Widths checked: 390, 768, 1440. Visual pass: done | not done (no image viewing; screenshots in /tmp/html-page-review/).
Brief: <file or "none found">.

## Fixed since last review
- <earlier point>: fixed

## Review notes
1. **<Section>: <problem in a few words>.** <What is wrong, with the evidence: probe finding or
   what the screenshot shows, and at which width.> Fix: <one concrete fix, or two options>.
2. ...

## Verify
- <facts or contact details a human should confirm>

## Checked and fine
- <short list of what was checked and passed, so the next round need not redo it>
```

Rules for the notes:
- Number them, most important first. At most eight; if there are more, keep the eight that matter
  most and say how many minor ones you left out.
- One problem per note, named by section, so a builder can apply "points 1–3" without guessing.
- Every note has evidence (a probe finding or something visible at a stated width) and a concrete
  fix. A note without a fix is an opinion.
- Respect the page's chosen style. "Make it more colourful" is not a note for a deliberately
  restrained design.

## Step 5: Report

In the reply, give the number of notes, the top three in one line each, and the path to
`REVIEW.md`. The builder applies them with a prompt such as:

```
Read index.html and REVIEW.md. Apply review notes 1–3 to index.html. Don't edit REVIEW.md. When done, list per note what you changed.
```

## Speed check of the built site

A separate run, on the finished block theme on its WordPress site. Not on an HTML prototype: it
has no WordPress CSS, plugin scripts or media handling, so its numbers do not carry over, and
`perf.mjs` refuses `file://`.

```
node /ABS/SKILL/DIR/perf.mjs https://example.test/
```

It loads the page as a phone on a slow connection (390px, 1.6 Mbps, 150 ms per request, CPU 4x
slower, cache off) and prints JSON: `findings` first, `fail` before `warn`, then the metrics, the
LCP element, what shifted, bytes by type, render-blocking files, scripts, and the fonts of the
first screen. Run one page per call: the homepage, one other page and, with a blog, one post.
Each template loads different CSS and images.

Reading it:

- LCP and TTFB on a local site are for before and after on the same machine. They are not a
  PageSpeed score; run PageSpeed on the deployed URL too.
- Layout shift varies between runs, because it depends on what arrives first. A 0 from one run is
  weak evidence: run a page three times before calling a shift fixed.
- `image-size` on theme-file images: they have no `srcset`, so a phone gets the desktop file. See
  `html-to-block-theme/references/asset-optimization.md`, "Image Optimization".
- A budget that is wrong for a project (a shop, a photo portfolio) is changed with
  `--budget totalKb=1500`, and the report says which limit was changed and why.

A speed fix can break the layout: loading a stylesheet late, for example, makes the page paint
unstyled and then jump. After any fix, run `perf.mjs` again and compare the layout with
`parity.mjs` or full-page screenshots.
